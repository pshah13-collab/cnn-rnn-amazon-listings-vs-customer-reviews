"use client";

import type { ReactNode } from "react";

export interface BarItem {
  label: string;
  value: number;
  display?: string;
  color?: string;
  note?: string;
}

/** Simple horizontal bars, labeled directly (no legend needed). */
export function Bars({ items, max, refLine }: { items: BarItem[]; max: number; refLine?: { value: number; label: string } }) {
  return (
    <div className="relative space-y-2.5">
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[7.5rem_1fr] sm:grid-cols-[9rem_1fr] items-center gap-3">
          <span className="text-sm text-neutral-800 dark:text-neutral-200 truncate" title={it.label}>
            {it.label}
          </span>
          <div className="relative h-7 rounded-md bg-neutral-200/70 dark:bg-neutral-800">
            <div className="h-7 rounded-md transition-all duration-700"
              style={{ width: `${Math.max(2, (it.value / max) * 100)}%`, background: it.color ?? "rgb(214,69,61)" }} />
            <span className="absolute inset-y-0 left-2 flex items-center font-mono text-xs font-bold text-white mix-blend-normal drop-shadow">
              {it.display ?? it.value}
            </span>
            {it.note && (
              <span className="absolute inset-y-0 right-2 flex items-center font-mono text-[10px] text-neutral-600 dark:text-neutral-400">
                {it.note}
              </span>
            )}
            {refLine && (
              <span className="absolute inset-y-[-4px] border-l-2 border-dashed border-neutral-500"
                style={{ left: `${(refLine.value / max) * 100}%` }} aria-hidden="true" />
            )}
          </div>
        </div>
      ))}
      {refLine && (
        <p className="pl-[8.25rem] sm:pl-[9.75rem] font-mono text-[10px] text-neutral-500">- - - {refLine.label}</p>
      )}
    </div>
  );
}

/** Two-line mini chart (training vs. validation loss). */
export function LossChart({ title, train, val, note }: { title: string; train: number[]; val: number[]; note?: ReactNode }) {
  const W = 260;
  const H = 120;
  const all = [...train, ...val].filter((v) => Number.isFinite(v));
  if (all.length === 0) return null;
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const n = Math.max(train.length, val.length);
  const x = (i: number) => (n <= 1 ? W / 2 : 10 + (i / (n - 1)) * (W - 20));
  const y = (v: number) => H - 14 - ((v - lo) / (hi - lo || 1)) * (H - 28);
  const line = (vs: number[]) => vs.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <figure className="rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1C1814] p-2">
      <figcaption className="font-mono text-[10px] font-bold uppercase text-neutral-700 dark:text-neutral-300 truncate">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${title}: training and validation loss per epoch`}>
        <path d={line(train)} fill="none" stroke="rgb(42,157,143)" strokeWidth={2} />
        <path d={line(val)} fill="none" stroke="rgb(214,69,61)" strokeWidth={2} />
        <text x={W - 4} y={H - 2} textAnchor="end" fontSize={9} className="fill-neutral-500">epochs: {n}</text>
      </svg>
      {note && <p className="font-mono text-[10px] text-neutral-500">{note}</p>}
    </figure>
  );
}
