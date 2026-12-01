// Client-side ONNX Runtime Web inference engine
import type * as OrtType from "onnxruntime-web";
import type { ModelMeta } from "./types";

let cnnSession: OrtType.InferenceSession | null = null;
let rnnSession: OrtType.InferenceSession | null = null;
let modelMeta: ModelMeta | null = null;
let vocab: Record<string, number> | null = null;

export async function getOrt(): Promise<typeof OrtType> {
  if (typeof window === "undefined") {
    throw new Error("ONNX Runtime is only available in the browser.");
  }
  const win = window as unknown as { ort?: typeof OrtType };
  if (win.ort) {
    win.ort.env.wasm.wasmPaths = "/";
    win.ort.env.wasm.numThreads = 1;
    return win.ort;
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="/ort.wasm.min.js"]');
    if (existing) {
      existing.addEventListener("load", () => {
        if (win.ort) {
          win.ort.env.wasm.wasmPaths = "/";
          win.ort.env.wasm.numThreads = 1;
          resolve(win.ort);
        } else {
          reject(new Error("Failed to initialize ONNX Runtime from /ort.wasm.min.js"));
        }
      });
      existing.addEventListener("error", (e) => reject(e));
      return;
    }

    const script = document.createElement("script");
    script.src = "/ort.wasm.min.js";
    script.async = true;
    script.onload = () => {
      if (win.ort) {
        win.ort.env.wasm.wasmPaths = "/";
        win.ort.env.wasm.numThreads = 1;
        resolve(win.ort);
      } else {
        reject(new Error("window.ort is not defined after loading /ort.wasm.min.js"));
      }
    };
    script.onerror = (err) => reject(new Error("Failed to load /ort.wasm.min.js: " + err));
    document.head.appendChild(script);
  });
}

export async function getModelMetadata(): Promise<ModelMeta> {
  if (modelMeta) return modelMeta;
  const res = await fetch("/models/model_meta.json");
  modelMeta = await res.json();
  return modelMeta!;
}

export async function getVocabMap(): Promise<Record<string, number>> {
  if (vocab) return vocab;
  const res = await fetch("/models/vocab.json");
  vocab = await res.json();
  return vocab!;
}

export async function loadCnnModel(onProgress?: (msg: string) => void) {
  if (cnnSession) return cnnSession;
  onProgress?.("Initializing WebAssembly runtime...");
  const ortModule = await getOrt();
  onProgress?.("Loading Siamese CNN model (~18 MB)...");
  cnnSession = await ortModule.InferenceSession.create("/models/cnn.onnx", {
    executionProviders: ["wasm"],
  });
  onProgress?.("CNN model ready.");
  return cnnSession;
}

export async function loadRnnModel(onProgress?: (msg: string) => void) {
  if (rnnSession) return rnnSession;
  onProgress?.("Initializing WebAssembly runtime...");
  const ortModule = await getOrt();
  onProgress?.("Loading LSTM sentiment model (~6 MB)...");
  rnnSession = await ortModule.InferenceSession.create("/models/rnn.onnx", {
    executionProviders: ["wasm"],
  });
  onProgress?.("LSTM model ready.");
  return rnnSession;
}

/**
 * Converts an image element or canvas into a Float32Array in NHWC [1, 224, 224, 3] layout,
 * with raw pixel values in [0, 255] as expected by Keras EfficientNet.
 */
export function imageToNHWC(source: HTMLImageElement | HTMLCanvasElement): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = 224;
  canvas.height = 224;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get 2D canvas context");

  ctx.drawImage(source, 0, 0, 224, 224);
  const imgData = ctx.getImageData(0, 0, 224, 224).data;

  // Float32Array of 224 * 224 * 3 (RGB channels only)
  const nhwc = new Float32Array(224 * 224 * 3);
  let srcIdx = 0;
  let dstIdx = 0;
  const totalPixels = 224 * 224;

  for (let p = 0; p < totalPixels; p++) {
    nhwc[dstIdx] = imgData[srcIdx]; // R
    nhwc[dstIdx + 1] = imgData[srcIdx + 1]; // G
    nhwc[dstIdx + 2] = imgData[srcIdx + 2]; // B
    srcIdx += 4;
    dstIdx += 3;
  }

  return nhwc;
}

export interface FMapChannelData {
  channelIndex: number;
  width: number;
  height: number;
  data: number[][]; // normalized 0..1 values for 2D visualization
}

export interface FMapLayerResult {
  layerName: string;
  label: string;
  channels: FMapChannelData[];
}

export interface CnnInferenceResult {
  gapScore: number;
  verdict: "AS PICTURED" | "LOOKS WORSE";
  matchProb: number;
  looksWorseProb: number;
  fmaps: FMapLayerResult[];
}

/**
 * Runs Siamese CNN inference given seller and customer Float32Array tensors.
 */
export async function runCnn(
  sellerData: Float32Array,
  customerData: Float32Array
): Promise<CnnInferenceResult> {
  const ortModule = await getOrt();
  const session = await loadCnnModel();
  const meta = await getModelMetadata();

  const sellerTensor = new ortModule.Tensor("float32", sellerData, [1, 224, 224, 3]);
  const customerTensor = new ortModule.Tensor("float32", customerData, [1, 224, 224, 3]);

  const feeds = {
    seller: sellerTensor,
    customer: customerTensor,
  };

  const results = await session.run(feeds);

  // Extract probability: probs has shape [1, 2]
  const probs = results.probs.data as Float32Array;
  const matchProb = probs[0];
  const looksWorseProb = probs[1];
  const gapScore = Math.max(0, Math.min(100, Math.round(looksWorseProb * 100 * 10) / 10));
  const verdict = gapScore >= 50 ? "LOOKS WORSE" : "AS PICTURED";

  // Extract feature maps from the customer photo
  const fmaps: FMapLayerResult[] = [];

  for (const layerMeta of meta.fmap_layers) {
    const tensor = results[layerMeta.name];
    if (!tensor) continue;

    const data = tensor.data as Float32Array;
    // Tensor shape is [1, H, W, C]
    const H = typeof layerMeta.shape[1] === "number" ? (layerMeta.shape[1] as number) : 56;
    const W = typeof layerMeta.shape[2] === "number" ? (layerMeta.shape[2] as number) : 56;
    const C = typeof layerMeta.shape[3] === "number" ? (layerMeta.shape[3] as number) : 24;

    const channelResults: FMapChannelData[] = [];

    for (const chIdx of layerMeta.channels) {
      if (chIdx >= C) continue;

      let minVal = Infinity;
      let maxVal = -Infinity;
      const rawGrid: number[][] = [];

      for (let y = 0; y < H; y++) {
        const row: number[] = [];
        for (let x = 0; x < W; x++) {
          const val = data[(y * W + x) * C + chIdx];
          if (val < minVal) minVal = val;
          if (val > maxVal) maxVal = val;
          row.push(val);
        }
        rawGrid.push(row);
      }

      const range = maxVal - minVal || 1;
      const normalizedGrid = rawGrid.map((row) =>
        row.map((v) => Math.max(0, Math.min(1, (v - minVal) / range)))
      );

      channelResults.push({
        channelIndex: chIdx,
        width: W,
        height: H,
        data: normalizedGrid,
      });
    }

    fmaps.push({
      layerName: layerMeta.name,
      label: layerMeta.label,
      channels: channelResults,
    });
  }

  return {
    gapScore,
    verdict,
    matchProb,
    looksWorseProb,
    fmaps,
  };
}

/**
 * Tokenizes review text according to model_meta rules.
 */
export function tokenizeReview(
  text: string,
  vocab: Record<string, number>
): { words: string[]; tokens: Int32Array; nTokens: number } {
  const words = (text.toLowerCase().match(/[a-z0-9']+/g) || []).slice(0, 200);
  const nTokens = words.length;

  const tokens = new Int32Array(200); // 0 = <pad>
  for (let i = 0; i < nTokens; i++) {
    tokens[i] = vocab[words[i]] !== undefined ? vocab[words[i]] : 1; // 1 = <unk>
  }

  return { words, tokens, nTokens };
}

export interface RnnInferenceResult {
  words: string[];
  stepProbabilities: number[];
  finalProbability: number;
  verdict: "COMPLAINT DETECTED" | "NO COMPLAINT";
}

/**
 * Runs LSTM review sentiment inference.
 */
export async function runRnn(
  text: string
): Promise<RnnInferenceResult> {
  const ortModule = await getOrt();
  const session = await loadRnnModel();
  const vocabMap = await getVocabMap();

  const { words, tokens, nTokens } = tokenizeReview(text, vocabMap);

  if (nTokens === 0) {
    return {
      words: [],
      stepProbabilities: [],
      finalProbability: 0,
      verdict: "NO COMPLAINT",
    };
  }

  const tokenTensor = new ortModule.Tensor("int32", tokens, [1, 200]);
  const results = await session.run({ tokens: tokenTensor });

  const probs = results.probs.data as Float32Array;
  const stepProbabilities: number[] = [];

  for (let i = 0; i < nTokens; i++) {
    stepProbabilities.push(probs[i]);
  }

  const finalProbability = nTokens > 0 ? probs[nTokens - 1] : 0;
  const verdict = finalProbability >= 0.5 ? "COMPLAINT DETECTED" : "NO COMPLAINT";

  return {
    words,
    stepProbabilities,
    finalProbability,
    verdict,
  };
}

// ---------------------------------------------------------------------------
// Story helpers: full CNN outputs for the step-by-step CNN story
// ---------------------------------------------------------------------------

/** Loads an image so its pixels can be read into a canvas. Remote images need CORS. */
export function loadImageForModel(src: string): Promise<HTMLImageElement> {
  const attempt = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (/^https?:/.test(url)) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("image-load-failed"));
      img.src = url;
    });
  // A copy of the photo cached by a normal <img> tag can block a CORS read, so retry with a fresh URL.
  return attempt(src).catch(() =>
    /^https?:/.test(src) ? attempt(src + (src.includes("?") ? "&" : "?") + "rvr=1") : Promise.reject(new Error("image-load-failed"))
  );
}

export interface StoryLayer {
  name: string;
  label: string;
  w: number;
  h: number;
  tiles: Float32Array[]; // one 0..1 grid (w*h, row-major) per selected channel
}

export interface CnnFullResult {
  matchProb: number;
  looksWorseProb: number;
  score: number; // 0-100
  embSeller: Float32Array;
  embCustomer: Float32Array;
  layersSeller: StoryLayer[];
  layersCustomer: StoryLayer[];
  diffMap: { data: Float32Array; w: number; h: number }; // where the top-layer features differ most, 0..1
}

type OrtResults = Record<string, OrtType.Tensor>;

function readLayers(results: OrtResults, meta: ModelMeta): { layers: StoryLayer[]; top: Float32Array | null; topDims: number[] } {
  const layers: StoryLayer[] = [];
  let top: Float32Array | null = null;
  let topDims: number[] = [];
  for (let li = 0; li < meta.fmap_layers.length; li++) {
    const lm = meta.fmap_layers[li];
    const t = results[lm.name];
    if (!t) continue;
    const dims = Array.from(t.dims);
    const H = dims[1];
    const W = dims[2];
    const C = dims[3];
    const data = t.data as Float32Array;
    if (li === meta.fmap_layers.length - 1) {
      top = data;
      topDims = [H, W, C];
    }
    const tiles: Float32Array[] = [];
    for (const ch of lm.channels) {
      if (ch >= C) continue;
      const g = new Float32Array(H * W);
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < H * W; i++) {
        const v = data[i * C + ch];
        g[i] = v;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const range = hi - lo || 1;
      for (let i = 0; i < H * W; i++) g[i] = (g[i] - lo) / range;
      tiles.push(g);
    }
    layers.push({ name: lm.name, label: lm.label, w: W, h: H, tiles });
  }
  return { layers, top, topDims };
}

let cnnQueue: Promise<unknown> = Promise.resolve();

/** One photo pair -> verdict, both embeddings, feature maps of BOTH photos and a difference map. */
export function runCnnFull(sellerData: Float32Array, customerData: Float32Array): Promise<CnnFullResult> {
  const job = cnnQueue.then(async () => {
    const ortModule = await getOrt();
    const session = await loadCnnModel();
    const meta = await getModelMetadata();
    const T = (d: Float32Array) => new ortModule.Tensor("float32", d, [1, 224, 224, 3]);

    // Run 1: the real pair (verdict + customer feature maps)
    const r1 = (await session.run({ seller: T(sellerData), customer: T(customerData) })) as unknown as OrtResults;
    // Run 2: seller photo in both slots, only to get the seller photo's feature maps
    const r2 = (await session.run({ seller: T(sellerData), customer: T(sellerData) })) as unknown as OrtResults;

    const probs = r1.probs.data as Float32Array;
    const c = readLayers(r1, meta);
    const s = readLayers(r2, meta);

    const [H, W, C] = c.topDims;
    const diff = new Float32Array(H * W);
    if (c.top && s.top) {
      const ct: Float32Array = c.top;
      const st: Float32Array = s.top;
      let hi = 0;
      for (let i = 0; i < H * W; i++) {
        let sum = 0;
        for (let k = 0; k < C; k++) sum += Math.abs(ct[i * C + k] - st[i * C + k]);
        diff[i] = sum / C;
        if (diff[i] > hi) hi = diff[i];
      }
      for (let i = 0; i < H * W; i++) diff[i] = hi > 0 ? diff[i] / hi : 0;
    }

    return {
      matchProb: probs[0],
      looksWorseProb: probs[1],
      score: Math.round(probs[1] * 1000) / 10,
      embSeller: Float32Array.from(r1.embedding_seller.data as Float32Array),
      embCustomer: Float32Array.from(r1.embedding_customer.data as Float32Array),
      layersSeller: s.layers,
      layersCustomer: c.layers,
      diffMap: { data: diff, w: W || 7, h: H || 7 },
    };
  });
  cnnQueue = job.catch(() => undefined);
  return job;
}

let rnnQueue: Promise<unknown> = Promise.resolve();

/** Same as runRnn, but never runs two reviews through the model at the same time. */
export function runRnnQueued(text: string): Promise<RnnInferenceResult> {
  const job = rnnQueue.then(() => runRnn(text));
  rnnQueue = job.catch(() => undefined);
  return job;
}
