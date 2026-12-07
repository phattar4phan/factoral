import json
import pickle
import random
import numpy as np

from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

base_dir = Path(__file__).resolve().parent.parent
data_dir = base_dir / "dataset" / "data"
model_path = Path(__file__).resolve().parent / "logistic.skl"

TEST_SIZE = 0.2
SEED = 42
MAX_FEATURES = 200_000
MAX_ITER = 1_000

def load_jsonl(path: Path) -> tuple[list[str], list[int]]:
    # read jsonl file and combine them
    # with texts and labels (int)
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

def load_dataset() -> tuple[list[str], list[int]]:
    # load and combine ai/human splits
    ai_texts, ai_labels = load_jsonl(data_dir / "ai.jsonl")
    human_texts, human_labels = load_jsonl(data_dir / "human.jsonl")
    
    return ai_texts + human_texts, ai_labels + human_labels

def build_model() -> Pipeline:
    return Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    max_features=MAX_FEATURES,
                    ngram_range=(1, 2),
                    min_df=2,
                    sublinear_tf=True,
                    strip_accents="unicode"
                ),
            ),
            (
                "classifier",
                LogisticRegression(max_iter=MAX_ITER)
            )
        ]
    )
    
def main() -> None:
    random.seed(SEED)
    np.random.seed(SEED)
    
    texts, labels = load_dataset()
    x_train, x_test, y_train, y_test = train_test_split(
        texts,
        labels,
        test_size=TEST_SIZE,
        random_state=SEED,
        stratify=labels
    )
    print(f'train: {len(x_train)}, test: {len(x_test)}')
    
    model = build_model()
    model.fit(x_train, y_train)
    
    predictions = model.predict(x_test)
    print(classification_report(y_test, predictions, target_names=["human", "ai"], digits=4))
    print(f'confusion matrix: {confusion_matrix(y_test, predictions)}')
    
    with model_path.open("wb") as dst:
        pickle.dump(model, dst)
    print(f'model saved.')
    
if __name__ == "__main__":
    main()