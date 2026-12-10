from pathlib import Path

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModelForSequenceClassification

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model_no_shree" / "best"
OUTPUT_DIR = BASE_DIR / "onnx"
ORIGINAL_PATH = OUTPUT_DIR / "original.onnx"
INT8_PATH = OUTPUT_DIR / "inteight.onnx"


def export_onnx() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
    model.config.return_dict = False
    model.eval()

    input_ids = torch.ones((1, 128), dtype=torch.long)
    attention_mask = torch.ones((1, 128), dtype=torch.long)

    with torch.no_grad():
        torch.onnx.export(
            model,
            (input_ids, attention_mask),
            ORIGINAL_PATH,
            input_names=["input_ids", "attention_mask"],
            output_names=["logits"],
            dynamic_axes={
                "input_ids": {0: "batch", 1: "sequence"},
                "attention_mask": {0: "batch", 1: "sequence"},
                "logits": {0: "batch"},
            },
            opset_version=17,
            do_constant_folding=True,
            external_data=False,
            dynamo=False,
        )


def quantize_int8() -> None:
    quantize_dynamic(
        model_input=str(ORIGINAL_PATH),
        model_output=str(INT8_PATH),
        weight_type=QuantType.QInt8,
    )


def main() -> None:
    export_onnx()
    quantize_int8()

    for path in (ORIGINAL_PATH, INT8_PATH):
        size_mb = path.stat().st_size / (1024**2)
        print(f"{path}: {size_mb:.1f} MB")


if __name__ == "__main__":
    main()
