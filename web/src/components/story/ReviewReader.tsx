"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Term } from "@/components/Term";
import { loadRnnModel, runRnnQueued, type RnnInferenceResult } from "@/lib/inference";
import { prefersReducedMotion } from "@/lib/story";

const EXAMPLES = [
  "Looks great in the pictures but the case feels cheap and the color is totally different. Returning it.",
  "Fits my phone perfectly, the color is exactly as shown and it feels sturdy. Love it.",
  "The band looked like leather online but it is thin plastic. Not as pictured.",
];

function wordStyle(delta: number): React.CSSProperties {
  const strength = Math.min(1, Math.abs(delta) * 4);
  if (Math.abs(delta) < 0.02) return {};
  return delta > 0
    ? { backgroundColor: `rgba(214,69,61,${0.15 + 0.7 * strength})`, color: strength > 0.6 ? "white" : undefined }
    : { backgroundColor: `rgba(59,111,212,${0.15 + 0.7 * strength})`, color: strength > 0.6 ? "white" : undefined };
}

/** Type or pick a review; the LSTM reads it word by word and colors each word by how it moved the answer. */
export function ReviewReader({ extraExample }: { extraExample?: string }) {
  const [text, setText] = useState(EXAMPLES[0]);
  const [res, setRes] = useState<RnnInferenceResult | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [shown, setShown] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    loadRnnModel()
      .then(() => setState("ready"))
      .catch(() => setState("error"));
  }, []);

  // Re-read shortly after the user stops typing
  useEffect(() => {
    if (state !== "ready") return;
    const t = setTimeout(() => {
      runRnnQueued(text)
        .then((r) => {
          setRes(r);
          setShown(prefersReducedMotion() ? r.words.length : 0);
        })
        .catch(() => setState("error"));
    }, 450);
    return () => clearTimeout(t);
  }, [text, state]);

  // Reveal the words one at a time
  useEffect(() => {
    if (!res || shown >= res.words.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), Math.max(25, Math.min(90, 2500 / res.words.length)));
    return () => clearTimeout(t);
  }, [res, shown]);

  const probs = res?.stepProbabilities ?? [];
  const deltas = probs.map((p, i) => p - (i === 0 ? 0.5 : probs[i - 1]));
  const final = res && res.words.length > 0 ? res.finalProbability : null;
  const done = res !== null && shown >= res.words.length;

  // Small line chart of P(unhappy) after each word
  const W = 600;
  const H = 120;
  const n = probs.length;
  const x = (i: number) => (n <= 1 ? W / 2 : 8 + (i / (n - 1)) * (W - 16));
  const y = (p: number) => H - 8 - p * (H - 16);
  const visible = probs.slice(0, shown);
  const path = visible.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[...EXAMPLES, ...(extraExample ? [extraExample] : [])].map((ex, i) => (
          <button key={i} type="button" onClick={() => setText(ex)}
            className="rounded-full border border-neutral-300 dark:border-neutral-700 px-3 py-1 font-mono text-[11px] hover:border-stamp-red">
            {i === 3 ? "This pair's review" : `Example ${i + 1}`}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="sr-only">Review text</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
          className="w-full rounded-xl border-2 border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1C1814] p-3 text-sm focus:border-stamp-red focus:outline-none" />
      </label>

      {state === "loading" && (
        <p className="flex items-center gap-2 font-mono text-[11px] text-neutral-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading the review model (6 MB, first time only)…
        </p>
      )}
      {state === "error" && <p className="font-mono text-[11px] text-stamp-red">The review model couldn&apos;t load. Refresh to try again.</p>}

      {res && res.words.length > 0 && (
        <>
          <div className="flex flex-wrap gap-1 leading-relaxed" aria-label="Words colored by how they moved the answer">
            {res.words.map((w, i) => (
              <span key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                title={`${w}: ${deltas[i] >= 0 ? "+" : ""}${Math.round(deltas[i] * 100)} points toward unhappy`}
                className={`rounded px-1 py-0.5 text-sm transition-opacity duration-150 ${i < shown ? "opacity-100" : "opacity-0"} ${
                  hover === i ? "ring-2 ring-neutral-900 dark:ring-white" : ""
                }`}
                style={i < shown ? wordStyle(deltas[i]) : undefined}>
                {w}
              </span>
            ))}
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-28 rounded-lg bg-white dark:bg-[#1C1814] border border-neutral-300 dark:border-neutral-700"
            role="img" aria-label="Chance the review is unhappy after each word">
            <line x1={0} x2={W} y1={y(0.5)} y2={y(0.5)} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="4 4" />
            <text x={W - 4} y={y(0.5) - 4} textAnchor="end" className="fill-neutral-500" fontSize={10}>50%</text>
            <text x={4} y={12} className="fill-neutral-500" fontSize={10}>unhappy</text>
            <text x={4} y={H - 4} className="fill-neutral-500" fontSize={10}>happy</text>
            <path d={path} fill="none" stroke="rgb(214,69,61)" strokeWidth={2.5} strokeLinejoin="round" />
            {hover !== null && hover < shown && (
              <circle cx={x(hover)} cy={y(probs[hover])} r={5} fill="rgb(214,69,61)" />
            )}
          </svg>

          {done && final !== null && (
            <p className="text-base sm:text-lg text-neutral-900 dark:text-neutral-100">
              <span className={`font-heading font-bold uppercase ${final >= 0.5 ? "text-stamp-red" : "text-stamp-teal"}`}>
                {final >= 0.5 ? "Sounds unhappy" : "Sounds happy"}:
              </span>{" "}
              the model is {Math.round((final >= 0.5 ? final : 1 - final) * 100)}% sure.
            </p>
          )}
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            The <Term k="rnn">LSTM</Term> reads one word at a time. <span className="text-stamp-red font-semibold">Red</span> words
            pushed it toward unhappy, <span className="font-semibold" style={{ color: "rgb(59,111,212)" }}>blue</span> toward happy.
          </p>
        </>
      )}
    </div>
  );
}
