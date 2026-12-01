"use client";

import { useState } from "react";
import type { ModelResultsData, PipelineStats } from "@/lib/types";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const card = "rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814]";

/** Horizontal bar with value label; `marker` draws a dashed reference line (e.g. coin flip). */
function Bar({ label, value, max = 1, color, text, marker }: {
  label: string; value: number; max?: number; color: string; text: string; marker?: { at: number; label: string };
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-2 text-sm">
        <span className="text-neutral-800 dark:text-neutral-200">{label}</span>
        <span className="font-mono font-bold text-neutral-900 dark:text-white">{text}</span>
      </div>
      <div className="relative h-5 rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div className={`h-5 rounded-full ${color} transition-all duration-700 motion-reduce:transition-none`} style={{ width: `${(value / max) * 100}%` }} />
        {marker && (
          <div className="absolute -top-1 -bottom-1 border-l-2 border-dashed border-neutral-900 dark:border-white" style={{ left: `${(marker.at / max) * 100}%` }}
            title={marker.label} aria-hidden="true" />
        )}
      </div>
    </div>
  );
}

function Big({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 space-y-1">
      <p className="font-heading text-4xl font-bold text-stamp-red leading-none">{value}</p>
      <p className="text-sm text-neutral-700 dark:text-neutral-300">{label}</p>
    </div>
  );
}

type Tab = "Photos" | "Reviews" | "Both";

export function HowGood({ m, s }: { m: ModelResultsData; s: PipelineStats }) {
  const [tab, setTab] = useState<Tab>("Photos");
  const [cell, setCell] = useState<[number, number] | null>(null);

  const imageModels = m.models.filter((x) => x.task === "image");
  const baseline = imageModels.find((x) => /most common/i.test(x.name));
  const cnn = imageModels.find((x) => x.family === "transfer");
  const lstm = m.models.find((x) => x.task === "text" && x.name === s.rnn.type) ?? m.models.find((x) => x.family === "rnn");
  const cmEntry = cnn ? m.confusion_matrices[cnn.name] : undefined;
  const cm = cmEntry?.matrix; // rows = true label, columns = model's answer; [match, looks_worse]

  const caught = cm ? cm[1][1] : 0;
  const totalWorse = cm ? cm[1][0] + cm[1][1] : 0;
  const saidWorse = cm ? cm[0][1] + cm[1][1] : 0;
  const worsePrecision = saidWorse ? caught / saidWorse : 0;

  const cellText = (r: number, c: number) => {
    if (!cm) return "";
    const n = cm[r][c];
    const truth = r === 0 ? "really matched" : "really looked worse";
    const said = c === 0 ? "match" : "looks worse";
    const right = r === c;
    return `${n} pairs ${truth} and the model said ${said} ${right ? "✓" : "✗"}${right ? "" : r === 0 ? " (false alarm)" : " (missed)"}`;
  };

  const aucMax = 1;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-heading text-2xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Honestly, how good is it?</h2>
        <p className="text-neutral-600 dark:text-neutral-400">All scores are on pairs and reviews the models never saw while learning.</p>
      </div>

      <div role="tablist" aria-label="Which model" className="inline-flex rounded-full border-2 border-neutral-300 dark:border-neutral-700 p-0.5 font-mono text-xs uppercase">
        {(["Photos", "Reviews", "Both"] as Tab[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 ${tab === t ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : ""}`}>
            {t}
          </button>
        ))}
      </div>

      <div className={`${card} p-5 sm:p-8 space-y-8`} role="tabpanel" aria-label={tab}>
        {tab === "Photos" && baseline && cnn && (
          <>
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-widest text-stamp-red">The accuracy trap</p>
              <Bar label='Always say "match"' value={baseline.accuracy} color="bg-neutral-500" text={pct(baseline.accuracy)} />
              <Bar label="Photo AI (EfficientNetB0)" value={cnn.accuracy} color="bg-stamp-red" text={pct(cnn.accuracy)} />
              <p className="text-sm text-neutral-700 dark:text-neutral-300">Accuracy flatters the model because most pairs match.</p>
            </div>

            {cm && (
              <div className="grid gap-6 md:grid-cols-2 md:items-start">
                <div className="space-y-2">
                  <p className="font-mono text-xs uppercase tracking-widest text-stamp-red">Tap a box</p>
                  <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-center">
                    <span />
                    <span className="font-mono text-[10px] uppercase text-neutral-500">AI said match</span>
                    <span className="font-mono text-[10px] uppercase text-neutral-500">AI said looks worse</span>
                    {[0, 1].map((r) => (
                      <div key={r} className="contents">
                        <span className="flex items-center justify-end pr-1 font-mono text-[10px] uppercase text-neutral-500">
                          {r === 0 ? "Really matched" : "Really worse"}
                        </span>
                        {[0, 1].map((c) => {
                          const right = r === c;
                          const active = cell?.[0] === r && cell?.[1] === c;
                          return (
                            <button key={c} type="button" aria-pressed={active} aria-label={cellText(r, c)} onClick={() => setCell([r, c])}
                              className={`aspect-[4/3] rounded-xl border-4 font-heading text-3xl font-bold transition-transform ${
                                right ? "bg-stamp-teal/15 text-stamp-teal" : "bg-stamp-red/15 text-stamp-red"
                              } ${active ? "border-neutral-900 dark:border-white scale-[1.03]" : "border-transparent hover:border-neutral-400"}`}>
                              {cm[r][c]}
                              <span className="block font-mono text-xs">{right ? "✓ right" : "✗ wrong"}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <p className="min-h-[1.5rem] text-sm text-neutral-800 dark:text-neutral-200" aria-live="polite">
                    {cell ? cellText(cell[0], cell[1]) : "Each box counts test pairs."}
                  </p>
                </div>

                <div className="grid gap-3">
                  <Big value={`${caught} of ${totalWorse}`} label={`It catches ${caught} of ${totalWorse} "looks worse" pairs.`} />
                  <Big value={pct(worsePrecision)} label={`When it says "looks worse", it's right ${pct(worsePrecision)} of the time.`} />
                  <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 space-y-2">
                    <Bar label="AUC (ranking skill)" value={s.cnn.test_auc} max={aucMax} color="bg-stamp-red" text={s.cnn.test_auc.toFixed(2)}
                      marker={{ at: 0.5, label: "0.5 = coin flip" }} />
                    <p className="font-mono text-[10px] text-neutral-500">Dashed line: 0.5 = coin flip · 1.0 = perfect</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {tab === "Reviews" && lstm && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Big value={pct(lstm.accuracy)} label="of test reviews sorted correctly (happy vs. unhappy)." />
              <Big value={pct(lstm.recall)} label="Recall: catches about this share of unhappy reviews (averaged over both kinds)." />
              <Big value={pct(lstm.precision)} label="Precision: when it flags a review, how often it's right (averaged over both kinds)." />
            </div>
            <p className="text-sm text-neutral-700 dark:text-neutral-300">
              Reading stars from words is a much easier job than judging photos, so these scores run higher.
            </p>
            <p className="font-mono text-[10px] text-neutral-500">{s.rnn.type} · tested on {m.test_sets.text}</p>
          </div>
        )}

        {tab === "Both" && (
          <div className="space-y-4">
            <p className="font-mono text-xs uppercase tracking-widest text-stamp-red">Spotting &ldquo;looks worse&rdquo; pairs</p>
            {[...m.text_vs_photo_auc].sort((a, b) => a.auc - b.auc).map((a, i, arr) => (
              <Bar key={a.signal} label={a.signal} value={a.auc} max={aucMax} text={a.auc.toFixed(2)}
                color={i === arr.length - 1 ? "bg-stamp-red" : "bg-neutral-500"} marker={{ at: 0.5, label: "0.5 = coin flip" }} />
            ))}
            <p className="font-mono text-[10px] text-neutral-500">AUC · dashed line: 0.5 = coin flip · 1.0 = perfect</p>
            <p className="text-sm text-neutral-700 dark:text-neutral-300">Photos and words catch different problems, so together they do best.</p>
          </div>
        )}
      </div>

      <div>
        <details className={`${card} p-5 group`}>
          <summary className="cursor-pointer font-heading text-lg font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Why it&apos;s limited</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-neutral-700 dark:text-neutral-300">
            <li>Only about {s.labeling.split.train.toLocaleString()} training pairs, labeled by AI, not people.</li>
            <li>&ldquo;Looks worse&rdquo; is a judgment call: two people can disagree.</li>
            <li>Lighting, camera angle and hands in the shot change a photo without the product changing.</li>
            {totalWorse > 0 && (
              <li>Only {totalWorse} &ldquo;looks worse&rdquo; pairs in the test set (of {s.labeling.split.test}), so every score has wide error bars.</li>
            )}
          </ul>
        </details>
      </div>
    </section>
  );
}
