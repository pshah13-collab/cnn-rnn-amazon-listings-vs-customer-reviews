"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { FindingsData, ProductPair } from "@/lib/types";
import { TYPE_ORDER, inBand, lower, typeColor } from "@/lib/explore";
import { PairThumb } from "./PairThumb";

type Q = "type" | "price" | "words" | "agree" | "time";
const QUESTIONS: { k: Q; q: string }[] = [
  { k: "type", q: "Which product oversells most?" },
  { k: "price", q: "Do cheaper items look worse?" },
  { k: "words", q: "Do buyers complain in words too?" },
  { k: "agree", q: "Do photos and words agree?" },
  { k: "time", q: "Has it changed over time?" },
];

/* ---------- shared chart bits ---------- */

interface TipRow { name?: unknown; value?: unknown; color?: string; payload?: unknown }
interface TipProps { active?: boolean; payload?: ReadonlyArray<TipRow>; label?: unknown }

export function ChartTip({ active, payload, label, fmt, title }: TipProps & {
  fmt?: (v: number, name: string) => string; title?: (label: unknown, row: unknown) => ReactNode;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/95 px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-neutral-900 dark:text-white">{title ? title(label, payload[0].payload) : String(label ?? "")}</p>
      {payload.map((r, i) => (
        <p key={i} className="flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.color }} aria-hidden="true" />
          {String(r.name ?? "")}: <strong className="font-mono">{fmt ? fmt(Number(r.value), String(r.name)) : String(r.value)}</strong>
        </p>
      ))}
    </div>
  );
}

export function axisProps(dark: boolean) {
  const c = dark ? "#A89D8F" : "#786F63";
  return { tick: { fill: c, fontSize: 11 }, axisLine: { stroke: c }, tickLine: { stroke: c } };
}
export const gridStroke = (dark: boolean) => (dark ? "#3D352D" : "#E4DACA");

const shortSignal = (s: string) => s.replace(/\s*\(.*\)\s*/, "");
const r0 = (n: number) => Math.round(n);

/* ---------- component ---------- */

export function AskTheData({ f, pairs, dark }: { f: FindingsData; pairs: ProductPair[]; dark: boolean }) {
  const [q, setQ] = useState<Q>("type");
  const reduce = useReducedMotion() ?? false;
  const ax = axisProps(dark);
  const ink = dark ? "#EBE5DB" : "#2B2620";
  const muted = dark ? "#6E655A" : "#A89D8F";
  const accent = dark ? "#E0564E" : "#D6453D";

  const view = useMemo(() => {
    const byType = [...f.by_category].sort((a, b) => b.photo_gap_score - a.photo_gap_score);
    const of = (cat: string) => pairs.filter((p) => p.category === cat);

    if (q === "type") {
      const top = byType[0];
      const low = byType[byType.length - 1];
      return {
        answer: `${top.category}: ${r0(top.photo_gap_score)}/100. ${low.category}: ${r0(low.photo_gap_score)}/100.`,
        examples: [
          ...of(top.category).sort((a, b) => b.photo_gap_score - a.photo_gap_score).slice(0, 2),
          ...of(low.category).sort((a, b) => a.photo_gap_score - b.photo_gap_score).slice(0, 1),
        ],
        exampleNote: `Highest-scoring ${lower(top.category)} vs. the lowest-scoring ${lower(low.category).replace(/s$/, "")}.`,
      };
    }
    if (q === "price") {
      const bands = f.by_price_band;
      const first = bands[0];
      const last = bands[bands.length - 1];
      const yes = first.photo_gap_score > last.photo_gap_score;
      return {
        answer: `${yes ? "Yes" : "No"}. ${first.band}: ${r0(first.photo_gap_score)}/100 → ${last.band}: ${r0(last.photo_gap_score)}/100.`,
        examples: [
          ...pairs.filter((p) => inBand(p.price, first.band)).sort((a, b) => b.photo_gap_score - a.photo_gap_score).slice(0, 2),
          ...pairs.filter((p) => inBand(p.price, last.band)).sort((a, b) => a.photo_gap_score - b.photo_gap_score).slice(0, 1),
        ],
        exampleNote: `Two ${first.band.toLowerCase()} pairs and one ${last.band} pair.`,
      };
    }
    if (q === "words") {
      const gap = [...f.by_category].sort((a, b) => (b.looks_worse_pct - b.complaint_rate_pct) - (a.looks_worse_pct - a.complaint_rate_pct))[0];
      const silent = gap.looks_worse_pct > gap.complaint_rate_pct;
      return {
        answer: silent
          ? `Not always. ${gap.category}: ${r0(gap.looks_worse_pct)}% of photo pairs look worse, but only ${r0(gap.complaint_rate_pct)}% of reviews complain.`
          : `Mostly yes: written complaints keep up with photo problems for every type.`,
        examples: of(gap.category).filter((p) => p.human_label === "looks_worse")
          .sort((a, b) => a.review_complaint_pct - b.review_complaint_pct).slice(0, 3),
        exampleNote: `${gap.category} that look worse, and how many of their reviews complain.`,
        extra: (p: ProductPair) => <p className="font-mono text-[10px] text-neutral-500">{r0(p.review_complaint_pct)}% of its reviews complain</p>,
      };
    }
    if (q === "agree") {
      const rows = f.text_vs_photo_auc;
      const best = rows.reduce((a, b) => (b.auc > a.auc ? b : a), rows[0]);
      const others = rows.filter((x) => x !== best);
      const combined = /both|combined/i.test(best.signal);
      return {
        answer: `${combined ? "Together they do best" : `${shortSignal(best.signal)} does best`}: ${best.auc.toFixed(2)}, vs. ${others
          .map((o) => `${o.auc.toFixed(2)} (${shortSignal(o.signal).toLowerCase()})`).join(" and ")}.`,
        examples: pairs.filter((p) => p.human_label === "looks_worse")
          .sort((a, b) => b.photo_gap_score + b.review_complaint_pct - (a.photo_gap_score + a.review_complaint_pct)).slice(0, 3),
        exampleNote: "Pairs a person marked “looks worse”: photo score and written complaints side by side.",
        extra: (p: ProductPair) => <p className="font-mono text-[10px] text-neutral-500">{r0(p.review_complaint_pct)}% of its reviews complain</p>,
      };
    }
    // time
    const years = Array.from(new Set(f.complaint_trend.map((t) => t.year))).sort();
    const wins: Record<string, number> = {};
    years.forEach((y) => {
      const rows = f.complaint_trend.filter((t) => t.year === y);
      const top = rows.reduce((a, b) => (b.complaint_rate_pct > a.complaint_rate_pct ? b : a), rows[0]);
      wins[top.category] = (wins[top.category] ?? 0) + 1;
    });
    const [leader, n] = Object.entries(wins).sort((a, b) => b[1] - a[1])[0];
    return {
      answer: `${leader} get the most complaints in ${n} of ${years.length} years.`,
      examples: of(leader).filter((p) => p.example_complaint).sort((a, b) => b.review_complaint_pct - a.review_complaint_pct).slice(0, 3),
      exampleNote: `What ${lower(leader)} buyers wrote.`,
      extra: (p: ProductPair) => <p className="line-clamp-3 text-[11px] italic text-neutral-600 dark:text-neutral-400">&ldquo;{p.example_complaint.replace(/\.\.\.$/, "…")}&rdquo;</p>,
    };
  }, [q, f, pairs]);

  const trendData = useMemo(() => {
    const years = Array.from(new Set(f.complaint_trend.map((t) => t.year))).sort();
    return years.map((year) => {
      const row: Record<string, number | null> = { year };
      TYPE_ORDER.forEach((c) => {
        const hit = f.complaint_trend.find((t) => t.year === year && t.category === c);
        row[c] = hit ? hit.complaint_rate_pct : null;
        row[`${c}__n`] = hit ? hit.reviews : null;
      });
      return row;
    });
  }, [f]);
  const trendTypes = TYPE_ORDER.filter((c) => f.complaint_trend.some((t) => t.category === c));


  const chart = (() => {
    if (q === "type") {
      const data = [...f.by_category].sort((a, b) => b.photo_gap_score - a.photo_gap_score);
      return (
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40 }}>
          <CartesianGrid horizontal={false} stroke={gridStroke(dark)} />
          <XAxis type="number" domain={[0, 100]} {...ax} />
          <YAxis type="category" dataKey="category" width={120} {...ax} />
          <Tooltip cursor={{ fill: dark ? "#ffffff10" : "#00000008" }}
            content={(p: TipProps) => <ChartTip {...p} fmt={(v) => `${r0(v)}/100`} />} />
          <Bar dataKey="photo_gap_score" name="Looks worse score" radius={[0, 4, 4, 0]} isAnimationActive={false} barSize={26}>
            {data.map((d) => <Cell key={d.category} fill={typeColor(d.category, dark)} />)}
            <LabelList dataKey="photo_gap_score" position="right" formatter={(v: unknown) => r0(Number(v))} fill={ink} fontSize={12} />
          </Bar>
        </BarChart>
      );
    }
    if (q === "price") {
      return (
        <BarChart data={f.by_price_band} margin={{ top: 20 }}>
          <CartesianGrid vertical={false} stroke={gridStroke(dark)} />
          <XAxis dataKey="band" {...ax} />
          <YAxis domain={[0, 100]} {...ax} />
          <Tooltip cursor={{ fill: dark ? "#ffffff10" : "#00000008" }}
            content={(p: TipProps) => <ChartTip {...p} fmt={(v) => `${r0(v)}/100`}
              title={(l, row) => `${String(l)} · ${(row as { pairs: number }).pairs} pairs`} />} />
          <Bar dataKey="photo_gap_score" name="Looks worse score" fill={accent} radius={[4, 4, 0, 0]} isAnimationActive={false} barSize={48}>
            <LabelList dataKey="photo_gap_score" position="top" formatter={(v: unknown) => r0(Number(v))} fill={ink} fontSize={12} />
          </Bar>
        </BarChart>
      );
    }
    if (q === "words") {
      const data = TYPE_ORDER.map((c) => f.by_category.find((x) => x.category === c)).filter(Boolean) as FindingsData["by_category"];
      return (
        <BarChart data={data} margin={{ top: 20 }} barGap={2}>
          <defs>
            {data.map((d) => (
              <pattern key={d.category} id={`hatch-${d.category.replace(/\s/g, "")}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="6" height="6" fill={typeColor(d.category, dark)} fillOpacity={0.25} />
                <line x1="0" y1="0" x2="0" y2="6" stroke={typeColor(d.category, dark)} strokeWidth="3" />
              </pattern>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke={gridStroke(dark)} />
          <XAxis dataKey="category" {...ax} interval={0} />
          <YAxis unit="%" {...ax} />
          <Tooltip cursor={{ fill: dark ? "#ffffff10" : "#00000008" }} content={(p: TipProps) => <ChartTip {...p} fmt={(v) => `${v}%`} />} />
          <Legend content={() => (
            <div className="flex flex-wrap justify-center gap-4 pt-2 font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
              <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm" style={{ background: muted }} /> Photos: labeled looks worse</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm border-2" style={{ borderColor: muted, background: `repeating-linear-gradient(45deg, ${muted} 0 2px, transparent 2px 5px)` }} /> Words: reviews that complain</span>
            </div>
          )} />
          <Bar dataKey="looks_worse_pct" name="Photos: looks worse" radius={[4, 4, 0, 0]} isAnimationActive={false} barSize={28}>
            {data.map((d) => <Cell key={d.category} fill={typeColor(d.category, dark)} />)}
            <LabelList dataKey="looks_worse_pct" position="top" formatter={(v: unknown) => `${r0(Number(v))}%`} fill={ink} fontSize={11} />
          </Bar>
          <Bar dataKey="complaint_rate_pct" name="Words: complaints" radius={[4, 4, 0, 0]} isAnimationActive={false} barSize={28}>
            {data.map((d) => <Cell key={d.category} fill={`url(#hatch-${d.category.replace(/\s/g, "")})`} stroke={typeColor(d.category, dark)} strokeWidth={1.5} />)}
            <LabelList dataKey="complaint_rate_pct" position="top" formatter={(v: unknown) => `${r0(Number(v))}%`} fill={ink} fontSize={11} />
          </Bar>
        </BarChart>
      );
    }
    if (q === "agree") {
      const data = f.text_vs_photo_auc.map((a) => ({ ...a, short: shortSignal(a.signal) }));
      const best = Math.max(...data.map((d) => d.auc));
      return (
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40 }}>
          <CartesianGrid horizontal={false} stroke={gridStroke(dark)} />
          <XAxis type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} {...ax} />
          <YAxis type="category" dataKey="short" width={120} {...ax} />
          <ReferenceLine x={0.5} stroke={ink} strokeDasharray="5 4"
            label={{ value: "coin flip", position: "insideTopRight", fill: ink, fontSize: 11 }} />
          <Tooltip cursor={{ fill: dark ? "#ffffff10" : "#00000008" }}
            content={(p: TipProps) => <ChartTip {...p} fmt={(v) => v.toFixed(3)} title={(_, row) => (row as { signal: string }).signal} />} />
          <Bar dataKey="auc" name="AUC" radius={[0, 4, 4, 0]} isAnimationActive={false} barSize={26}>
            {data.map((d) => <Cell key={d.signal} fill={d.auc === best ? accent : muted} />)}
            <LabelList dataKey="auc" position="right" formatter={(v: unknown) => Number(v).toFixed(2)} fill={ink} fontSize={12} />
          </Bar>
        </BarChart>
      );
    }
    return (
      <LineChart data={trendData} margin={{ top: 10, right: 16 }}>
        <CartesianGrid vertical={false} stroke={gridStroke(dark)} />
        <XAxis dataKey="year" {...ax} />
        <YAxis unit="%" {...ax} />
        <Tooltip content={(p: TipProps) => <ChartTip {...p} fmt={(v, name) => {
          const row = trendData.find((r) => r.year === p.label);
          const n = row?.[`${name}__n`];
          return `${v}%${n ? ` (${n} reviews)` : ""}`;
        }} />} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {trendTypes.map((c) => (
          <Line key={c} type="monotone" dataKey={c} stroke={typeColor(c, dark)} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }}
            connectNulls isAnimationActive={false} />
        ))}
      </LineChart>
    );
  })();

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Questions">
        {QUESTIONS.map((x) => (
          <button key={x.k} type="button" role="tab" aria-selected={q === x.k} onClick={() => setQ(x.k)}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
              q === x.k ? "border-stamp-red bg-stamp-red text-white" : "border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:border-stamp-red"
            }`}>
            {x.q}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={q} role="tabpanel" aria-label={QUESTIONS.find((x) => x.k === q)?.q}
          initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] p-5 sm:p-6 space-y-5">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">{chart}</ResponsiveContainer>
          </div>
          <p className="font-heading text-2xl font-bold tracking-wide text-neutral-900 dark:text-white">{view.answer}</p>
          {view.examples.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">Real examples · {view.exampleNote}</p>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                {view.examples.map((p) => (
                  <PairThumb key={p.pair_id} p={p} dark={dark} extra={"extra" in view && view.extra ? view.extra(p) : undefined} />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
