"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ReviewReader } from "@/components/story/ReviewReader";
import { ClassCard } from "@/components/story/ClassCard";
import { Bars } from "@/components/story/Charts";
import { Term } from "@/components/Term";
import { PlaceholderBadge } from "@/components/theme/PlaceholderBadge";
import { RNN_CONCEPTS } from "@/lib/classConcepts";
import { getFindings, getModelResults, getPipelineStats } from "@/lib/data";
import type { FindingsData, ModelResultsData, PipelineStats } from "@/lib/types";

type Metric = "f1" | "accuracy" | "recall" | "precision";
const METRICS: { k: Metric; label: string; tip: string }[] = [
  { k: "f1", label: "F1", tip: "One score that balances catching unhappy reviews with not crying wolf." },
  { k: "accuracy", label: "Accuracy", tip: "Share of test reviews sorted correctly." },
  { k: "recall", label: "Recall", tip: "How many reviews of each kind it finds (averaged over happy and unhappy)." },
  { k: "precision", label: "Precision", tip: "When it picks a label, how often it's right (averaged over happy and unhappy)." },
];

const card = "rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] p-5 sm:p-8 space-y-5";
const h2 = "font-heading text-2xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white";

export default function ReviewsPage() {
  const [m, setM] = useState<ModelResultsData | null>(null);
  const [f, setF] = useState<FindingsData | null>(null);
  const [s, setS] = useState<PipelineStats | null>(null);
  const [metric, setMetric] = useState<Metric>("f1");
  const [cat, setCat] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getModelResults(), getFindings(), getPipelineStats()])
      .then(([a, b, c]) => {
        setM(a);
        setF(b);
        setS(c);
      })
      .catch((e) => console.error("Could not load data", e));
  }, []);

  const textModels = useMemo(() => (m ? m.models.filter((x) => x.task === "text") : []), [m]);
  const trendCats = useMemo(() => (f ? Array.from(new Set(f.complaint_trend.map((t) => t.category))) : []), [f]);
  const activeCat = cat ?? trendCats[0] ?? null;
  const trend = useMemo(
    () => (f && activeCat ? f.complaint_trend.filter((t) => t.category === activeCat).sort((a, b) => a.year - b.year) : []),
    [f, activeCat],
  );
  const placeholder = Boolean(m?.placeholder || f?.placeholder || s?.placeholder);

  return (
    <div className="bg-paper-grain">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <header className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-stamp-red">The words</p>
          <h1 className="font-heading text-4xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Read the reviews</h1>
          <p className="text-lg text-neutral-700 dark:text-neutral-300">
            An <Term k="rnn" /> reads a review word by word and decides: happy or unhappy customer?
          </p>
          <PlaceholderBadge placeholder={placeholder} />
        </header>

        {/* 1. Live reader */}
        <section className="space-y-3">
          <ReviewReader />
          <p className="font-mono text-[10px] text-neutral-500">Runs in your browser. Nothing you type leaves this page.</p>
        </section>

        {/* 2. How well it reads */}
        {textModels.length > 0 && (
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={h2}>How well does it read?</h2>
              <div role="tablist" aria-label="Score to show" className="inline-flex rounded-full border-2 border-neutral-300 dark:border-neutral-700 p-0.5 font-mono text-xs uppercase">
                {METRICS.map((x) => (
                  <button key={x.k} type="button" role="tab" aria-selected={metric === x.k} title={x.tip} onClick={() => setMetric(x.k)}
                    className={`rounded-full px-3 py-1.5 ${metric === x.k ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : ""}`}>
                    {x.label}
                  </button>
                ))}
              </div>
            </div>
            <Bars max={1} items={[...textModels].sort((a, b) => a[metric] - b[metric]).map((x) => ({
              label: x.name,
              value: x[metric],
              display: `${Math.round(x[metric] * 100)}%`,
              color: x.family === "rnn" ? "rgb(214,69,61)" : "rgb(120,111,99)",
              note: x.family === "rnn" ? "RNN" : "simple baseline",
            }))} />
            <p className="text-sm text-neutral-700 dark:text-neutral-300">
              {METRICS.find((x) => x.k === metric)?.tip} Red = the RNNs (GRU and LSTM); grey = simpler methods.
            </p>
            {m && <p className="font-mono text-[10px] text-neutral-500">Tested on {m.test_sets.text}. Task: {m.task_text}.</p>}
          </section>
        )}

        {/* 3. Complaints over time */}
        {trend.length > 0 && (
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={h2}>Unhappy reviews over time</h2>
              <div className="flex flex-wrap gap-2">
                {trendCats.map((c) => (
                  <button key={c} type="button" aria-pressed={activeCat === c} onClick={() => setCat(c)}
                    className={`rounded-full border-2 px-3 py-1 font-mono text-xs ${activeCat === c ? "border-stamp-red bg-stamp-red text-white" : "border-neutral-300 dark:border-neutral-700 hover:border-stamp-red"}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <Bars max={Math.max(50, ...trend.map((t) => t.complaint_rate_pct))} items={trend.map((t) => ({
              label: String(t.year),
              value: t.complaint_rate_pct,
              display: `${t.complaint_rate_pct}%`,
              note: `${t.reviews.toLocaleString()} reviews`,
            }))} />
            <p className="text-sm text-neutral-700 dark:text-neutral-300">
              Share of reviews the RNN reads as unhappy, by year. Years with few reviews swing more.
            </p>
          </section>
        )}

        {/* 4. Under the hood */}
        <details className="group rounded-2xl border-2 border-dashed border-[#C9A27A] bg-[#C9A27A]/10">
          <summary className="cursor-pointer list-none p-4 font-mono text-xs font-bold uppercase tracking-widest text-[#8A6A45] dark:text-[#C9A27A]">
            Under the hood: how the RNN works <span className="group-open:hidden">(show)</span>
          </summary>
          <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3">
            {RNN_CONCEPTS.map((c) => (
              <ClassCard key={c.concept} c={c} compact />
            ))}
          </div>
          {s && (
            <p className="px-4 pb-4 font-mono text-[10px] text-neutral-500">
              {s.rnn.type} · reads up to {s.rnn.max_tokens} words · trained on {s.rnn.reviews_used.toLocaleString()} reviews
            </p>
          )}
        </details>

        <div className="flex flex-wrap gap-3">
          <Link href="/demo" className="inline-flex items-center gap-2 rounded-full bg-stamp-red px-6 py-3 font-mono text-sm font-bold uppercase text-white hover:bg-stamp-red-dark">
            Now the photos (CNN) <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/data" className="inline-flex items-center gap-2 rounded-full border-2 border-neutral-900 dark:border-white px-6 py-3 font-mono text-sm font-bold uppercase text-neutral-900 dark:text-white">
            Photos + words together
          </Link>
        </div>
      </div>
    </div>
  );
}
