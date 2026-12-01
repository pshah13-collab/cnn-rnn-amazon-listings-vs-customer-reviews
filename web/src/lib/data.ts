import type {
  PipelineStats,
  FindingsData,
  ProductsSampleData,
  EmbeddingMapData,
  ModelResultsData,
  ModelMeta,
} from "./types";

// Helper for server-side or client-side loading
async function loadJson<T>(relativePath: string): Promise<T> {
  if (typeof window === "undefined") {
    // Server-side: read directly from public directory
    const fs = await import("fs/promises");
    const path = await import("path");
    const fullPath = path.join(process.cwd(), "public", relativePath);
    const content = await fs.readFile(fullPath, "utf-8");
    return JSON.parse(content) as T;
  } else {
    // Client-side: fetch from public URL
    const res = await fetch(`/${relativePath}`, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Failed to fetch /${relativePath}: ${res.statusText}`);
    }
    return (await res.json()) as T;
  }
}

export async function getPipelineStats(): Promise<PipelineStats> {
  return loadJson<PipelineStats>("data/pipeline_stats.json");
}

export async function getFindings(): Promise<FindingsData> {
  return loadJson<FindingsData>("data/findings.json");
}

export async function getProductsSample(): Promise<ProductsSampleData> {
  return loadJson<ProductsSampleData>("data/products_sample.json");
}

export async function getEmbeddingMap(): Promise<EmbeddingMapData> {
  return loadJson<EmbeddingMapData>("data/embedding_map.json");
}

export async function getModelResults(): Promise<ModelResultsData> {
  return loadJson<ModelResultsData>("data/model_results.json");
}

export async function getModelMeta(): Promise<ModelMeta> {
  return loadJson<ModelMeta>("models/model_meta.json");
}

export async function getVocab(): Promise<Record<string, number>> {
  return loadJson<Record<string, number>>("models/vocab.json");
}
