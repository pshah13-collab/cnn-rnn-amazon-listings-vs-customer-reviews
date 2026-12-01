"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Loader2, Play } from "lucide-react";
import { Heat, HeatLegend } from "./Heat";
import { ResultCard } from "./ResultCard";
import { Term } from "@/components/Term";
import { ClassCard } from "./ClassCard";
import { CNN_STEP_CONCEPTS } from "@/lib/classConcepts";
import { flatten, prefersReducedMotion, type StoryInput } from "@/lib/story";
import { imageToNHWC, loadCnnModel, loadImageForModel, runCnnFull, type CnnFullResult } from "@/lib/inference";

type Status = "idle" | "loading" | "running" | "live" | "fallback" | "error";

interface CnnStoryProps {
  input: StoryInput | null;
  scrollDriven?: boolean; // Home: steps follow the page scroll. Try it: buttons + autoplay.
  header?: ReactNode; // e.g. the pair picker, shown inside the sticky panel
  mode?: "story" | "class"; // story = plain shopper language (Home); class = course concepts (Try it)
  onResult?: (r: CnnFullResult | null, key: string | undefined) => void; // live result, so the page can reuse it
}

const N_STEPS = 8;
// Which diagram column each step lights up (step 7 goes back to the photos for the heatmap)
const COL_OF_STEP = [0, 1, 2, 3, 4, 5, 6, 0];

function storyText(i: number, hasGradcam: boolean): { title: string; body: ReactNode } {
  const t: [string, ReactNode][] = [
    ["What the seller showed vs. what arrived", <>Top: the listing photo. Bottom: a real customer&apos;s photo of the same product.</>],
    ["First, it notices colors and edges", <>Like your eye catching that the white looks grayer or the edges look rougher.</>],
    ["Then textures and parts", <>Does the material look glossy or cheap? Are the buttons and ports where they should be?</>],
    ["Then the whole shape", <>It looks at the whole object, the same way for both photos.</>],
    ["Each photo becomes a fingerprint", <>1,280 numbers that describe how the photo looks.</>],
    ["Spot the difference", <>Red cells = where the two fingerprints disagree most.</>],
    ["The verdict", null],
    [
      "Why it decided that",
      hasGradcam ? (
        <>Red = the parts of the photo that made it lean toward &quot;looks worse&quot;. Blue = didn&apos;t matter.</>
      ) : (
        <>Red = where the two photos look most different to the model. Blue = they look alike there.</>
      ),
    ],
  ];
  return { title: t[i][0], body: t[i][1] };
}

function stepText(i: number, hasGradcam: boolean): { title: string; body: ReactNode } {
  switch (i) {
    case 0:
      return {
        title: "Input: two 224 × 224 photos",
        body: <>The seller&apos;s listing photo and a customer&apos;s real photo, both shrunk to 224 × 224 pixels.</>,
      };
    case 1:
      return {
        title: "Convolution: feature maps",
        body: (
          <>
            Each tile is one <Term k="fmap" />. Red = the filter found its pattern there, blue = it didn&apos;t.
          </>
        ),
      };
    case 2:
      return {
        title: "Pooling: smaller but deeper",
        body: <>Deeper filters combine edges into textures and parts. The grids get smaller but smarter.</>,
      };
    case 3:
      return {
        title: "Deep layers: shapes",
        body: (
          <>
            The same <Term k="cnn" /> reads both photos (a <Term k="siamese" />), so the two rows can be compared fairly.
          </>
        ),
      };
    case 4:
      return {
        title: "Transfer learning: the embedding",
        body: (
          <>
            Each photo is boiled down to 1,280 numbers, a fingerprint of how it looks (an <Term k="embedding" />).
          </>
        ),
      };
    case 5:
      return {
        title: "Siamese comparison",
        body: <>The two fingerprints are compared. Red cells = where the photos differ most.</>,
      };
    case 6:
      return { title: "Softmax output", body: null };
    default:
      return {
        title: "Post-analysis: where it looked",
        body: hasGradcam ? (
          <>
            <Term k="gradcam" />: red = the part of the photo that pushed the score toward &quot;looks worse&quot;, blue =
            didn&apos;t matter.
          </>
        ) : (
          <>
            <Term k="diffmap" />: red = where the model sees the two photos differ most, blue = they look alike there.
          </>
        ),
      };
  }
}

function normalize(v: Float32Array): Float32Array {
  const sorted = Float32Array.from(v).sort();
  const lo = sorted[Math.floor(sorted.length * 0.02)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.98)] ?? 1;
  const r = hi - lo || 1;
  return v.map((x) => Math.max(0, Math.min(1, (x - lo) / r)));
}

function absDiff(a: Float32Array, b: Float32Array): Float32Array {
  const d = a.map((x, i) => Math.abs(x - b[i]));
  let hi = 0;
  for (let i = 0; i < d.length; i++) if (d[i] > hi) hi = d[i];
  return d.map((x) => (hi > 0 ? x / hi : 0));
}

export function CnnStory({ input, scrollDriven = false, header, mode = "story", onResult }: CnnStoryProps) {
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<CnnFullResult | null>(null);
  const [step, setStep] = useState(0);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const inputRef = useRef<StoryInput | null>(input);
  inputRef.current = input;

  // Run the CNN in the browser whenever a new pair arrives
  const key = input?.key;
  useEffect(() => {
    const inp = inputRef.current;
    if (!inp) return;
    let cancelled = false;
    setResult(null);
    onResultRef.current?.(null, inp.key);
    setErrMsg(null);
    setStatus("loading");
    (async () => {
      try {
        await loadCnnModel();
        if (cancelled) return;
        setStatus("running");
        let s: HTMLImageElement;
        let c: HTMLImageElement;
        try {
          [s, c] = await Promise.all([loadImageForModel(inp.sellerSrc), loadImageForModel(inp.customerSrc)]);
        } catch {
          throw new Error("Couldn't open one of the photos. iPhone photos (HEIC) don't work in most browsers: save them as JPG or PNG and try again.");
        }
        let sData: Float32Array;
        let cData: Float32Array;
        try {
          sData = imageToNHWC(s);
          cData = imageToNHWC(c);
        } catch {
          throw new Error("The browser blocked reading this photo's pixels.");
        }
        const r = await runCnnFull(sData, cData);
        if (cancelled) return;
        setResult(r);
        onResultRef.current?.(r, inp.key);
        setStatus("live");
      } catch (err) {
        console.error("CNN story: live run failed", err);
        if (!cancelled) setErrMsg(err instanceof Error ? err.message : String(err));
        if (!cancelled && inp.precomputedScore === undefined) {
          setStatus("error");
          return; // nothing to show, so don't autoplay through empty steps
        }
        if (!cancelled) setStatus(inp.precomputedScore !== undefined ? "fallback" : "error");
      }
      if (!cancelled && !scrollDriven) {
        setStep(0);
        setPlaying(mode === "story"); // class mode: the reader steps through with Next (cards need reading time)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [key, scrollDriven, mode]);

  // Home: the step follows how far the user has scrolled through the section
  useEffect(() => {
    if (!scrollDriven) return;
    const onScroll = () => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      setStep(Math.min(N_STEPS - 1, Math.floor(p * N_STEPS)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [scrollDriven]);

  // Try it: autoplay through the steps
  useEffect(() => {
    if (!playing) return;
    if (prefersReducedMotion()) {
      setStep(N_STEPS - 1);
      setPlaying(false);
      return;
    }
    if (step >= N_STEPS - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 1700);
    return () => clearTimeout(t);
  }, [playing, step]);

  // Keep the active column visible when the diagram scrolls sideways (mobile)
  useEffect(() => {
    const rail = railRef.current;
    const col = colRefs.current[COL_OF_STEP[step]];
    if (!rail || !col || rail.scrollWidth <= rail.clientWidth) return;
    rail.scrollTo({ left: col.offsetLeft - rail.clientWidth / 2 + col.clientWidth / 2, behavior: "smooth" });
  }, [step]);

  const goTo = (i: number) => {
    const target = Math.max(0, Math.min(N_STEPS - 1, i));
    setPlaying(false);
    const el = wrapRef.current;
    if (scrollDriven && el) {
      const top = window.scrollY + el.getBoundingClientRect().top;
      const total = el.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + total * ((target + 0.5) / N_STEPS), behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } else {
      setStep(target);
    }
  };

  const live = status === "live" && result !== null;
  const score = live ? result!.score : input?.precomputedScore;
  const hasGradcam = !!input?.gradcam;
  const activeCol = COL_OF_STEP[step];
  const reached = (col: number) => col === 0 || Math.min(step, 6) >= col;
  const text = mode === "class" ? stepText(step, hasGradcam) : storyText(step, hasGradcam);

  const embS = live ? normalize(result!.embSeller) : null;
  const embC = live ? normalize(result!.embCustomer) : null;
  const embDiff = live ? absDiff(result!.embSeller, result!.embCustomer) : null;

  const overlay = (which: "seller" | "customer") => {
    if (step !== 7) return null;
    if (input?.gradcam) {
      const g = flatten(input.gradcam[which]);
      return <Heat data={g.data} w={g.w} h={g.h} smooth alpha={0.55} className="absolute inset-0 h-full w-full" />;
    }
    if (live) {
      const d = result!.diffMap;
      return <Heat data={d.data} w={d.w} h={d.h} smooth alpha={0.55} className="absolute inset-0 h-full w-full" />;
    }
    return null;
  };

  const colClass = (col: number) =>
    `relative shrink-0 flex flex-col items-center gap-2 rounded-xl p-2 transition-all duration-500 ${
      reached(col) ? "opacity-100" : "opacity-20"
    } ${activeCol === col ? "ring-2 ring-stamp-red bg-white/70 dark:bg-white/5 shadow-md" : ""}`;

  const colTitle = (t: string) => (
    <span className="h-8 flex items-end text-center font-mono text-[10px] font-bold uppercase tracking-wide text-neutral-600 dark:text-neutral-300 leading-tight">
      {t}
    </span>
  );

  const placeholderTiles = (n: number) => (
    <div className="grid grid-cols-4 gap-1 w-[120px]">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="aspect-square rounded-sm border border-dashed border-neutral-400/60 dark:border-neutral-600" />
      ))}
    </div>
  );

  const layerCol = (li: number, title: string) => (
    <div ref={(el) => { colRefs.current[li + 1] = el; }} className={colClass(li + 1)}>
      {colTitle(title)}
      {(["seller", "customer"] as const).map((who) => {
        const layer = live ? (who === "seller" ? result!.layersSeller[li] : result!.layersCustomer[li]) : undefined;
        return (
          <div key={who} className="h-24 flex items-center">
            {layer ? (
              <div className="grid grid-cols-4 gap-1 w-[120px]">
                {layer.tiles.map((t, i) => (
                  <Heat key={i} data={t} w={layer.w} h={layer.h} className="aspect-square w-full rounded-sm" />
                ))}
              </div>
            ) : (
              placeholderTiles(8)
            )}
          </div>
        );
      })}
    </div>
  );

  const arrow = (col: number) => (
    <ArrowRight
      aria-hidden="true"
      className={`shrink-0 self-center h-5 w-5 transition-colors duration-500 ${
        reached(col) ? "text-stamp-red" : "text-neutral-300 dark:text-neutral-700"
      }`}
    />
  );

  const statusLine =
    status === "loading"
      ? "Loading the CNN in your browser (19 MB, first time only)…"
      : status === "running"
      ? "Running both photos through the CNN…"
      : status === "fallback"
      ? "Live layers unavailable for this image (its host blocks reading the pixels). Showing the saved score and heatmap."
      : status === "error"
      ? `Couldn't check these photos. ${errMsg ?? ""}`
      : null;

  const panel = (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
      {header}

      <div className="rounded-2xl border-2 border-neutral-300 dark:border-neutral-800 bg-real-panel/60 dark:bg-[#1C1814] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
            Inside the <Term k="cnn" />
          </span>
          <HeatLegend />
        </div>

        {status === "error" && (
          <p role="alert" className="mb-3 rounded-lg border-2 border-stamp-red bg-stamp-red/10 p-3 text-sm text-neutral-900 dark:text-neutral-100">
            <strong className="text-stamp-red">The check didn&apos;t run.</strong> {errMsg ?? "Unknown error."}
          </p>
        )}
        {(status === "loading" || status === "running") && (
          <p className="mb-3 flex items-center gap-2 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> {status === "loading" ? "Loading the CNN (19 MB, first time only)…" : "Running both photos through the CNN…"}
          </p>
        )}
        <div ref={railRef} className="flex items-start gap-1 sm:gap-2 overflow-x-auto pb-2 lg:justify-center">
          {/* Column 0: the photos */}
          <div ref={(el) => { colRefs.current[0] = el; }} className={colClass(0)}>
            {colTitle("Photos")}
            {(["seller", "customer"] as const).map((who) => {
              const src = who === "seller" ? input?.sellerSrc : input?.customerSrc;
              return (
                <figure key={who} className="relative h-24 w-24">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={who === "seller" ? "Seller listing photo" : "Customer photo"}
                      className="h-24 w-24 rounded-md object-cover bg-white border border-neutral-300 dark:border-neutral-700" />
                  ) : (
                    <div className="h-24 w-24 rounded-md border border-dashed border-neutral-400" />
                  )}
                  <span className="absolute inset-0 overflow-hidden rounded-md">{overlay(who)}</span>
                  <figcaption className={`absolute -left-1 top-1 rounded px-1 font-mono text-[9px] font-bold uppercase text-white ${
                    who === "seller" ? "bg-neutral-800" : "bg-stamp-red"
                  }`}>
                    {who === "seller" ? "Listing" : "Customer"}
                  </figcaption>
                </figure>
              );
            })}
          </div>
          {arrow(1)}
          {layerCol(0, "Layer 1 edges & colors")}
          {arrow(2)}
          {layerCol(1, "Layer 2 textures")}
          {arrow(3)}
          {layerCol(2, "Layer 3 shapes")}
          {arrow(4)}

          {/* Column 4: 1,280 numbers */}
          <div ref={(el) => { colRefs.current[4] = el; }} className={colClass(4)}>
            {colTitle("1,280 numbers")}
            {[embS, embC].map((e, i) => (
              <div key={i} className="h-24 flex items-center">
                {e ? (
                  <Heat data={e} w={40} h={32} className="w-20 h-16 rounded-sm" label="Photo fingerprint: 1,280 numbers" />
                ) : (
                  <div className="w-20 h-16 rounded-sm border border-dashed border-neutral-400/60 dark:border-neutral-600" />
                )}
              </div>
            ))}
          </div>
          {arrow(5)}

          {/* Column 5: compare */}
          <div ref={(el) => { colRefs.current[5] = el; }} className={colClass(5)}>
            {colTitle("Compare")}
            <div className="h-[200px] flex flex-col items-center justify-center gap-1">
              {embDiff ? (
                <Heat data={embDiff} w={40} h={32} className="w-20 h-16 rounded-sm" label="Where the two fingerprints differ" />
              ) : (
                <div className="w-20 h-16 rounded-sm border border-dashed border-neutral-400/60 dark:border-neutral-600" />
              )}
              <span className="font-mono text-[9px] uppercase text-neutral-500">difference</span>
            </div>
          </div>
          {arrow(6)}

          {/* Column 6: the answer */}
          <div ref={(el) => { colRefs.current[6] = el; }} className={colClass(6)}>
            {colTitle("Answer")}
            <div className="h-[200px] w-32 flex flex-col justify-center gap-2 font-mono text-[11px]">
              {score !== undefined ? (
                <>
                  <span className={`font-heading text-4xl font-bold leading-none ${score >= 50 ? "text-stamp-red" : "text-stamp-teal"}`}>
                    {Math.round(score)}
                    <span className="text-sm text-neutral-500">/100</span>
                  </span>
                  <span className="text-neutral-600 dark:text-neutral-300">looks worse score</span>
                  {[
                    ["Match", 100 - Math.round(score), "bg-stamp-teal"],
                    ["Looks worse", Math.round(score), "bg-stamp-red"],
                  ].map(([name, v, color]) => (
                    <div key={name as string}>
                      <div className="flex justify-between text-[10px]">
                        <span>{name}</span>
                        <span>{v}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-800">
                        <div className={`h-2 rounded-full ${color} transition-all duration-700`} style={{ width: `${v}%` }} />
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <span className="text-neutral-500">…</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Caption for the current step */}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-start">
        <div className="space-y-2 min-h-[7rem]" aria-live="polite">
          <p className="font-mono text-[10px] uppercase tracking-widest text-stamp-red">
            Step {step + 1} of {N_STEPS}
          </p>
          <h3 className="font-heading text-2xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">
            {text.title}
          </h3>
          {text.body && <p className="max-w-2xl text-neutral-700 dark:text-neutral-300">{text.body}</p>}
          {step >= 6 && score !== undefined && (
            <div className="max-w-xl">
              <ResultCard score={score} humanLabel={input?.humanLabel} compact={step === 7} />
            </div>
          )}
          {mode === "class" && (
            <div className="max-w-2xl pt-1">
              <ClassCard c={CNN_STEP_CONCEPTS[step]} />
            </div>
          )}
          {statusLine && (
            <p className="flex items-center gap-2 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {(status === "loading" || status === "running") && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {statusLine}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Previous step"
            className="rounded-full border-2 border-neutral-300 dark:border-neutral-700 p-2 disabled:opacity-30 hover:border-stamp-red">
            <ChevronLeft className="h-4 w-4" />
          </button>
          {!scrollDriven && (
            <button type="button" onClick={() => { setStep(0); setPlaying(true); }} aria-label="Play from the start"
              className="rounded-full border-2 border-neutral-300 dark:border-neutral-700 p-2 hover:border-stamp-red">
              <Play className="h-4 w-4" />
            </button>
          )}
          <button type="button" onClick={() => goTo(step + 1)} disabled={step === N_STEPS - 1} aria-label="Next step"
            className={`inline-flex items-center gap-1 rounded-full border-2 p-2 disabled:opacity-30 ${
              mode === "class" ? "border-stamp-red bg-stamp-red px-4 font-mono text-xs font-bold uppercase text-white" : "border-neutral-300 dark:border-neutral-700 hover:border-stamp-red"
            }`}>
            {mode === "class" && "Next"}
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="flex gap-1 ml-1" aria-hidden="true">
            {Array.from({ length: N_STEPS }).map((_, i) => (
              <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= step ? "bg-stamp-red" : "bg-neutral-300 dark:bg-neutral-700"}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (!scrollDriven) return <section className="py-6">{panel}</section>;

  return (
    <section ref={wrapRef} className="relative" style={{ height: `${N_STEPS * 70}vh` }}>
      <div className="sticky top-16 flex min-h-[calc(100vh-4rem)] flex-col justify-center py-4">{panel}</div>
    </section>
  );
}
