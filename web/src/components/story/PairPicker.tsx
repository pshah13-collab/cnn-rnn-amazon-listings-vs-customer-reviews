"use client";

import type { ProductPair } from "@/lib/types";

interface PairPickerProps {
  pairs: ProductPair[];
  selectedId?: number;
  onSelect: (p: ProductPair) => void;
  label?: string;
}

/** A horizontal strip of example pairs (customer photo thumbnails). */
export function PairPicker({ pairs, selectedId, onSelect, label = "Pick a real pair" }: PairPickerProps) {
  if (pairs.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="font-mono text-[10px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400">{label}</p>
      <div className="flex gap-2 overflow-x-auto pb-2 snap-x" role="listbox" aria-label={label}>
        {pairs.map((p) => {
          const active = p.pair_id === selectedId;
          return (
            <button
              key={p.pair_id}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => onSelect(p)}
              title={`${p.category}: ${p.title}`}
              className={`relative shrink-0 snap-start rounded-lg overflow-hidden border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-stamp-red ${
                active
                  ? "border-stamp-red scale-105 shadow-md"
                  : "border-neutral-300 dark:border-neutral-700 opacity-75 hover:opacity-100"
              }`}
            >
              <span className="flex">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.seller_images[0]} alt="" loading="lazy" className="h-12 w-12 object-cover bg-white" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.customer_images[0]} alt="" loading="lazy" className="h-12 w-12 object-cover bg-white" />
              </span>
              <span className="sr-only">
                {p.category}, labeled {p.human_label === "looks_worse" ? "looks worse" : "match"}
              </span>
              <span
                aria-hidden="true"
                className={`absolute bottom-0 inset-x-0 text-[9px] font-mono font-bold uppercase text-white text-center ${
                  p.human_label === "looks_worse" ? "bg-stamp-red/90" : "bg-stamp-teal/90"
                }`}
              >
                {p.category.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
