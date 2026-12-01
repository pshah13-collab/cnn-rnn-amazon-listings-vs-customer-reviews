"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Heat } from "./Heat";

type HeatGrid = { data: Float32Array; w: number; h: number };

interface WhereItLookedProps {
  sellerSrc: string;
  customerSrc: string;
  /**
   * "gradcam": precomputed for the example pairs (which parts pushed the score toward "looks worse").
   * "diff": computed live in the browser for uploads (where the CNN sees the two photos differ most).
   */
  kind: "gradcam" | "diff";
  seller: HeatGrid;
  customer: HeatGrid;
  score?: number; // 0-100 looks worse score
  resetKey: string; // turns the overlay off when a new pair arrives
}

const TEXT = {
  gradcam: {
    red: <>Red = pushed toward &quot;looks worse&quot;</>,
    blue: <>Blue = didn&apos;t matter</>,
    line: <>Red = the parts that pushed the CNN toward &quot;looks worse&quot;, blue = didn&apos;t matter.</>,
  },
  diff: {
    red: <>Red = the photos differ most</>,
    blue: <>Blue = they look alike</>,
    line: <>Red = where the CNN sees the two photos differ most, blue = they look alike there.</>,
  },
};

/** Listing + customer photo with a "show where the CNN looked" toggle. */
export function WhereItLooked({ sellerSrc, customerSrc, kind, seller, customer, score, resetKey }: WhereItLookedProps) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(false), [resetKey]);
  const t = TEXT[kind];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-heading text-3xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Where did the CNN look?</h2>
        <button type="button" aria-pressed={show} onClick={() => setShow((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-full border-2 px-5 py-2.5 font-mono text-xs font-bold uppercase transition-colors ${
            show ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900" : "border-stamp-red bg-stamp-red text-white hover:bg-stamp-red-dark"
          }`}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {show ? "Hide" : "Show"} where the CNN looked
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-6 max-w-3xl">
        {(["seller", "customer"] as const).map((who) => {
          const src = who === "seller" ? sellerSrc : customerSrc;
          const g = who === "seller" ? seller : customer;
          return (
            <figure key={who} className="space-y-1">
              <div className="relative aspect-square overflow-hidden rounded-2xl border-2 border-neutral-300 dark:border-neutral-700 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={who === "seller" ? "Listing photo" : "Customer photo"} className="h-full w-full object-cover" />
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${show ? "opacity-100" : "opacity-0"}`} aria-hidden={!show}>
                  <Heat data={g.data} w={g.w} h={g.h} smooth alpha={0.55} className="h-full w-full"
                    label={`Heatmap over the ${who === "seller" ? "listing" : "customer"} photo`} />
                </div>
              </div>
              <figcaption className="text-center font-mono text-[11px] uppercase text-neutral-500">
                {who === "seller" ? "What the seller showed" : "What a customer got"}
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="max-w-3xl space-y-2" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: "rgb(59,111,212)" }} /> {t.blue}</span>
          <span aria-hidden="true" className="h-2 w-24 rounded-full"
            style={{ background: "linear-gradient(90deg, rgb(59,111,212), rgb(242,238,230), rgb(214,69,61))" }} />
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-stamp-red" /> {t.red}</span>
        </div>
        <p className="text-sm text-neutral-700 dark:text-neutral-300">
          {show ? (
            <>
              {t.line}
              {score !== undefined && <> Score for this pair: <strong className="font-mono">{Math.round(score)}/100</strong>.</>}
            </>
          ) : (
            "Turn it on to see which parts of each photo drove the result."
          )}
        </p>
        {kind === "diff" && show && (
          <p className="font-mono text-[10px] text-neutral-500">
            Your photos: computed live in your browser from the CNN&apos;s last layer. Example pairs use a different map (Grad-CAM).
          </p>
        )}
      </div>
    </section>
  );
}
