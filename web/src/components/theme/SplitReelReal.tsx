import React from "react";
import { Film, PackageCheck } from "lucide-react";

interface SplitReelRealProps {
  reelContent: React.ReactNode;
  realContent: React.ReactNode;
  reelHeader?: string;
  realHeader?: string;
  className?: string;
}

export function SplitReelReal({
  reelContent,
  realContent,
  reelHeader = "REEL: What they show you",
  realHeader = "REAL: What actually arrives",
  className = "",
}: SplitReelRealProps) {
  return (
    <div
      className={`relative rounded-2xl border-2 border-neutral-800 dark:border-neutral-700 overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-2 ${className}`}
    >
      {/* Left (REEL) Side - Charcoal & Cinematic */}
      <div className="relative bg-reel-charcoal text-reel-text p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-neutral-800">
        <div className="bg-film-grain absolute inset-0 pointer-events-none opacity-40" />
        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse" />
              <span className="font-heading tracking-widest text-lg font-bold text-reel-text uppercase">
                REEL
              </span>
            </div>
            <span className="font-mono text-xs text-neutral-400 bg-neutral-900 px-2.5 py-1 rounded border border-neutral-800 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-neutral-400" />
              {reelHeader}
            </span>
          </div>

          <div className="flex items-center justify-center">{reelContent}</div>
        </div>

        <div className="relative z-10 pt-4 flex items-center justify-between text-[11px] font-mono text-neutral-400 border-t border-neutral-800/80 mt-6">
          <span>SOURCE: SELLER CATALOG</span>
          <span>RESOLUTION: 300 DPI STUDIO</span>
        </div>
      </div>

      {/* Right (REAL) Side - Kraft & Snapshot */}
      <div className="relative bg-real-paper dark:bg-[#1E1914] text-real-text dark:text-[#EBE5DB] p-6 sm:p-8 flex flex-col justify-between">
        <div className="bg-paper-grain absolute inset-0 pointer-events-none opacity-50" />
        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-real-border dark:border-[#3D3328]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-stamp-teal" />
              <span className="font-heading tracking-widest text-lg font-bold text-real-text dark:text-[#EBE5DB] uppercase">
                REAL
              </span>
            </div>
            <span className="font-mono text-xs text-real-muted dark:text-[#A89D8F] bg-[#EFE8DA] dark:bg-[#2A231C] px-2.5 py-1 rounded border border-real-border dark:border-[#3D3328] flex items-center gap-1.5">
              <PackageCheck className="w-3.5 h-3.5 text-stamp-teal" />
              {realHeader}
            </span>
          </div>

          <div className="flex items-center justify-center">{realContent}</div>
        </div>

        <div className="relative z-10 pt-4 flex items-center justify-between text-[11px] font-mono text-real-muted dark:text-[#A89D8F] border-t border-real-border dark:border-[#3D3328] mt-6">
          <span>SOURCE: CUSTOMER UNBOXING</span>
          <span>LOCATION: BUYER HANDS</span>
        </div>
      </div>
    </div>
  );
}
