"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Database, Play, Wrench } from "lucide-react";
import { getFindings, getModelResults, getPipelineStats, getProductsSample } from "@/lib/data";
import type { FindingsData, ModelResultsData, PipelineStats, ProductPair } from "@/lib/types";
import { HowGood } from "@/components/story/HowGood";
import { prefersReducedMotion } from "@/lib/story";

interface BehindData {
  categories: { type: string; leaves: string[] }[];
  excluded: string;
  pairs_per_type: number;
  gold: { labeled: number; usable: number };
  three_label_counts: { match: number; looks_worse: number; different_product: number; total: number };
  variant_check: { checked: number; variants: number };
  tables: { name: string; what: string }[];
  sql_example: string;
  fixes: { problem: string; fix: string; lesson: string }[];
}

/** Counts up from 0 to `value` whenever `value` changes. */
function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{n.toLocaleString()}</span>;
}

const card = "rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814]";

export default function BehindTheDataPage() {
  const [s, setS] = useState<PipelineStats | null>(null);
  const [b, setB] = useState<BehindData | null>(null);
  const [f, setF] = useState<FindingsData | null>(null);
  const [pairs, setPairs] = useState<ProductPair[]>([]);
  const [m, setM] = useState<ModelResultsData | null>(null);
  const [stage, setStage] = useState(0);
  const [typePick, setTypePick] = useState(0);
  const [pairPick, setPairPick] = useState(0);
  const [afterCleanup, setAfterCleanup] = useState(false);
  const [table, setTable] = useState<string | null>(null);
  const [ran, setRan] = useState(false);
  const [flipped, setFlipped] = useState<number[]>([]);

  useEffect(() => {
    Promise.all([
      getPipelineStats(),
      fetch("/data/behind_the_data.json").then((r) => r.json() as Promise<BehindData>),
      getFindings(),
      getProductsSample(),
      getModelResults(),
    ])
      .then(([a, c, d, e, g]) => {
        setM(g);
        setS(a);
        setB(c);
        setF(d);
        setPairs(e.products);
      })
      .catch((err) => console.error("Could not load data", err));
  }, []);

  if (!s || !b || !f) return <p className="p-10 text-center font-mono text-sm text-neutral-500">Loading…</p>;

  const t = b.three_label_counts;
  const split = s.labeling.split;
  const splitTotal = split.train + split.val + split.test;
  const pair = pairs[pairPick % Math.max(pairs.length, 1)];

  const STAGES = [
    { name: "Collect", n: s.data.reviews_in_database, unit: "photo reviews" },
    { name: "Filter", n: s.data.products_kept, unit: "products" },
    { name: "Pair", n: s.labeling.ai_labeled_pairs, unit: "photo pairs" },
    { name: "Label", n: b.gold.labeled, unit: "hand labels" },
    { name: "Clean", n: s.labeling.final_pairs, unit: "final pairs" },
    { name: "Split", n: split.test, unit: "test pairs" },
    { name: "Query", n: b.tables.length, unit: "SQL tables" },
  ];
  const go = (i: number) => {
    setStage(Math.max(0, Math.min(STAGES.length - 1, i)));
    setRan(false);
  };

  return (
    <div className="bg-paper-grain">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <header className="space-y-2">
          <h1 className="font-heading text-4xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Behind the data</h1>
          <p className="text-lg text-neutral-700 dark:text-neutral-300">
            Most of the work was getting clean, labeled data, for free. Step through it.
          </p>
        </header>

        {/* Stage track */}
        <div
          role="tablist"
          aria-label="Pipeline stages"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(stage + 1);
            if (e.key === "ArrowLeft") go(stage - 1);
          }}
          className="relative grid grid-cols-7 gap-1 focus:outline-none"
        >
          <div aria-hidden="true" className="absolute left-[7%] right-[7%] top-5 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div aria-hidden="true" className="absolute left-[7%] top-5 h-1 rounded-full bg-stamp-red transition-all duration-500"
            style={{ width: `${(stage / (STAGES.length - 1)) * 86}%` }} />
          {STAGES.map((st, i) => (
            <button key={st.name} type="button" role="tab" aria-selected={stage === i} onClick={() => go(i)}
              className="relative flex flex-col items-center gap-1 text-center">
              <span className={`flex h-11 w-11 items-center justify-center rounded-full border-4 font-mono text-sm font-bold transition-all ${
                i < stage ? "border-stamp-red bg-stamp-red text-white" : i === stage ? "border-stamp-red bg-white dark:bg-[#1C1814] text-stamp-red scale-110" : "border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1C1814] text-neutral-500"
              }`}>
                {i + 1}
              </span>
              <span className={`font-mono text-[10px] sm:text-xs font-bold uppercase ${i === stage ? "text-stamp-red" : "text-neutral-600 dark:text-neutral-400"}`}>{st.name}</span>
              <span className="hidden sm:block font-mono text-[10px] text-neutral-500">{st.n >= 10000 ? `${(st.n / 1000).toFixed(1)}k` : st.n.toLocaleString()}</span>
            </button>
          ))}
        </div>

        {/* Stage panel */}
        <section className={`${card} p-5 sm:p-8 space-y-6`} aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-stamp-red">Step {stage + 1} · {STAGES[stage].name}</p>
              <p className="font-heading text-5xl sm:text-6xl font-bold text-neutral-900 dark:text-white leading-none">
                <CountUp value={STAGES[stage].n} />
              </p>
              <p className="text-lg text-neutral-700 dark:text-neutral-300">{STAGES[stage].unit}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => go(stage - 1)} disabled={stage === 0} aria-label="Previous step"
                className="rounded-full border-2 border-neutral-300 dark:border-neutral-700 p-2.5 disabled:opacity-30 hover:border-stamp-red">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" onClick={() => go(stage + 1)} disabled={stage === STAGES.length - 1}
                className="inline-flex items-center gap-1 rounded-full bg-stamp-red px-5 py-2.5 font-mono text-xs font-bold uppercase text-white disabled:opacity-30">
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {stage === 0 && (
            <div className="space-y-4">
              <p className="text-neutral-800 dark:text-neutral-200">
                Amazon Reviews 2023 (Electronics + Cell Phones). I kept only reviews where the customer posted a photo, plus each product&apos;s listing photos.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {([
                  ["Listing photos", s.data.seller_images, s.data.link_survival_pct.seller],
                  ["Customer photos", s.data.customer_images, s.data.link_survival_pct.customer],
                ] as const).map(([name, n, pct]) => (
                  <div key={name} className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 space-y-2">
                    <p className="font-heading text-3xl font-bold text-neutral-900 dark:text-white"><CountUp value={n} /></p>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">{name}</p>
                    <div className="h-2 rounded-full bg-neutral-300 dark:bg-neutral-700">
                      <div className="h-2 rounded-full bg-stamp-teal transition-all duration-1000" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="font-mono text-[11px] text-neutral-500">{pct}% of links still work</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stage === 1 && (
            <div className="space-y-4">
              <p className="text-neutral-800 dark:text-neutral-200">4 product types, picked by exact store category. Tap one.</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {b.categories.map((c, i) => {
                  const fc = f.by_category.find((x) => x.category === c.type);
                  return (
                    <button key={c.type} type="button" onClick={() => setTypePick(i)}
                      className={`rounded-xl border-2 p-4 text-left transition-all ${typePick === i ? "border-stamp-red bg-stamp-red/10 scale-[1.02]" : "border-neutral-300 dark:border-neutral-700 hover:border-stamp-red"}`}>
                      <p className="font-semibold text-neutral-900 dark:text-white">{c.type}</p>
                      {fc && <p className="font-mono text-[11px] text-neutral-500">{fc.pairs} labeled pairs</p>}
                    </button>
                  );
                })}
              </div>
              <p className="rounded-xl border-l-4 border-stamp-red bg-neutral-100 dark:bg-neutral-900 p-3 text-sm">
                <strong>{b.categories[typePick].type}</strong> = store categories: {b.categories[typePick].leaves.join(", ")}.
              </p>
              <p className="font-mono text-[11px] text-neutral-500">Left out on purpose: {b.excluded}</p>
            </div>
          )}

          {stage === 2 && pair && (
            <div className="space-y-4">
              <p className="text-neutral-800 dark:text-neutral-200">
                Each pair = one listing photo + one customer photo of the same product (up to {b.pairs_per_type} per type).
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-lg">
                {[pair.seller_images[0], pair.customer_images[0]].map((src, i) => (
                  <figure key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={i === 0 ? "Listing photo" : "Customer photo"} className="aspect-square w-full rounded-xl object-cover bg-white border border-neutral-300 dark:border-neutral-700" />
                    <figcaption className="mt-1 font-mono text-[10px] uppercase text-neutral-500">{i === 0 ? "Listing" : "Customer"}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="text-sm italic text-neutral-700 dark:text-neutral-300">
                {pair.review_rating ? `${"★".repeat(Math.round(pair.review_rating))} ` : ""}&ldquo;{pair.example_complaint.replace(/\.\.\.$/, "…")}&rdquo;
              </p>
              <button type="button" onClick={() => setPairPick((n) => n + 1)}
                className="font-mono text-xs uppercase underline underline-offset-4 hover:text-stamp-red">Show another pair →</button>
            </div>
          )}

          {stage === 3 && (
            <div className="grid gap-4 sm:grid-cols-3 items-center">
              <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase text-neutral-500">1 · Me, by hand</p>
                <p className="font-heading text-3xl font-bold"><CountUp value={b.gold.labeled} /></p>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">pairs ({b.gold.usable} usable): the &quot;gold set&quot;.</p>
              </div>
              <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 text-center space-y-1">
                <p className="font-mono text-[10px] uppercase text-neutral-500">2 · Did the AI agree with me?</p>
                <div className="relative mx-auto h-28 w-28">
                  <svg viewBox="0 0 36 36" className="h-28 w-28 -rotate-90" aria-hidden="true">
                    <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.5" className="stroke-neutral-300 dark:stroke-neutral-700" />
                    <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.5" stroke="rgb(42,157,143)" strokeLinecap="round"
                      strokeDasharray={`${s.labeling.ai_agreement_with_gold_pct} 100`} className="transition-all duration-1000" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center font-heading text-2xl font-bold">{s.labeling.ai_agreement_with_gold_pct}%</span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">{s.labeling.ai_model} · kappa {s.labeling.cohens_kappa} (strong)</p>
              </div>
              <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase text-neutral-500">3 · Scale up</p>
                <p className="font-heading text-3xl font-bold"><CountUp value={s.labeling.ai_labeled_pairs} /></p>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">pairs labeled by AI for training. Testing uses only my labels. Cost: $0.</p>
              </div>
            </div>
          )}

          {stage === 4 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-neutral-800 dark:text-neutral-200">Flip the switch to see the cleanup.</p>
                <div className="inline-flex rounded-full border-2 border-neutral-300 dark:border-neutral-700 p-0.5 font-mono text-xs uppercase">
                  {[false, true].map((v) => (
                    <button key={String(v)} type="button" onClick={() => setAfterCleanup(v)}
                      className={`rounded-full px-4 py-1.5 ${afterCleanup === v ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : ""}`}>
                      {v ? "After" : "Before"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex h-14 w-full overflow-hidden rounded-xl font-mono text-xs font-bold text-white">
                {([
                  ["Match", t.match, "bg-stamp-teal"],
                  ["Looks worse", t.looks_worse, "bg-stamp-red"],
                  ["Different product", afterCleanup ? 0 : t.different_product, "bg-neutral-500"],
                ] as const).map(([name, n, color]) => (
                  <div key={name} className={`${color} flex flex-col items-center justify-center overflow-hidden whitespace-nowrap transition-all duration-700`}
                    style={{ width: `${(n / (afterCleanup ? t.match + t.looks_worse : t.total)) * 100}%` }}>
                    {n > 0 && (<><span className="text-sm">{n.toLocaleString()}</span><span className="text-[10px] font-normal">{name}</span></>)}
                  </div>
                ))}
              </div>
              <p className="text-sm text-neutral-700 dark:text-neutral-300">
                {afterCleanup
                  ? `Two clear labels left: ${(t.match + t.looks_worse).toLocaleString()} pairs.`
                  : `I checked ${b.variant_check.checked} "different product" pairs by hand: ${b.variant_check.variants} were just another color of the same listing. So that label had to go.`}
              </p>
            </div>
          )}

          {stage === 5 && (
            <div className="space-y-3">
              <p className="text-neutral-800 dark:text-neutral-200">Split by product: no product appears in both training and testing. Hover a block.</p>
              <div className="flex h-16 w-full overflow-hidden rounded-xl font-mono text-xs font-bold text-white">
                {([
                  ["Train", split.train, "bg-neutral-700", "AI labels: the models learn from these"],
                  ["Val", split.val, "bg-neutral-500", "AI labels: used to decide when to stop training"],
                  ["Test", split.test, "bg-stamp-red", "My hand labels: every score on this site comes from these"],
                ] as const).map(([name, n, color, tip]) => (
                  <div key={name} title={tip} className={`${color} group flex flex-col items-center justify-center whitespace-nowrap px-1 hover:brightness-110`}
                    style={{ width: `${(n / splitTotal) * 100}%` }}>
                    <span className="text-sm">{n.toLocaleString()}</span>
                    <span className="text-[10px] font-normal">{name}</span>
                  </div>
                ))}
              </div>
              <p className="text-sm text-neutral-700 dark:text-neutral-300">
                Why? If the same product were in both, the model could just recognize it and look smarter than it is.
              </p>
            </div>
          )}

          {stage === 6 && (
            <div className="space-y-4">
              <p className="text-neutral-800 dark:text-neutral-200">Everything lives in one SQLite database. Tap a table, then run a real query.</p>
              <div className="flex flex-wrap gap-2">
                {b.tables.map((tb) => (
                  <button key={tb.name} type="button" onClick={() => setTable(tb.name === table ? null : tb.name)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 font-mono text-xs ${table === tb.name ? "border-stamp-red bg-stamp-red text-white" : "border-neutral-300 dark:border-neutral-700 hover:border-stamp-red"}`}>
                    <Database className="h-3.5 w-3.5" /> {tb.name}
                  </button>
                ))}
              </div>
              {table && (
                <p className="rounded-xl border-l-4 border-stamp-red bg-neutral-100 dark:bg-neutral-900 p-3 text-sm">
                  <strong className="font-mono">{table}</strong>: {b.tables.find((x) => x.name === table)?.what}
                </p>
              )}
              <div className="rounded-xl bg-reel-charcoal overflow-hidden">
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-reel-text">{b.sql_example}</pre>
                <div className="border-t border-neutral-700 p-3 flex items-center gap-3">
                  <button type="button" onClick={() => setRan(true)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-stamp-teal px-3 py-1.5 font-mono text-xs font-bold uppercase text-white">
                    <Play className="h-3.5 w-3.5" /> Run
                  </button>
                  {!ran && <span className="font-mono text-[11px] text-reel-muted">Click Run to see the result</span>}
                </div>
                {ran && (
                  <table className="w-full font-mono text-xs text-reel-text">
                    <thead className="bg-neutral-800 text-reel-muted">
                      <tr><th className="p-2 text-left">product_type</th><th className="p-2 text-right">pairs</th><th className="p-2 text-right">avg_looks_worse_score</th></tr>
                    </thead>
                    <tbody>
                      {[...f.by_category].sort((x, y) => y.photo_gap_score - x.photo_gap_score).map((r) => (
                        <tr key={r.category} className="border-t border-neutral-800">
                          <td className="p-2">{r.category}</td>
                          <td className="p-2 text-right">{r.pairs}</td>
                          <td className="p-2 text-right text-stamp-red font-bold">{r.photo_gap_score.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </section>

        {/* How good is it */}
        {m && <HowGood m={m} s={s} />}

        {/* What went wrong */}
        <section className="space-y-4">
          <div>
            <h2 className="font-heading text-2xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">What went wrong (and how I fixed it)</h2>
            <p className="text-neutral-600 dark:text-neutral-400">Tap a card to see the fix.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {b.fixes.map((fx, i) => {
              const open = flipped.includes(i);
              return (
                <button key={i} type="button" aria-expanded={open}
                  onClick={() => setFlipped((arr) => (open ? arr.filter((x) => x !== i) : [...arr, i]))}
                  className={`min-h-[10rem] rounded-2xl border-2 p-4 text-left transition-colors ${open ? "border-stamp-teal bg-stamp-teal/10" : "border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] hover:border-stamp-red"}`}>
                  {!open ? (
                    <>
                      <p className="font-mono text-[10px] uppercase text-stamp-red">Problem {i + 1}</p>
                      <p className="mt-1 text-sm text-neutral-900 dark:text-white">{fx.problem}</p>
                      <p className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase text-neutral-500"><Wrench className="h-3 w-3" /> tap for the fix</p>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-[10px] uppercase text-stamp-teal">Fix</p>
                      <p className="mt-1 text-sm text-neutral-900 dark:text-white">{fx.fix}</p>
                      <p className="mt-3 text-xs italic text-neutral-600 dark:text-neutral-400">Lesson: {fx.lesson}</p>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <p className="font-mono text-[10px] text-neutral-500">Data: Amazon Reviews 2023 (McAuley Lab, UCSD). Built with free tools only.</p>
      </div>
    </div>
  );
}
