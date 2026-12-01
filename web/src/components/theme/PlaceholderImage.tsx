import React from "react";
import { Camera, Sparkles } from "lucide-react";

interface PlaceholderImageProps {
  type: "seller" | "customer";
  label?: string;
  subtitle?: string;
  className?: string;
  aspectRatio?: string;
}

export function PlaceholderImage({
  type,
  label,
  subtitle,
  className = "",
  aspectRatio = "aspect-square",
}: PlaceholderImageProps) {
  const isSeller = type === "seller";
  const displayLabel = label || (isSeller ? "seller photo" : "customer photo");
  const displaySubtitle =
    subtitle || (isSeller ? "Studio lighting • White backdrop" : "Unboxed • Ambient room lighting");

  return (
    <div
      className={`relative w-full ${aspectRatio} flex flex-col items-center justify-center p-4 text-center overflow-hidden transition-all ${
        isSeller
          ? "bg-gradient-to-br from-neutral-800 via-neutral-900 to-neutral-950 text-neutral-200 border border-neutral-700/60"
          : "bg-gradient-to-br from-[#EDE4D5] via-[#E2D5C3] to-[#D5C4AE] dark:from-[#2A241E] dark:via-[#221C17] dark:to-[#1A1612] text-neutral-800 dark:text-neutral-200 border border-[#D1BEA8] dark:border-[#3D3328]"
      } ${className}`}
    >
      {/* Background grid lines */}
      <div
        className={`absolute inset-0 pointer-events-none opacity-20 ${
          isSeller
            ? "bg-[linear-gradient(to_right,#ffffff15_1px,transparent_1px),linear-gradient(to_bottom,#ffffff15_1px,transparent_1px)] bg-[size:1.5rem_1.5rem]"
            : "bg-[linear-gradient(to_right,#00000015_1px,transparent_1px),linear-gradient(to_bottom,#00000015_1px,transparent_1px)] bg-[size:1.5rem_1.5rem]"
        }`}
      />

      <div className="relative z-10 flex flex-col items-center gap-2 max-w-[85%]">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shadow-inner ${
            isSeller
              ? "bg-neutral-800 text-neutral-300 border border-neutral-700"
              : "bg-[#F7F3EA] dark:bg-[#352C22] text-[#2B2620] dark:text-[#EAE3D5] border border-[#C9A27A]/50"
          }`}
        >
          {isSeller ? (
            <Sparkles className="w-5 h-5 text-amber-300" />
          ) : (
            <Camera className="w-5 h-5 text-[#C9A27A]" />
          )}
        </div>

        <div className="space-y-0.5">
          <span
            className={`font-mono text-xs uppercase tracking-wider font-semibold px-2 py-0.5 rounded ${
              isSeller
                ? "bg-neutral-800/80 text-neutral-300 border border-neutral-700"
                : "bg-[#F7F3EA]/90 dark:bg-[#352C22] text-[#2B2620] dark:text-[#EAE3D5] border border-[#C9A27A]/40"
            }`}
          >
            {displayLabel}
          </span>
          <p className="text-[11px] opacity-75 leading-tight">{displaySubtitle}</p>
        </div>
      </div>
    </div>
  );
}
