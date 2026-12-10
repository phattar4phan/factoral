import type { ProgressInfo } from "@huggingface/transformers";

export type ScanResult = {
  label: "human" | "ai";
  humanProbability: number;
  aiProbability: number;
};

export type ClassifyCallbacks = {
  onProgress?: (percent: number) => void;
  onAnalyzing?: () => void;
};

const MODEL_ID = "phattar4phan/factoral-experiment";
const MAX_LENGTH = 512;

type LoadedClassifier = {
  tokenizer: Awaited<
    ReturnType<
      (typeof import("@huggingface/transformers"))["AutoTokenizer"]["from_pretrained"]
    >
  >;
  model: Awaited<
    ReturnType<
      (typeof import("@huggingface/transformers"))["AutoModelForSequenceClassification"]["from_pretrained"]
    >
  >;
};

let classifierPromise: Promise<LoadedClassifier> | null = null;

async function loadClassifier(
  onProgress?: (percent: number) => void,
): Promise<LoadedClassifier> {
  // Load Transformers.js from CDN at runtime instead of bundling it:
  // bundling inlines onnxruntime's 25.6 MiB WASM binary, which exceeds
  // Cloudflare Workers' 25 MiB per-asset limit. The library resolves
  // its WASM runtime relative to this CDN location by default.
  const TRANSFORMERS_CDN =
    "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";
  const { AutoModelForSequenceClassification, AutoTokenizer, env } =
    (await import(
      /* webpackIgnore: true */ TRANSFORMERS_CDN
    )) as typeof import("@huggingface/transformers");

  env.allowRemoteModels = true;
  env.allowLocalModels = false;
  // Single WASM thread: works everywhere (incl. Safari) without
  // cross-origin isolation / SharedArrayBuffer.
  if (env.backends.onnx.wasm) {
    env.backends.onnx.wasm.numThreads = 1;
  }

  onProgress?.(0);

  const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);

  const model = await AutoModelForSequenceClassification.from_pretrained(
    MODEL_ID,
    {
      // Hub file is onnx/inteight.onnx (already INT8-quantized weights).
      // dtype "fp32" adds no suffix, so Transformers.js loads that exact
      // filename instead of expecting model_quantized.onnx / model_int8.onnx.
      model_file_name: "inteight",
      dtype: "fp32",
      device: "wasm",
      progress_callback: (info: ProgressInfo) => {
        // Track only the ONNX file itself: aggregate progress_total can
        // flash 100% early (config already loaded), then restart.
        if (info.status === "progress" && info.file.includes("inteight")) {
          onProgress?.(info.progress);
        }
      },
    },
  );

  return { tokenizer, model };
}

export async function classifyText(
  text: string,
  callbacks: ClassifyCallbacks = {},
): Promise<ScanResult> {
  if (!classifierPromise) {
    classifierPromise = loadClassifier(callbacks.onProgress).catch(
      (error: unknown) => {
        classifierPromise = null;
        throw error;
      },
    );
  }

  const { tokenizer, model } = await classifierPromise;

  callbacks.onAnalyzing?.();

  const inputs = tokenizer(text, {
    truncation: true,
    max_length: MAX_LENGTH,
    padding: true,
  });
  const outputs = await model(inputs);
  const logits: number[] = Array.from(
    outputs.logits.data as ArrayLike<number>,
  ).slice(0, 2);

  const max = Math.max(...logits);
  const exp = logits.map((value) => Math.exp(value - max));
  const total = exp.reduce((sum, value) => sum + value, 0);
  const humanProbability = exp[0] / total;
  const aiProbability = exp[1] / total;

  return {
    label: aiProbability >= humanProbability ? "ai" : "human",
    humanProbability,
    aiProbability,
  };
}
