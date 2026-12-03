import React from "react";

interface TapeDividerProps {
  label?: string;
  className?: string;
}

export function TapeDivider({
  label = "LISTINGS VS REVIEWS • INSPECTED & VERIFIED DISCREPANCY ANALYSIS • BATCH #2023",
  className = "",
}: TapeDividerProps) {
  return (
    <div
      className={`relative w-full py-4 my-8 overflow-hidden select-none pointer-events-none ${className}`}
    >
      <div className="relative w-full h-8 packing-tape flex items-center justify-center transform -rotate-[0.5deg] shadow-sm">
        <span className="font-mono text-[11px] font-bold text-[#473B2E] dark:text-[#D1C3B2] uppercase tracking-[0.25em] whitespace-nowrap opacity-85">
          {label}
        </span>
      </div>
    </div>
  );
}
