import React from "react";

interface PolaroidProps {
  children?: React.ReactNode;
  caption?: string;
  timestamp?: string;
  rotation?: number; // degrees, recommended -3 to 3
  className?: string;
}

export function Polaroid({
  children,
  caption = "Customer delivery photo",
  timestamp = "Verified Purchase",
  rotation = -1.5,
  className = "",
}: PolaroidProps) {
  return (
    <div
      className={`relative inline-block w-full max-w-sm rounded-sm bg-real-paper dark:bg-[#221C17] text-real-text dark:text-[#EBE5DB] p-3 pt-5 pb-5 border border-real-border dark:border-[#3D3328] shadow-polaroid dark:shadow-polaroid-dark transition-transform hover:scale-[1.01] ${className}`}
      style={{
        transform: `rotate(${rotation}deg)`,
      }}
    >
      {/* Tape Strip on Top */}
      <div
        className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-24 h-7 packing-tape transform -rotate-1 shadow-sm rounded-[1px] pointer-events-none z-20 opacity-90"
        title="Packing tape"
      />

      {/* Image container */}
      <div className="relative overflow-hidden bg-paper-grain border border-neutral-300/60 dark:border-neutral-700/60 shadow-inner">
        {children}
      </div>

      {/* Caption bottom chin */}
      <div className="pt-3 px-1 flex items-baseline justify-between gap-2">
        <p className="font-sans text-xs font-medium text-real-text dark:text-[#EBE5DB] truncate">
          {caption}
        </p>
        <span className="font-mono text-[10px] text-real-muted dark:text-[#A89D8F] shrink-0 uppercase tracking-tight">
          {timestamp}
        </span>
      </div>
    </div>
  );
}
