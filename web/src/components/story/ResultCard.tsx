"use client";

import { Term } from "@/components/Term";

interface ResultCardProps {
  score: number; // 0-100 looks worse score
  humanLabel?: "match" | "looks_worse";
  compact?: boolean;
}

/** The answer in one plain sentence, a two-part bar, and (for examples) what a person said. */
export function ResultCard({ score, humanLabel, compact = false }: ResultCardProps) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const worse = s >= 50;
  const modelSaysWorse = worse;
  const agrees = humanLabel ? modelSaysWorse === (humanLabel === "looks_worse") : null;

  return (
    <div
      className={`rounded-xl border-2 ${
        worse ? "border-stamp-red/60 bg-stamp-red/5" : "border-stamp-teal/60 bg-stamp-teal/5"
      } ${compact ? "p-3 space-y-2" : "p-4 space-y-3"}`}
    >
      <p className={`${compact ? "text-sm" : "text-base sm:text-lg"} leading-snug text-neutral-900 dark:text-neutral-100`}>
        <span className={`font-heading font-bold uppercase tracking-wide ${worse ? "text-stamp-red" : "text-stamp-teal"}`}>
          {worse ? "Looks worse" : "Matches"}:
        </span>{" "}
        {worse ? (
          <>the model is {s}% sure the customer&apos;s photo looks worse than the listing.</>
        ) : (
          <>the model is {100 - s}% sure the photos match.</>
        )}
      </p>

      <div>
        <div className="flex h-7 w-full overflow-hidden rounded-md font-mono text-[11px] font-bold text-white" role="img"
          aria-label={`Match ${100 - s} percent, looks worse ${s} percent`}>
          <div className="flex items-center justify-start px-2 bg-stamp-teal transition-all duration-700 whitespace-nowrap"
            style={{ width: `${Math.max(100 - s, 0)}%` }}>
            {100 - s >= 18 ? `Match ${100 - s}%` : ""}
          </div>
          <div className="flex items-center justify-end px-2 bg-stamp-red transition-all duration-700 whitespace-nowrap"
            style={{ width: `${Math.max(s, 0)}%` }}>
            {s >= 18 ? `Looks worse ${s}%` : ""}
          </div>
        </div>
        <p className="mt-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
          <Term k="score" />: {s}/100
        </p>
      </div>

      {humanLabel && (
        <p className="text-sm text-neutral-700 dark:text-neutral-300">
          {agrees ? (
            <>
              A person also labeled this: <strong>{humanLabel === "looks_worse" ? "looks worse" : "match"}</strong> ✓
            </>
          ) : (
            <>
              A person labeled this: <strong>{humanLabel === "looks_worse" ? "looks worse" : "match"}</strong>, so the
              model got this one wrong ✗
            </>
          )}
        </p>
      )}
    </div>
  );
}
