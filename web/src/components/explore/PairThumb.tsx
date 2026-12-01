"use client";

import type { ProductPair } from "@/lib/types";
import { scoreBadge, typeColor } from "@/lib/explore";

/** Listing photo + customer photo side by side, with the looks worse score badge and the person's label. */
export function PairThumb({ p, dark, extra }: { p: ProductPair; dark: boolean; extra?: React.ReactNode }) {
  const s = Math.round(p.photo_gap_score);
  return (
    <figure className="rounded-xl border-2 border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#1C1814] p-2 space-y-2">
      <div className="relative grid grid-cols-2 gap-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.seller_images[0]} alt={`Listing photo: ${p.title}`} loading="lazy"
          className="aspect-square w-full rounded-md object-cover bg-reel-charcoal" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.customer_images[0]} alt={`Customer photo: ${p.title}`} loading="lazy"
          className="aspect-square w-full rounded-md object-cover bg-real-panel" />
        <span className="absolute left-1 top-1 rounded bg-neutral-900/80 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">Listing</span>
        <span className="absolute right-1 top-1 rounded bg-neutral-900/80 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">Customer</span>
        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold shadow"
          style={scoreBadge(s)} title="Looks worse score (0 = matches, 100 = looks worse)">
          {s}/100
        </span>
      </div>
      <figcaption className="space-y-1">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-neutral-600 dark:text-neutral-400">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: typeColor(p.category, dark) }} aria-hidden="true" />
          {p.category}{p.price ? ` · $${p.price.toFixed(2)}` : ""}
        </p>
        <p className="text-xs text-neutral-800 dark:text-neutral-200">
          Person said: <strong className={p.human_label === "looks_worse" ? "text-stamp-red" : "text-stamp-teal"}>
            {p.human_label === "looks_worse" ? "looks worse ✗" : "matches ✓"}
          </strong>
        </p>
        {extra}
      </figcaption>
    </figure>
  );
}
