"use client";

import { useMemo, useState } from "react";
import type { EmbeddingMapData, EmbeddingPoint } from "@/lib/types";
import { TYPE_ORDER, scoreBadge, typeColor } from "@/lib/explore";

/**
 * Every photo as a mark placed by its CNN embedding; similar-looking photos sit close together.
 * Color = product type, shape = listing (square) vs. customer (circle).
 * `highlight` dims every product type except the chosen one. Hover/tap a mark to see its pair, joined by a line.
 */
export function EmbeddingMap({ data, highlight = null, dark = false }: { data: EmbeddingMapData; highlight?: string | null; dark?: boolean }) {
  const [hovered, setHovered] = useState<EmbeddingPoint | null>(null);

  const { seller, customer } = useMemo(() => {
    if (!hovered) return { seller: null, customer: null };
    const same = data.points.filter((p) => p.pair_id === hovered.pair_id || (p.source === "seller" && p.parent_asin === hovered.parent_asin));
    return {
      seller: same.find((p) => p.source === "seller" && p.pair_id === hovered.pair_id) ?? same.find((p) => p.source === "seller") ?? null,
      customer: same.find((p) => p.source === "customer" && p.pair_id === hovered.pair_id) ?? null,
    };
  }, [hovered, data.points]);

  const W = 600;
  const H = 420;
  const px = (p: EmbeddingPoint) => 8 + p.x * (W - 16);
  const py = (p: EmbeddingPoint) => 8 + (1 - p.y) * (H - 16);
  const stroke = dark ? "#F2F2F0" : "#16161A";

  // draw matching points last so they sit on top of dimmed ones
  const ordered = useMemo(
    () => (highlight ? [...data.points].sort((a, b) => Number(a.category === highlight) - Number(b.category === highlight)) : data.points),
    [data.points, highlight],
  );

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setHovered(null)}
        className="w-full sm:col-span-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1C1814]"
        role="img" aria-label="Map of photos: similar-looking photos are close together">
        {ordered.map((p, i) => {
          const on = p === seller || p === customer;
          const dim = highlight !== null && p.category !== highlight;
          const fill = typeColor(p.category, dark);
          const common = {
            fill, fillOpacity: dim ? 0.1 : on ? 1 : 0.7,
            stroke: on ? stroke : "none", strokeWidth: 2,
            onMouseEnter: () => !dim && setHovered(p), onClick: () => !dim && setHovered(p),
            className: dim ? "" : "cursor-pointer",
          };
          const r = on ? 7 : 3.5;
          return p.source === "seller"
            ? <rect key={i} x={px(p) - r} y={py(p) - r} width={r * 2} height={r * 2} rx={1} {...common} />
            : <circle key={i} cx={px(p)} cy={py(p)} r={r} {...common} />;
        })}
        {seller && customer && (
          <line x1={px(seller)} y1={py(seller)} x2={px(customer)} y2={py(customer)}
            stroke={stroke} strokeWidth={2} strokeDasharray="5 3" pointerEvents="none" />
        )}
      </svg>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
          {TYPE_ORDER.map((c) => (
            <span key={c} className={`flex items-center gap-1.5 ${highlight && highlight !== c ? "opacity-40" : ""}`}>
              <span className="h-3 w-3 rounded-full" style={{ background: typeColor(c, dark) }} /> {c}
            </span>
          ))}
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 bg-neutral-500" /> Listing</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-neutral-500" /> Customer</span>
        </div>
        {hovered ? (
          <>
            <p className="text-sm text-neutral-800 dark:text-neutral-200">
              <strong>{hovered.category}</strong>: a person labeled this pair{" "}
              <strong>{hovered.label === "looks_worse" ? "looks worse" : "match"}</strong>
              {Number.isFinite(hovered.photo_gap_score) && (
                <> · <span className="rounded px-1.5 font-mono text-xs font-bold" style={scoreBadge(hovered.photo_gap_score)}>{Math.round(hovered.photo_gap_score)}/100</span></>
              )}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[seller, customer].map((p, i) =>
                p ? (
                  <figure key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image_url} alt={i === 0 ? "Listing photo" : "Customer photo"}
                      className="aspect-square w-full rounded-md object-cover bg-white border border-neutral-300 dark:border-neutral-700" />
                    <figcaption className="mt-1 font-mono text-[10px] uppercase text-neutral-500">{i === 0 ? "Listing" : "Customer"}</figcaption>
                  </figure>
                ) : (
                  <div key={i} />
                )
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Hover or tap a mark to see the photo and its partner, joined by a line. Close marks look alike to the CNN.
          </p>
        )}
      </div>
    </div>
  );
}
