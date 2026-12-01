"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { Heat } from "@/components/story/Heat";
import { Term } from "@/components/Term";
import { getPipelineStats, getProductsSample } from "@/lib/data";
import { flatten } from "@/lib/story";
import type { ProductPair } from "@/lib/types";

const ROUNDS = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 5 "looks worse" + 5 "match" pairs, in random order */
function pickRounds(all: ProductPair[]): ProductPair[] {
  const worse = shuffle(all.filter((p) => p.human_label === "looks_worse"));
  const match = shuffle(all.filter((p) => p.human_label === "match"));
  const half = Math.floor(ROUNDS / 2);
  return shuffle([...worse.slice(0, half), ...match.slice(0, ROUNDS - half)]);
}

type Guess = "match" | "looks_worse";

export default function PlayPage() {
  const [all, setAll] = useState<ProductPair[]>([]);
  const [rounds, setRounds] = useState<ProductPair[]>([]);
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState<Guess | null>(null);
  const [you, setYou] = useState(0);
  const [cnn, setCnn] = useState(0);
  const [showHeat, setShowHeat] = useState(false);
  const [testAuc, setTestAuc] = useState<number | null>(null);
  const [testN, setTestN] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([getProductsSample(), getPipelineStats()])
      .then(([d, s]) => {
        setAll(d.products);
        setRounds(pickRounds(d.products));
        setTestAuc(s.cnn.test_auc);
        setTestN(s.labeling.split.test);
      })
      .catch((e) => console.error("Could not load pairs", e));
  }, []);

  const pair = rounds[i];
  const done = rounds.length > 0 && i >= rounds.length;
  const cnnSays: Guess | null = pair ? (pair.photo_gap_score >= 50 ? "looks_worse" : "match") : null;

  const answer = useCallback(
    (g: Guess) => {
      if (!pair || guess) return;
      setGuess(g);
      if (g === pair.human_label) setYou((n) => n + 1);
      if (cnnSays === pair.human_label) setCnn((n) => n + 1);
    },
    [pair, guess, cnnSays]
  );

  const next = useCallback(() => {
    setGuess(null);
    setShowHeat(false);
    setI((n) => n + 1);
  }, []);

  const restart = () => {
    setRounds(pickRounds(all));
    setI(0);
    setGuess(null);
    setYou(0);
    setCnn(0);
    setShowHeat(false);
  };

  // Keyboard: 1 = matches, 2 = looks worse, Enter = next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (!guess && e.key === "1") answer("match");
      else if (!guess && e.key === "2") answer("looks_worse");
      else if (guess && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [guess, answer, next]);

  const label = (g: Guess) => (g === "looks_worse" ? "looks worse" : "matches");

  return (
    <div className="bg-paper-grain min-h-[80vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <header className="space-y-2 text-center">
          <h1 className="font-heading text-4xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">
            Can you beat the CNN?
          </h1>
          <p className="text-neutral-700 dark:text-neutral-300">
            10 real pairs. Does the customer&apos;s photo look worse than the listing? A person already labeled each one.
          </p>
        </header>

        {rounds.length > 0 && !done && (
          <div className="flex items-center justify-between gap-4 font-mono text-xs uppercase">
            <span className="text-neutral-500">Round {i + 1} / {rounds.length}</span>
            <span className="flex gap-4">
              <span>You <strong className="text-lg text-neutral-900 dark:text-white">{you}</strong></span>
              <span><Term k="cnn" /> <strong className="text-lg text-neutral-900 dark:text-white">{cnn}</strong></span>
            </span>
          </div>
        )}

        {pair && !done && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:gap-6">
              {(["seller", "customer"] as const).map((who) => {
                const src = who === "seller" ? pair.seller_images[0] : pair.customer_images[0];
                const g = flatten(pair.gradcam[who]);
                return (
                  <figure key={who} className="space-y-1">
                    <div className="relative aspect-square overflow-hidden rounded-2xl border-2 border-neutral-300 dark:border-neutral-700 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={who === "seller" ? "Listing photo" : "Customer photo"} className="h-full w-full object-cover" />
                      {showHeat && <Heat data={g.data} w={g.w} h={g.h} smooth alpha={0.55} className="absolute inset-0 h-full w-full" />}
                    </div>
                    <figcaption className="text-center font-mono text-[11px] uppercase text-neutral-500">
                      {who === "seller" ? "What the seller showed" : "What a customer got"}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <p className="text-center font-mono text-[11px] text-neutral-500">
              {pair.category}
              {pair.price !== null ? ` · $${pair.price.toFixed(2)}` : ""}
            </p>

            {!guess ? (
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => answer("match")}
                  className="rounded-full border-2 border-stamp-teal bg-stamp-teal px-6 py-3 font-mono text-sm font-bold uppercase text-white hover:bg-stamp-teal-dark">
                  Matches <span className="opacity-60">(1)</span>
                </button>
                <button type="button" onClick={() => answer("looks_worse")}
                  className="rounded-full border-2 border-stamp-red bg-stamp-red px-6 py-3 font-mono text-sm font-bold uppercase text-white hover:bg-stamp-red-dark">
                  Looks worse <span className="opacity-60">(2)</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] p-5 space-y-3" aria-live="polite">
                <p className="text-lg text-neutral-900 dark:text-white">
                  A person said: <strong className={pair.human_label === "looks_worse" ? "text-stamp-red" : "text-stamp-teal"}>{label(pair.human_label)}</strong>
                </p>
                <div className="grid gap-2 sm:grid-cols-2 text-sm">
                  <p className="flex items-center gap-2">
                    {guess === pair.human_label ? <Check className="h-5 w-5 text-stamp-teal" /> : <X className="h-5 w-5 text-stamp-red" />}
                    You said <strong>{label(guess)}</strong>
                  </p>
                  <p className="flex items-center gap-2">
                    {cnnSays === pair.human_label ? <Check className="h-5 w-5 text-stamp-teal" /> : <X className="h-5 w-5 text-stamp-red" />}
                    The CNN said <strong>{label(cnnSays!)}</strong> ({Math.round(pair.photo_gap_score)}/100 <Term k="score" />)
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button type="button" onClick={() => setShowHeat((v) => !v)}
                    className="font-mono text-xs uppercase underline underline-offset-4 hover:text-stamp-red">
                    {showHeat ? "Hide" : "Show"} where the CNN looked
                  </button>
                  <button type="button" onClick={next}
                    className="inline-flex items-center gap-2 rounded-full bg-neutral-900 dark:bg-white px-5 py-2.5 font-mono text-xs font-bold uppercase text-white dark:text-neutral-900">
                    {i + 1 < rounds.length ? "Next pair" : "See the result"} <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                {showHeat && (
                  <p className="font-mono text-[11px] text-neutral-500">
                    Red = the parts that pushed the CNN toward &quot;looks worse&quot;, blue = didn&apos;t matter.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {done && (
          <div className="rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] p-8 text-center space-y-5">
            <p className="font-heading text-3xl font-bold uppercase text-neutral-900 dark:text-white">
              {you > cnn ? "You beat the CNN!" : you === cnn ? "It's a tie!" : "The CNN wins this time"}
            </p>
            <div className="flex justify-center gap-10">
              {[["You", you], ["CNN", cnn]].map(([who, n]) => (
                <div key={who as string}>
                  <p className="font-heading text-6xl font-bold text-stamp-red">{n}<span className="text-2xl text-neutral-400">/{rounds.length}</span></p>
                  <p className="font-mono text-xs uppercase text-neutral-500">{who}</p>
                </div>
              ))}
            </div>
            <p className="mx-auto max-w-xl text-sm text-neutral-600 dark:text-neutral-400">
              Spotting &quot;looks worse&quot; is hard, even for people: lighting, angle and background all change a photo.
              Honest note: these example pairs are clearer than average.
              {testAuc !== null && <> On all {testN} test pairs the CNN&apos;s <Term k="auc" /> is {testAuc.toFixed(2)}: better than guessing, far from perfect.</>}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" onClick={restart}
                className="inline-flex items-center gap-2 rounded-full bg-stamp-red px-6 py-3 font-mono text-sm font-bold uppercase text-white hover:bg-stamp-red-dark">
                <RotateCcw className="h-4 w-4" /> Play again
              </button>
              <Link href="/demo"
                className="inline-flex items-center gap-2 rounded-full border-2 border-neutral-900 dark:border-white px-6 py-3 font-mono text-sm font-bold uppercase">
                Try your own photos
              </Link>
            </div>
          </div>
        )}

        <p className="text-center font-mono text-[10px] text-neutral-500">Photos: Amazon Reviews 2023 (McAuley Lab, UCSD). Test pairs only (never used in training).</p>
      </div>
    </div>
  );
}
