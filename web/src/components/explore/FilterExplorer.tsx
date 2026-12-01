"use client";

import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import type { EmbeddingMapData, FindingsData, ProductPair } from "@/lib/types";
import { TYPE_ORDER, inBand, typeColor } from "@/lib/explore";
import { EmbeddingMap } from "@/components/story/EmbeddingMap";
import { Term } from "@/components/Term";
import { ChartTip, axisProps, gridStroke } from "./AskTheData";
import { PairThumb } from "./PairThumb";

interface TipRow { name?: unknown; value?: unknown; color?: string; payload?: unknown }
interface TipProps { active?: boolean; payload?: ReadonlyArray<TipRow>; label?: unknown }

/** Counts up to `value` (instant with reduced motion). */
function Counter({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(value);
  useEffect(() => {
    if (reduce) {
      setN(value);
      return;
    }
    let raf = 0;
    const from = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 700);
      setN(from + (value - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);
  return <>{n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</>;
}

type Tile = { label: React.ReactNode; value?: number; decimals?: number; suffix?: string; text?: string; title?: string };

function Chip({ on, onClick, children, color }: { on: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm transition-colors ${
        on ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900" : "border-neutral-300 dark:border-neutral-700 hover:border-neutral-900 dark:hover:border-white"
      }`}>
      {color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden="true" />}
      {children}
    </button>
  );
}

const panel = "rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] p-5 space-y-3";
const h3 = "font-heading text-lg font-bold uppercase tracking-wide text-neutral-900 dark:text-white";

export function FilterExplorer({ f, e, pairs, dark }: { f: FindingsData; e: EmbeddingMapData; pairs: ProductPair[]; dark: boolean }) {
  const [type, setType] = useState<string | null>(null);
  const [band, setBand] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const ax = axisProps(dark);
  const types = TYPE_ORDER.filter((t) => f.by_category.some((c) => c.category === t));

  const tiles: Tile[] = useMemo(() => {
    const cat = type ? f.by_category.find((c) => c.category === type) : null;
    if (cat) {
      return [
        { label: "Labeled pairs", value: cat.pairs },
        { label: <>Avg <Term k="score" /></>, value: cat.photo_gap_score, decimals: 1, suffix: "/100" },
        { label: "Labeled looks worse", value: cat.looks_worse_pct, decimals: 1, suffix: "%" },
        { label: "Reviews that complain", value: cat.complaint_rate_pct, decimals: 1, suffix: "%" },
        { label: "Avg star rating", value: cat.avg_rating, decimals: 2, suffix: " ★" },
      ];
    }
    const pb = band ? f.by_price_band.find((b) => b.band === band) : null;
    if (pb) {
      const na = "Not split by price in the data";
      return [
        { label: "Labeled pairs", value: pb.pairs },
        { label: <>Avg <Term k="score" /></>, value: pb.photo_gap_score, decimals: 1, suffix: "/100" },
        { label: "Labeled looks worse", text: "—", title: na },
        { label: "Reviews that complain", value: pb.complaint_rate_pct, decimals: 1, suffix: "%" },
        { label: "Avg star rating", text: "—", title: na },
      ];
    }
    // All: totals and pair-weighted means are exact; the other two are shown as the range across types
    const total = f.by_category.reduce((a, c) => a + c.pairs, 0);
    const wavg = (k: "photo_gap_score" | "looks_worse_pct") => f.by_category.reduce((a, c) => a + c.pairs * c[k], 0) / total;
    const range = (k: "complaint_rate_pct" | "avg_rating", d: number, s: string) => {
      const v = f.by_category.map((c) => c[k]);
      return `${Math.min(...v).toFixed(d)}–${Math.max(...v).toFixed(d)}${s}`;
    };
    return [
      { label: "Labeled pairs", value: total },
      { label: <>Avg <Term k="score" /></>, value: wavg("photo_gap_score"), decimals: 1, suffix: "/100" },
      { label: "Labeled looks worse", value: wavg("looks_worse_pct"), decimals: 1, suffix: "%" },
      { label: "Reviews that complain", text: range("complaint_rate_pct", 0, "%"), title: "Range across product types" },
      { label: "Avg star rating", text: range("avg_rating", 2, ""), title: "Range across product types" },
    ];
  }, [f, type, band]);

  const scatterByType = useMemo(
    () => types.map((t) => ({ t, rows: f.gap_vs_rating.filter((g) => g.category === t) })),
    [f, types],
  );

  const trendData = useMemo(() => {
    const years = Array.from(new Set(f.complaint_trend.map((t) => t.year))).sort();
    return years.map((year) => {
      const row: Record<string, number | null> = { year };
      types.forEach((c) => {
        const hit = f.complaint_trend.find((t) => t.year === year && t.category === c);
        row[c] = hit ? hit.complaint_rate_pct : null;
        row[`${c}__n`] = hit ? hit.reviews : null;
      });
      return row;
    });
  }, [f, types]);

  const examples = useMemo(
    () => pairs.filter((p) => (!type || p.category === type) && (!band || inBand(p.price, band)))
      .sort((a, b) => b.photo_gap_score - a.photo_gap_score),
    [pairs, type, band],
  );

  const active = (t: string) => !type || type === t;

  return (
    <section className="space-y-5">
      {/* Filters, one row above everything they control */}
      <div className="sticky top-16 z-20 -mx-4 sm:mx-0 space-y-2 border-b border-neutral-300 dark:border-neutral-800 bg-real-paper/95 dark:bg-[#111114]/95 px-4 sm:px-0 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-mono text-[11px] uppercase text-neutral-500">Type</span>
          <Chip on={!type} onClick={() => setType(null)}>All</Chip>
          {types.map((t) => <Chip key={t} on={type === t} onClick={() => setType(t)} color={typeColor(t, dark)}>{t}</Chip>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-mono text-[11px] uppercase text-neutral-500">Price</span>
          <Chip on={!band} onClick={() => setBand(null)}>All</Chip>
          {f.by_price_band.map((b) => <Chip key={b.band} on={band === b.band} onClick={() => setBand(b.band)}>{b.band}</Chip>)}
        </div>
      </div>

      {/* KPI tiles */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" aria-live="polite">
        {tiles.map((t, i) => (
          <div key={i} className="rounded-xl border-2 border-dashed border-[#C9A27A] dark:border-[#524436] bg-real-paper dark:bg-[#201B16] p-4" title={t.title}>
            <p className="font-heading text-3xl font-bold text-neutral-900 dark:text-white leading-none">
              {t.value !== undefined ? <Counter key={`${type}-${band}-${i}`} value={t.value} decimals={t.decimals} suffix={t.suffix} /> : t.text}
            </p>
            <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400">{t.label}</p>
          </div>
        ))}
      </div>
      <p className="font-mono text-[10px] text-neutral-500">
        {type && band
          ? `Tiles show ${type}: the data isn't split by type and price together.`
          : "Price filters the tiles and example pairs. The charts below are split by product type."}
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={panel}>
          <h3 className={h3}>Score vs. star rating</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 8 }}>
                <CartesianGrid stroke={gridStroke(dark)} />
                <XAxis type="number" dataKey="photo_gap_score" name="Looks worse score" domain={[0, 100]} {...ax}
                  label={{ value: "Looks worse score →", position: "insideBottomRight", offset: -4, fill: ax.tick.fill, fontSize: 11 }} />
                <YAxis type="number" dataKey="avg_rating" name="Avg rating" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} {...ax} width={30} />
                <ZAxis range={[28, 28]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} content={(p: TipProps) => {
                  const row = p.payload?.[0]?.payload as { photo_gap_score: number; avg_rating: number; category: string } | undefined;
                  if (!p.active || !row) return null;
                  return (
                    <ChartTip active payload={[
                      { name: "Looks worse score", value: `${Math.round(row.photo_gap_score)}/100`, color: typeColor(row.category, dark) },
                      { name: "Avg rating", value: `${row.avg_rating} ★`, color: typeColor(row.category, dark) },
                    ]} label={row.category} />
                  );
                }} />
                {scatterByType.map(({ t, rows }) => (
                  <Scatter key={t} name={t} data={rows} fill={typeColor(t, dark)} fillOpacity={active(t) ? 0.75 : 0.07}
                    isAnimationActive={false} />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">One dot per product. Hover a dot for its score and rating.</p>
        </div>

        <div className={panel}>
          <h3 className={h3}>Complaints over time</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12 }}>
                <CartesianGrid vertical={false} stroke={gridStroke(dark)} />
                <XAxis dataKey="year" {...ax} />
                <YAxis unit="%" {...ax} width={40} />
                <Tooltip content={(p: TipProps) => (
                  <ChartTip {...p} payload={p.payload?.filter((r) => active(String(r.name)))} fmt={(v, name) => {
                    const n = trendData.find((r) => r.year === p.label)?.[`${name}__n`];
                    return `${v}%${n ? ` (${n} reviews)` : ""}`;
                  }} />
                )} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {types.map((c) => (
                  <Line key={c} type="monotone" dataKey={c} stroke={typeColor(c, dark)} connectNulls
                    strokeWidth={type === c ? 3 : 2} strokeOpacity={active(c) ? 1 : 0.12}
                    dot={active(c) ? { r: 3.5 } : false} activeDot={active(c) ? { r: 6 } : false} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">Share of reviews the <Term k="rnn" /> reads as unhappy, by year.</p>
        </div>
      </div>

      <div className={panel}>
        <h3 className={h3}>Photo map</h3>
        <EmbeddingMap data={e} highlight={type} dark={dark} />
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          {e.points.length.toLocaleString()} photos placed by their <Term k="embedding" /> ({e.method}).
        </p>
      </div>

      <div className="space-y-2">
        <h3 className={h3}>Example pairs <span className="font-mono text-xs text-neutral-500">({examples.length})</span></h3>
        {examples.length ? (
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {(showAll ? examples : examples.slice(0, 8)).map((p) => <PairThumb key={p.pair_id} p={p} dark={dark} />)}
          </div>
        ) : null}
        {examples.length > 8 && (
          <button type="button" onClick={() => setShowAll((v) => !v)}
            className="font-mono text-xs uppercase underline underline-offset-4 hover:text-stamp-red">
            {showAll ? "Show fewer" : `Show all ${examples.length}`}
          </button>
        )}
        {examples.length ? null : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">No example pairs in this slice. Try another filter.</p>
        )}
      </div>
    </section>
  );
}
