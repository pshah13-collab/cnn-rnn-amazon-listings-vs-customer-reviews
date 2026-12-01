"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MotionConfig, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowDown, ArrowRight, BarChart3, Database, MessageSquareText, ScanSearch } from "lucide-react";
import { ScratchCard } from "@/components/story/ScratchCard";
import { DeliveryIntro, INTRO_STEPS } from "@/components/story/DeliveryIntro";
import { PlaceholderBadge } from "@/components/theme/PlaceholderBadge";
import { getFindings, getPipelineStats, getProductsSample } from "@/lib/data";
import type { FindingsData, PipelineStats, ProductPair } from "@/lib/types";

/** Nearest "1 in N", worded honestly: "Nearly 1 in 4" for 23%, "More than 1 in 3" for 35%. */
function oneInN(pct: number) {
  const n = Math.max(1, Math.round(100 / pct));
  const exact = 100 / n;
  const prefix = Math.abs(pct - exact) < 0.5 ? "About " : pct < exact ? "Nearly " : "More than ";
  return { n, prefix };
}

// The UI says "looks worse score", never "Photo Gap Score".
const plainWords = (t: string) => t.replace(/Photo Gap Score|Gap Score/g, "Looks worse score");

const DOORS = [
  { href: "/demo", title: "Photos (CNN)", text: "Upload two photos and watch the CNN judge them.", Icon: ScanSearch },
  { href: "/reviews", title: "Reviews (RNN)", text: "Type a review and watch the RNN read it word by word.", Icon: MessageSquareText },
  { href: "/data", title: "Behind the data", text: "How the data was built, and how good the CNN really is.", Icon: Database },
  { href: "/explore", title: "Explore", text: "Ask the data questions and filter it yourself.", Icon: BarChart3 },
];

export default function HomePage() {
  const [stats, setStats] = useState<PipelineStats | null>(null);
  const [findings, setFindings] = useState<FindingsData | null>(null);
  const [pairs, setPairs] = useState<ProductPair[]>([]);
  const [placeholder, setPlaceholder] = useState(false);
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const storyRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: storyRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) =>
    setStep(Math.min(INTRO_STEPS - 1, Math.max(0, Math.floor(p * INTRO_STEPS)))));

  useEffect(() => {
    Promise.all([getPipelineStats(), getFindings(), getProductsSample()])
      .then(([s, f, p]) => {
        setStats(s);
        setFindings(f);
        setPlaceholder(s.placeholder || f.placeholder || p.placeholder);
        // featured pair first, then alternate "looks worse" / "match" so "Next one" shows both outcomes
        const featured = p.products.find((x) => x.featured) ?? p.products[0];
        const rest = p.products.filter((x) => x !== featured);
        const worse = rest.filter((x) => x.human_label === "looks_worse");
        const match = rest.filter((x) => x.human_label === "match");
        const mixed: ProductPair[] = [];
        for (let i = 0; i < Math.max(worse.length, match.length); i++) {
          if (match[i]) mixed.push(match[i]);
          if (worse[i]) mixed.push(worse[i]);
        }
        setPairs(featured ? [featured, ...mixed] : mixed);
      })
      .catch((e) => console.error("Could not load data", e));
  }, []);

  // Generic headline: share of ALL labeled pairs judged "looks worse" (pair-weighted over product types)
  const headline = useMemo(() => {
    const cats = findings?.by_category ?? [];
    const pairsTotal = cats.reduce((a, c) => a + c.pairs, 0);
    if (!pairsTotal) return null;
    const pct = cats.reduce((a, c) => a + c.pairs * c.looks_worse_pct, 0) / pairsTotal;
    return { pct, ...oneInN(pct) };
  }, [findings]);

  // Home stays generic: skip headline cards that name a specific product type
  const genericFindings = useMemo(() => {
    if (!findings) return [];
    const names = findings.by_category.map((c) => c.category.toLowerCase());
    return findings.headline_findings
      .filter((h) => !names.some((n) => `${h.title} ${h.detail}`.toLowerCase().includes(n)))
      .slice(0, 3);
  }, [findings]);

  const pair = pairs.length ? pairs[idx % pairs.length] : null;

  return (
    <div className="bg-paper-grain">
      {/* Scroll story: each screen of scrolling moves the cartoon one step */}
      <MotionConfig reducedMotion="user">
        <div ref={storyRef} style={{ height: `${INTRO_STEPS * 70 + 40}vh` }} className="relative">
          <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 px-4 sm:px-6">
            <div className="w-full max-w-4xl">
              <DeliveryIntro step={step} />
            </div>
            <p className={`flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-neutral-500 transition-opacity ${step >= INTRO_STEPS - 1 ? "opacity-0" : ""}`}>
              Keep scrolling <ArrowDown className="h-4 w-4 animate-bounce motion-reduce:animate-none" />
            </p>
          </div>
        </div>
      </MotionConfig>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-12 grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-stamp-red">Reel vs. Real</p>
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold uppercase leading-[1.05] tracking-wide text-neutral-900 dark:text-white text-balance">
            {headline
              ? <>{headline.prefix}<span className="text-stamp-red">1 in {headline.n}</span> products look worse in real life than in their listing photo.</>
              : "Do product photos tell the truth?"}
          </h1>
          {headline && stats && (
            <p className="max-w-xl text-lg text-neutral-700 dark:text-neutral-300">
              I trained a CNN on <strong className="font-mono">{stats.labeling.final_pairs.toLocaleString()}</strong> real listing-vs-customer photo pairs to measure when listings oversell.
            </p>
          )}
          <PlaceholderBadge placeholder={placeholder} />
        </div>

        <div className="mx-auto w-full max-w-md space-y-3">
          {pair ? (
            <>
              <ScratchCard
                key={pair.pair_id}
                sellerSrc={pair.seller_images[0]}
                customerSrc={pair.customer_images[0]}
                score={pair.photo_gap_score}
                humanLabel={pair.human_label}
              />
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 truncate font-mono text-[11px] uppercase text-neutral-500" title={pair.title}>
                  {pair.category} · {pair.title}
                </p>
                <button type="button" onClick={() => setIdx((i) => i + 1)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full bg-neutral-900 dark:bg-white px-4 py-2 font-mono text-xs font-bold uppercase text-white dark:text-neutral-900 hover:bg-stamp-red dark:hover:bg-stamp-red dark:hover:text-white">
                  Next one <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="aspect-square w-full animate-pulse rounded-3xl bg-neutral-200 dark:bg-neutral-800" aria-label="Loading a photo pair" />
          )}
        </div>
      </section>

      {/* Headline findings: tap to expand */}
      {genericFindings.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
          <div className={`grid gap-4 ${genericFindings.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {genericFindings.map((h, i) => {
              const isOpen = open.includes(i);
              return (
                <button key={h.title} type="button" aria-expanded={isOpen}
                  onClick={() => setOpen((a) => (isOpen ? a.filter((x) => x !== i) : [...a, i]))}
                  className="rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-[#1C1814] p-5 text-left space-y-2 transition-colors hover:border-stamp-red">
                  <p className="font-heading text-3xl font-bold text-stamp-red">{h.stat}</p>
                  <p className="font-semibold text-neutral-900 dark:text-white">{plainWords(h.title)}</p>
                  {isOpen
                    ? <p className="text-sm text-neutral-600 dark:text-neutral-400">{plainWords(h.detail)}</p>
                    : <p className="font-mono text-[10px] uppercase text-neutral-500">Tap for the numbers</p>}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Doors */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOORS.map(({ href, title, text, Icon }) => (
            <Link key={href} href={href}
              className="group rounded-2xl border-2 border-neutral-900 dark:border-neutral-200 p-5 space-y-2 transition-all hover:-translate-y-1 hover:border-stamp-red hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <Icon className="h-6 w-6 text-stamp-red" aria-hidden="true" />
              <p className="flex items-center gap-1 font-heading text-xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">
                {title} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{text}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
