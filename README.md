# Factoral
Privacy-focused Alternative of paid AI detectors, completely FREE and local.

# The idea behind it and the problems
I recently use GPTZero the detect many of the writings and found that it isn't always free, so then I ask myself what if I make it an alternative the open-source one.

My original idea is to build an actual competitor to GPTZero but I have to drop it off as am not an expert in writing and field about languages, with AI has evolved to the stage that AI-generated texts are hard to detect, there are many pattern that could be seen but it's hard to spotted, sometimes reading them just flow like a human wrote it, and to make it a direct competitor I need to also rely on some research like [A linguistic comparison between human- and AI-generated content](https://www.sciencedirect.com/science/article/pii/S2589004226003512), which can take time longer than I planned.

So here it is a minimal model that **might** be able to detect it. I don't generally hopeful to the output as I don't have the corpus to train as GPTZero and other detectors do.

# How it works
After you pasted a text/paragraph/whatever, then the webapp started to download the classifier model automatically; this might take a while base on your internet speed (the total model file ~125MB). After finishing the download then it will classify.

Human means the text is likely human-written.
AI means the text is likely AI-generated.

The output is an indicator only, the result is not guaranteed; AI texts might be flagged as human and human texts could be flagged as AI-generated. As this model is trained base on few corpus, making a really good classifier to match GPTZero-level is genuinely impossible for me. It required a budgetful budget to get those AI generated texts from current frontier models.

Please do not rely on the output in any circumstances. This is an experiment and a project to [expedition.hackclub.com](expedition.hackclub.com)

# Tech stack
- NextJS
- React
- Tailwind
- dependencies in [package.json](./website/package.json)

# Model architecture
- layers/hidden/heads: 12/768/12
- intermediate size: 3072 (gelu)
- vocab: 50,265 bpe (RoBERTa tokenizer)
- max_positions: 514 (truncate at 512)
- embeddings: tied
- total parameters: ~125 mil

dataset/utils/parser.py parses the 4 kaggle CSVs dataset to combine them (deduplication checked) and then I have a baseline model with logistics regression (the one that widely use for binary classification), then the actual model with transformer. The model is actually a fine-tuned RoBERTA-base

# AI disclosure
I use AI to planned the layout of the webapp (copying the GPTZero layout, not the exact, some parts were removed as those parts are intended for commercial use.) like plan the size, and other css styles. Also with some bugs fix including the deployment to Cloudflare pages which it just keep getting deployment error. That's all

# Setup instructions
0. (optional) create a virtual environment (with uv)
```bash
uv init
uv venv env
uv sync
```

1. Download the datasets
```bash
uv run dataset/utils/parser.py
# writed dataset/data/ai.jsonl, human.jsonl, shree.jsonl (shree separated for training reason.)
```

2. Train the model (transformer model)
```bash
uv run train/roberta.py
```
for local MLflow logging, run:
```bash
mlflow ui
```
This will open a localhost at port 5000 and you can view the logging hyperparameters there e.g. loss, epoch, etc.

3. Export to .onnx with another model for INT8 quantization
```bash
uv run train/convert.py
```
Then we will get train/onnx/original.onnx (476MB, original one) and inteight.onnx (~120MB) the INT8 quantized.

Then after that you can upload it to huggingface for more use or run it on your machine, in the case of running it on your machine you need to write the inference code yourself, I didn't provide that

For localhost deployment you just:
```bash
cd website/
npm run dev
```

Then it will open at port 3000 (or maybe other empty port) then just open the url and it will downloads the model from huggingface, or tweak the code so that it use the local available model instead.