import React from "react";

interface FilmFrameProps {
  children?: React.ReactNode;
  frameNumber?: string;
  title?: string;
  className?: string;
}

export function FilmFrame({
  children,
  frameNumber = "24A",
  title = "STUDIO REEL",
  className = "",
}: FilmFrameProps) {
  return (
    <div
      className={`relative rounded-lg bg-reel-charcoal border-2 border-neutral-800 text-reel-text shadow-cinematic overflow-hidden ${className}`}
    >
      {/* Top Sprocket Hole Strip */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-neutral-950 border-b border-neutral-800/80 select-none">
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={`top-sprocket-${i}`}
              className="w-2.5 h-3.5 rounded-sm bg-neutral-900 border border-neutral-800 shrink-0 shadow-inner"
            />
          ))}
        </div>
        <div className="flex items-center gap-2 pl-3 shrink-0">
          <span className="font-mono text-[10px] tracking-widest text-neutral-400 font-bold">
            EXP • {frameNumber}
          </span>
          <span className="font-mono text-[9px] text-neutral-500 uppercase tracking-wider">
            {title}
          </span>
        </div>
      </div>

      {/* Main Image Area with film grain */}
      <div className="relative bg-film-grain bg-neutral-900/60 p-2 sm:p-3">
        {children}
      </div>

      {/* Bottom Sprocket Hole Strip */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-neutral-950 border-t border-neutral-800/80 select-none">
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={`bottom-sprocket-${i}`}
              className="w-2.5 h-3.5 rounded-sm bg-neutral-900 border border-neutral-800 shrink-0 shadow-inner"
            />
          ))}
        </div>
        <span className="font-mono text-[9px] text-neutral-500 tracking-widest uppercase pl-3 shrink-0">
          SAFETY FILM • 35MM
        </span>
      </div>
    </div>
  );
}
