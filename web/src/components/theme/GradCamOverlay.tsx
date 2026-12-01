"use client";

import { useEffect, useRef } from "react";

interface GradCamOverlayProps {
  grid: number[][]; // 14x14 grid with values 0.0 - 1.0
  className?: string;
  opacity?: number;
  visible?: boolean;
}

export function GradCamOverlay({
  grid,
  className = "",
  opacity = 0.65,
  visible = true,
}: GradCamOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !grid || grid.length === 0 || !visible) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rows = grid.length;
    const cols = grid[0].length;

    // Render 14x14 values to offscreen imageData
    const imgData = ctx.createImageData(cols, rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = Math.max(0, Math.min(1, grid[r][c]));
        const idx = (r * cols + c) * 4;

        // Turbo / Heatmap color mapping
        // val: 0.0 (blue/transparent) -> 0.5 (green/yellow) -> 1.0 (red)
        const red = Math.floor(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(val * 4 - 3))));
        const green = Math.floor(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(val * 4 - 2))));
        const blue = Math.floor(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(val * 4 - 1))));
        const alpha = Math.floor(255 * (val < 0.15 ? val * 0.5 : 0.85));

        imgData.data[idx] = red;
        imgData.data[idx + 1] = green;
        imgData.data[idx + 2] = blue;
        imgData.data[idx + 3] = alpha;
      }
    }

    // Render smoothed upscale to target canvas
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = cols;
    tempCanvas.height = rows;
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) return;
    tempCtx.putImageData(imgData, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
  }, [grid, visible]);

  if (!visible) return null;

  return (
    <canvas
      ref={canvasRef}
      width={140}
      height={140}
      className={`absolute inset-0 w-full h-full pointer-events-none rounded transition-opacity duration-300 ${className}`}
      style={{ opacity }}
    />
  );
}
