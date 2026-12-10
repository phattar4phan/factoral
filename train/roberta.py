import os
import json

import numpy as np

from datetime import datetime
from pathlib import Path

# should be execute before datasets and matplotlib import
os.environ.setdefault("MPLBACKEND", "Agg")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import torch
import matplotlib.pyplot as plt
import datasets
import mlflow

from sklearn.metrics import ConfusionMatrixDisplay, accuracy_score, confusion_matrix, classification_report, f1_score, precision_score, recall_score, roc_auc_score
from transformers import AutoModelForSequenceClassification, AutoTokenizer, BatchEncoding, DataCollatorWithPadding, EarlyStoppingCallback, EvalPrediction, PreTrainedTokenizerBase, Trainer, TrainingArguments, logging as hf_logging, set_seed
from transformers.integrations import MLflowCallback

base_dir = Path(__file__).resolve().parent.parent
data_dir = base_dir / "dataset" / "data"
output_dir = Path(__file__).resolve().parent / "model_no_shree"
model_dir = output_dir / "best"

MODEL_NAME = "roberta-base"
LOGGING_STEP=2
MAX_LENGTH = 512
TRAIN_BATCH_SIZE = 2
EVAL_BATCH_SIZE = 2
GRADIENT_ACCUMULATION = 8
EFFECTIVE_BATCH_SIZE = TRAIN_BATCH_SIZE * GRADIENT_ACCUMULATION
NUM_EPOCHS = 5
LR = 2e-5
WEIGHT_DECAY = 0.01
SEED = 28
VALIDATION_RATIO = 0.5
EARLY_STOPPING_PATIENCE = 2
EXPERIMENT_NAME = "roberta-base-finetuned-ai-detector-no-shree"

def load_jsonl(path: Path) -> tuple[list[str], list[int]]:
    texts = []
    labels = []
    with path.open(encoding="utf-8") as src:
        for line in src:
            if not line.strip():
                continue
            
            record = json.loads(line)
            texts.append(record["text"])
            labels.append(int(record["label"]))
            
    return texts, labels

def load_corpus() -> tuple[list[str], list[int]]:
    ai_texts, ai_labels = load_jsonl(data_dir / "ai.jsonl")
    human_texts, human_labels = load_jsonl(data_dir / "human.jsonl")
    
    return ai_texts + human_texts, ai_labels + human_labels

def load_validation_corpus() -> tuple[list[str], list[int]]:
    # load shree as the held-out validation source
    return load_jsonl(data_dir / "shree.jsonl")

def balance_classes(
    texts: list[str],
    labels: list[int],
) -> tuple[list[str], list[int]]:
    # keep the non-shree training set class-balanced
    ai_indices = [i for i, label in enumerate(labels) if label == 1]
    human_indices = [i for i, label in enumerate(labels) if label == 0]
    keep = min(len(ai_indices), len(human_indices))
    rng = np.random.default_rng(SEED)
    selected = np.concatenate(
        (
            rng.choice(ai_indices, keep, replace=False),
            rng.choice(human_indices, keep, replace=False),
        )
    )
    selected.sort()
    return [texts[i] for i in selected], [labels[i] for i in selected]

def tokenize(batch: dict[str, list[str]], tokenizer: PreTrainedTokenizerBase) -> BatchEncoding:
    # tokenize a batch of texts
    return tokenizer(
        batch["text"],
        truncation=True,
        max_length=MAX_LENGTH
    )
    
def softmax(logits: np.ndarray) -> np.ndarray:
    # compute row-wise softmax
    shifted = logits - logits.max(axis=-1, keepdims=True)
    exp = np.exp(shifted)
    
    return exp / exp.sum(axis=-1, keepdims=True)

def compute_metrics(eval_pred: EvalPrediction) -> dict[str, float]:
    logits = eval_pred.predictions
    labels = np.asarray(eval_pred.label_ids)
    if isinstance(logits, tuple):
        logits = logits[0]
        
    logits = np.asarray(logits, dtype=np.float32)
    probabilities = softmax(logits)[:, 1]
    predictions = logits.argmax(axis=1)
    tn, fp, fn, tp = confusion_matrix(
        labels, predictions, labels=[0, 1]
    ).ravel()
    
    return {
        "accuracy": float(accuracy_score(labels, predictions)),
        "precision": float(precision_score(labels, predictions, zero_division=0)),
        "recall": float(recall_score(labels, predictions, zero_division=0)),
        "macro_f1": float(f1_score(labels, predictions, average="macro", zero_division=0)),
        "roc_auc": float(roc_auc_score(labels, probabilities)),
        "tn": float(tn),
        "fp": float(fp),
        "fn": float(fn),
        "tp": float(tp),
    }

def log_test_artifacts(labels: np.ndarray, predictions: np.ndarray) -> None:
    report = classification_report(labels, predictions, target_names=["human", "ai"], digits=4, zero_division=0)
    mlflow.log_text(report, "report.txt")
    
    display = ConfusionMatrixDisplay.from_predictions(
        labels,
        predictions,
        display_labels=["human", "ai"],
        labels=[0, 1],
        cmap="Blues",
        colorbar=False,
    )
    
    figure = display.figure_
    mlflow.log_figure(figure, "confusion_matrix.png")
    plt.close(figure)

def main() -> None:
    hf_logging.set_verbosity_error()
    datasets.disable_progress_bar()
    set_seed(SEED)
    
    tracking_uri = os.getenv('MLFLOW_TRACKING_URI')
    if tracking_uri:
        mlflow.set_tracking_uri(tracking_uri)
    mlflow.set_experiment(experiment_name=EXPERIMENT_NAME)
    
    train_texts, train_labels = balance_classes(*load_corpus())
    validation_texts, validation_labels = load_validation_corpus()

    train_dataset = datasets.Dataset.from_dict(
        {"text": train_texts, "label": train_labels}
    ).cast_column(
        "label", datasets.ClassLabel(names=["human", "ai"])
    )
    validation_dataset = datasets.Dataset.from_dict(
        {"text": validation_texts, "label": validation_labels}
    ).cast_column(
        "label", datasets.ClassLabel(names=["human", "ai"])
    )

    validation_test = validation_dataset.train_test_split(
        test_size=VALIDATION_RATIO,
        seed=SEED,
        stratify_by_column="label"
    )
    split_dataset = datasets.DatasetDict(
        {
            "train": train_dataset,
            "validation": validation_test["train"],
            "test": validation_test["test"]
        }
    )
    
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=2,
        id2label={0: "human", 1: "ai"},
        label2id={"human": 0, "ai": 1}
    )
    
    tokenized = split_dataset.map(
        tokenize,
        batched=True,
        remove_columns=["text"],
        fn_kwargs={"tokenizer": tokenizer}
    )
    
    output_dir.mkdir(parents=True, exist_ok=True)
    model_dir.mkdir(parents=True, exist_ok=True)
    
    run_name = os.getenv("MLFLOW_RUN_NAME") or (
        f"roberta-no-shree-{datetime.now():%Y%m%d-%H%M%S}"
    )
    
    with mlflow.start_run(
        run_name=run_name,
        log_system_metrics=True,
    ):
        mlflow.set_tags(
            {
                "task": "binary-text-classification",
                "base_model": MODEL_NAME
            }
        )
        mlflow.log_params(
            {
                "base_model": MODEL_NAME,
                "max_length": MAX_LENGTH,
                "effective_batch_size": EFFECTIVE_BATCH_SIZE,
                "train_rows": len(tokenized["train"]),
                "validation_rows": len(tokenized["validation"]),
                "test_rows": len(tokenized["test"])
            }
        )
        
        training_args = TrainingArguments(
            output_dir=str(output_dir),
            per_device_train_batch_size=TRAIN_BATCH_SIZE,
            per_device_eval_batch_size=EVAL_BATCH_SIZE,
            gradient_accumulation_steps=GRADIENT_ACCUMULATION,
            num_train_epochs=NUM_EPOCHS,
            learning_rate=LR,
            weight_decay=WEIGHT_DECAY,
            optim="adamw_torch",
            eval_strategy="epoch",
            save_strategy="epoch",
            logging_strategy="steps",
            logging_steps=LOGGING_STEP,
            logging_first_step=True,
            load_best_model_at_end=True,
            metric_for_best_model="macro_f1",
            greater_is_better=True,
            save_total_limit=2,
            seed=SEED,
            data_seed=SEED,
            bf16=torch.cuda.is_bf16_supported(),
            disable_tqdm=False,
            report_to=[],
            log_level="error",
            dataloader_num_workers=4,
            dataloader_pin_memory=True,
            run_name=run_name
        )
        
        trainer = Trainer(
            model=model,
            args=training_args,
            train_dataset=tokenized["train"],
            eval_dataset=tokenized["validation"],
            data_collator=DataCollatorWithPadding(tokenizer=tokenizer),
            compute_metrics=compute_metrics,
            callbacks=[
                MLflowCallback(),
                EarlyStoppingCallback(early_stopping_patience=EARLY_STOPPING_PATIENCE),
            ],
            processing_class=tokenizer
        )
        
        trainer.train()
        test_output = trainer.predict(tokenized["test"])
        
        mlflow.log_metrics(
            {
                key: float(value)
                for key, value in test_output.metrics.items()
                if isinstance(
                    value, (int, float, np.integer, np.floating)
                )
            }
        )
        
        test_logits = test_output.predictions
        if isinstance(test_logits, tuple):
            test_logits = test_logits[0]
        test_predictions = np.argmax(test_logits, axis=-1)
        test_labels = np.asarray(test_output.label_ids)
        log_test_artifacts(test_labels, test_predictions)
        
        trainer.save_model(str(model_dir))
        tokenizer.save_pretrained(str(model_dir))
        mlflow.log_dict(
            {"history": trainer.state.log_history},
            "training.json"
        )

if __name__ == "__main__":
    main()