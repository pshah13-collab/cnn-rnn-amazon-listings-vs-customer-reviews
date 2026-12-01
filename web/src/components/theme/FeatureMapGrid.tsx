"use client";

import { useEffect, useRef } from "react";
import type { FMapLayerResult } from "@/lib/inference";

interface MiniHeatmapProps {
  data: number[][];
  width: number;
  height: number;
  className?: string;
}

function MiniHeatmap({ data, width, height, className = "" }: MiniHeatmapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !data || data.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgData = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const val = data[y][x];
        const idx = (y * width + x) * 4;

        // Turbo / viridis heatmap style:
        const r = Math.floor(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(val * 4 - 3))));
        const g = Math.floor(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(val * 4 - 2))));
        const b = Math.floor(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(val * 4 - 1))));

        imgData.data[idx] = r;
        imgData.data[idx + 1] = g;
        imgData.data[idx + 2] = b;
        imgData.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [data, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`w-full aspect-square rounded image-render-pixelated shadow-inner ${className}`}
    />
  );
}

interface FeatureMapGridProps {
  layers: FMapLayerResult[];
  className?: string;
}

export function FeatureMapGrid({ layers, className = "" }: FeatureMapGridProps) {
  return (
    <div className={`space-y-6 ${className}`}>
      {layers.map((layer) => (
        <div
          key={layer.layerName}
          className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono text-xs">
            <span className="font-bold text-amber-300 uppercase tracking-wide">
              {layer.layerName} • {layer.label}
            </span>
            <span className="text-[10px] text-neutral-400">
              8 Selected Channels (Customer Photo)
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
            {layer.channels.map((ch) => (
              <div
                key={ch.channelIndex}
                className="group relative flex flex-col items-center bg-black/60 p-1.5 rounded border border-neutral-800 hover:border-stamp-red transition-all hover:scale-110 z-0 hover:z-10"
              >
                <MiniHeatmap data={ch.data} width={ch.width} height={ch.height} />
                <span className="font-mono text-[9px] text-neutral-400 group-hover:text-white mt-1">
                  ch.{ch.channelIndex}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
