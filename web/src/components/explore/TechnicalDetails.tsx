"use client";

import { ChevronDown } from "lucide-react";
import { LossChart } from "@/components/story/Charts";
import { Term } from "@/components/Term";
import type { FindingsData, ModelResultsData, PipelineStats } from "@/lib/types";

/** Everything technical (data numbers, all 11 models, training curves, lessons) in one drawer. */
export function TechnicalDetails({ f, m, s }: { f: FindingsData; m: ModelResultsData; s: PipelineStats }) {
  const bestText = Math.max(...m.models.filter((x) => x.task === "text").map((x) => x.f1));
  const bestImage = Math.max(...m.models.filter((x) => x.task === "image").map((x) => x.f1));
  return (
    <details className="group rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-[#1C1814]">
      <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-heading text-xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">
        Show technical details
        <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-8 px-5 pb-6">
        <div className="space-y-2">
          <h3 className="font-mono text-xs font-bold uppercase text-stamp-red">The data</h3>
          <ul className="grid gap-1 text-sm text-neutral-700 dark:text-neutral-300 sm:grid-cols-2">
            <li>{s.data.reviews_in_database.toLocaleString()} photo reviews, {s.data.products_kept.toLocaleString()} products</li>
            <li>{s.labeling.final_pairs.toLocaleString()} labeled photo pairs (train {s.labeling.split.train}, val {s.labeling.split.val}, test {s.labeling.split.test})</li>
            <li>AI labels ({s.labeling.ai_model}) agreed with my {s.labeling.gold_set_size} hand labels {s.labeling.ai_agreement_with_gold_pct}% of the time (kappa {s.labeling.cohens_kappa})</li>
            <li>Test sets: images = {m.test_sets.image}; text = {m.test_sets.text}</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="font-mono text-xs font-bold uppercase text-stamp-red">All 11 models (<Term k="f1" />)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="font-mono text-[10px] uppercase text-neutral-500">
                <tr><th className="py-1 text-left">Model</th><th className="text-left">Task</th><th className="text-right">Accuracy</th><th className="pl-3 text-left w-1/3">F1</th></tr>
              </thead>
              <tbody>
                {m.models.map((x) => {
                  const best = x.f1 === (x.task === "text" ? bestText : bestImage);
                  return (
                    <tr key={`${x.task}-${x.name}`} className="border-t border-neutral-200 dark:border-neutral-800">
                      <td className={`py-1.5 ${best ? "font-bold" : ""}`}>{x.name}{best ? " ★" : ""}</td>
                      <td className="font-mono text-xs">{x.task === "image" ? "photos" : "review text"}</td>
                      <td className="text-right font-mono text-xs">{x.accuracy.toFixed(2)}</td>
                      <td className="pl-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-full bg-neutral-200 dark:bg-neutral-800">
                            <div className="h-2 rounded-full bg-stamp-red" style={{ width: `${x.f1 * 100}%` }} />
                          </div>
                          <span className="w-10 font-mono text-xs">{x.f1.toFixed(2)}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-mono text-xs font-bold uppercase text-stamp-red">
            Training curves (<span className="text-stamp-teal">training</span> vs. <span>validation</span> loss)
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            When the red line stops falling while the green one keeps going down, the model has started memorizing (overfitting).
          </p>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
            {Object.entries(m.training_history)
              .filter(([, h]) => h?.train_loss?.length && h?.val_loss?.length)
              .map(([name, h]) => (
                <LossChart key={name} title={name} train={h.train_loss} val={h.val_loss}
                  note={h.unfrozen_at_epoch ? `fine-tuning from epoch ${h.unfrozen_at_epoch}` : undefined} />
              ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-mono text-xs font-bold uppercase text-stamp-red">What I learned</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700 dark:text-neutral-300">
            {m.lessons.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>

        {f.note && <p className="font-mono text-[11px] text-neutral-500">Note: {f.note}</p>}
      </div>
    </details>
  );
}
