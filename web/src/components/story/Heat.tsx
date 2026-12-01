"use client";

import { useEffect, useRef } from "react";
import { heatRGB } from "@/lib/story";

interface HeatProps {
  data: ArrayLike<number>; // row-major values in 0..1
  w: number;
  h: number;
  className?: string;
  smooth?: boolean; // blur the cells together (heatmap overlays) instead of crisp squares
  alpha?: number; // 0..1, for overlays
  fadeLow?: boolean; // make low values more transparent (overlays)
  label?: string; // accessible description
}

/** Draws a small grid of numbers as colored cells: blue = low, red = high. */
export function Heat({ data, w, h, className = "", smooth = false, alpha = 1, fadeLow = false, label }: HeatProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !w || !h) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = data[i] ?? 0;
      const [r, g, b] = heatRGB(v);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = b;
      const a = fadeLow ? 0.25 + 0.75 * Math.max(0, Math.min(1, v)) : 1;
      img.data[i * 4 + 3] = Math.round(255 * alpha * a);
    }
    if (!smooth) {
      canvas.width = w;
      canvas.height = h;
      ctx.putImageData(img, 0, 0);
      return;
    }
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    tmp.getContext("2d")?.putImageData(img, 0, 0);
    canvas.width = 112;
    canvas.height = 112;
    ctx.clearRect(0, 0, 112, 112);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tmp, 0, 0, 112, 112);
  }, [data, w, h, smooth, alpha, fadeLow]);

  return (
    <canvas
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      style={{ imageRendering: smooth ? "auto" : "pixelated" }}
    />
  );
}

/** Small legend for the blue -> red scale. */
export function HeatLegend({ low = "low", high = "high" }: { low?: string; high?: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
      <span>{low}</span>
      <span
        aria-hidden="true"
        className="inline-block h-2 w-20 rounded-full"
        style={{ background: "linear-gradient(90deg, rgb(59,111,212), rgb(242,238,230), rgb(214,69,61))" }}
      />
      <span>{high}</span>
    </span>
  );
}
