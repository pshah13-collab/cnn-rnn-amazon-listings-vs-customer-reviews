import type { ProductPair } from "./types";

// Everything the CNN story needs about one pair of photos.
export interface StoryInput {
  key: string; // changes whenever a new pair is chosen (triggers a new run)
  sellerSrc: string;
  customerSrc: string;
  precomputedScore?: number; // 0-100, from the notebook
  gradcam?: { seller: number[][]; customer: number[][] };
  humanLabel?: "match" | "looks_worse";
  title?: string;
}

export function pairToStoryInput(p: ProductPair): StoryInput {
  return {
    key: `pair-${p.pair_id}`,
    sellerSrc: p.seller_images[0],
    customerSrc: p.customer_images[0],
    precomputedScore: p.photo_gap_score,
    gradcam: p.gradcam,
    humanLabel: p.human_label,
    title: p.title,
  };
}

// Blue (low) -> paper (middle) -> red (high). One color scale for every heatmap on the site.
const LOW = [59, 111, 212];
const MID = [242, 238, 230];
const HIGH = [214, 69, 61];

export function heatRGB(v: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  const [a, b, u] = t < 0.5 ? [LOW, MID, t / 0.5] : [MID, HIGH, (t - 0.5) / 0.5];
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * u)) as [number, number, number];
}

export function flatten(grid: number[][]): { data: Float32Array; w: number; h: number } {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  const data = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = grid[y][x];
  return { data, w, h };
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
