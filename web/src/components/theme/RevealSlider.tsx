"use client";

import React, { useState } from "react";
import { PlaceholderImage } from "./PlaceholderImage";

interface RevealSliderProps {
  sellerContent?: React.ReactNode;
  customerContent?: React.ReactNode;
  aspectRatio?: string;
  className?: string;
}

export function RevealSlider({
  sellerContent,
  customerContent,
  aspectRatio = "aspect-square",
  className = "",
}: RevealSliderProps) {
  const [sliderPos, setSliderPos] = useState(50); // percentage

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      setSliderPos((prev) => Math.max(0, prev - 5));
    } else if (e.key === "ArrowRight") {
      setSliderPos((prev) => Math.min(100, prev + 5));
    } else if (e.key === "Home") {
      setSliderPos(0);
    } else if (e.key === "End") {
      setSliderPos(100);
    }
  };

  return (
    <div
      className={`relative select-none overflow-hidden rounded-xl border-2 border-neutral-800 shadow-2xl ${className}`}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="slider"
      aria-valuenow={sliderPos}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Listing vs. customer photo comparison slider"
    >
      {/* Background: Customer Photo (REAL) */}
      <div className={`relative w-full ${aspectRatio}`}>
        {customerContent || <PlaceholderImage type="customer" />}
        <div className="absolute bottom-3 right-3 z-10 px-2 py-0.5 rounded bg-real-paper/90 dark:bg-black/80 font-mono text-[10px] font-bold text-real-text dark:text-white border border-real-border">
          REAL
        </div>
      </div>

      {/* Foreground: Seller Photo (REEL) clipped */}
      <div
        className={`absolute inset-0 overflow-hidden ${aspectRatio}`}
        style={{
          clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
        }}
      >
        {sellerContent || <PlaceholderImage type="seller" />}
        <div className="absolute bottom-3 left-3 z-10 px-2 py-0.5 rounded bg-neutral-950/80 font-mono text-[10px] font-bold text-white border border-neutral-700">
          REEL
        </div>
      </div>

      {/* Drag Divider Line */}
      <div
        className="absolute top-0 bottom-0 z-20 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)] pointer-events-none"
        style={{ left: `${sliderPos}%` }}
      >
        {/* Grab Handle */}
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-stamp-red text-white flex items-center justify-center font-mono text-[11px] font-black shadow-lg border-2 border-white cursor-ew-resize">
          ⇄
        </div>
      </div>

      {/* Invisible Range Input for touch/mouse interaction */}
      <input
        type="range"
        min={0}
        max={100}
        value={sliderPos}
        onChange={(e) => setSliderPos(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
        aria-label="Drag to compare seller listing with customer photo"
      />
    </div>
  );
}
