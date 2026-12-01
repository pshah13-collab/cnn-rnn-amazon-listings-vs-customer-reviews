"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { Term } from "@/components/Term";
import { ResultCard } from "@/components/story/ResultCard";
import { heatRGB } from "@/lib/story";
import { loadImageForModel } from "@/lib/inference";
import type { ProductPair } from "@/lib/types";
import {
  ConvViz, DigitCnnViz, FlattenViz, KERNEL, NetworkViz, NeuronViz, PoolViz, SiameseViz, TransferViz, type ConvData,
} from "./Chapters";

const N = 8;
const SIDE = 32; // the photo is shrunk to 32x32 for the live convolution

/* ---------- the real convolution (chapter 4) and its pooled summary (chapter 5) ---------- */

function drawSample(ctx: CanvasRenderingContext2D) {
  // Built-in fallback when a photo's host blocks reading pixels: a simple phone case.
  ctx.fillStyle = "#EFE9DC";
  ctx.fillRect(0, 0, SIDE, SIDE);
  ctx.fillStyle = "#3E4A5C";
  ctx.beginPath();
  ctx.roundRect(9, 3, 14, 26, 3);
  ctx.fill();
  ctx.fillStyle = "#C9A27A";
  ctx.beginPath();
  ctx.arc(13.5, 8, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#D6453D";
  ctx.fillRect(9, 17, 14, 3);
}

function convolve(ctx: CanvasRenderingContext2D, fromPhoto: boolean): ConvData {
  const px = ctx.getImageData(0, 0, SIDE, SIDE).data; // throws on CORS-tainted canvases
  const gray = new Float32Array(SIDE * SIDE);
  for (let i = 0; i < gray.length; i++) gray[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;

  const m = SIDE - 2;
  const map = new Float32Array(m * m);
  let max = 1e-6;
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      let s = 0;
      for (let k = 0; k < 9; k++) s += KERNEL[k] * gray[(y + Math.floor(k / 3)) * SIDE + x + (k % 3)];
      const v = Math.abs(s);
      map[y * m + x] = v;
      if (v > max) max = v;
    }
  for (let i = 0; i < map.length; i++) map[i] /= max;

  const toUrl = (vals: Float32Array, side: number, color: boolean) => {
    const c = document.createElement("canvas");
    c.width = side;
    c.height = side;
    const g = c.getContext("2d")!;
    const img = g.createImageData(side, side);
    vals.forEach((v, i) => {
      const [r, gg, b] = color ? heatRGB(v) : [v * 255, v * 255, v * 255];
      img.data.set([r, gg, b, 255], i * 4);
    });
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  };

  // 8x8 summary of the feature map (average of each block), rescaled to 0..1 for the pooling chapter
  const pooled: number[] = [];
  for (let by = 0; by < 8; by++)
    for (let bx = 0; bx < 8; bx++) {
      const y0 = Math.floor((by * m) / 8), y1 = Math.floor(((by + 1) * m) / 8);
      const x0 = Math.floor((bx * m) / 8), x1 = Math.floor(((bx + 1) * m) / 8);
      let s = 0, n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += map[y * m + x]; n++; }
      pooled.push(n ? s / n : 0);
    }
  const pmax = Math.max(...pooled, 1e-6);

  return {
    grayUrl: toUrl(gray, SIDE, false),
    mapUrl: toUrl(map, m, true),
    n: SIDE,
    pooled8: pooled.map((v) => v / pmax),
    fromPhoto,
  };
}

function useConv(src?: string): ConvData | null {
  const [conv, setConv] = useState<ConvData | null>(null);
  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = SIDE;
    c.height = SIDE;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    drawSample(ctx);
    setConv(convolve(ctx, false));
    if (!src) return;
    let cancelled = false;
    loadImageForModel(src)
      .then((img) => {
        if (cancelled) return;
        const s = Math.max(SIDE / img.width, SIDE / img.height);
        ctx.clearRect(0, 0, SIDE, SIDE);
        ctx.drawImage(img, (SIDE - img.width * s) / 2, (SIDE - img.height * s) / 2, img.width * s, img.height * s);
        setConv(convolve(ctx, true));
      })
      .catch(() => { /* keep the sample image */ });
    return () => { cancelled = true; };
  }, [src]);
  return conv;
}

/* ---------- component ---------- */

interface Props {
  pair: ProductPair | null; // the featured pair from products_sample.json
  finalPairs: number; // pipeline_stats.labeling.final_pairs
  inputSize: number; // pipeline_stats.cnn.input_size
  embeddingDim: number; // pipeline_stats.cnn.embedding_dim
  backbone: string; // pipeline_stats.cnn.backbone
  onTry: () => void;
}

export function LearnCnnStory({ pair, finalPairs, inputSize, embeddingDim, backbone, onTry }: Props) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setStep(Math.min(N - 1, Math.max(0, Math.floor(p * N)))));

  const conv = useConv(pair?.customer_images[0]);

  const stripes = useMemo(() => {
    const take = (g?: number[][]) => {
      const flat = (g ?? []).flat();
      if (!flat.length) return Array.from({ length: 24 }, () => 0.5);
      return Array.from({ length: 24 }, (_, i) => flat[Math.floor((i * flat.length) / 24)]);
    };
    return { listing: take(pair?.gradcam.seller), customer: take(pair?.gradcam.customer) };
  }, [pair]);

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((i + 0.5) / N) * scrollable, behavior: reduce ? "auto" : "smooth" });
  };

  const CHAPTERS: { title: string; body: ReactNode; viz: ReactNode }[] = [
    {
      title: "One neuron",
      body: <>Each input is multiplied by a <Term k="weights">weight</Term> and added up with a bias. An <Term k="activation" /> then decides how strongly the <Term k="neuron" /> fires.</>,
      viz: <NeuronViz reduce={reduce} />,
    },
    {
      title: "A neural network",
      body: <>Stack neurons into layers and numbers flow left to right. In training, the error flows back and nudges every weight.</>,
      viz: <NetworkViz reduce={reduce} />,
    },
    {
      title: "Why images break it",
      body: <>Flattened, one photo becomes a huge column, and every neuron needs a weight for each number. Worse, it forgets which pixels sit next to each other.</>,
      viz: <FlattenViz reduce={reduce} imageUrl={pair?.customer_images[0]} inputSize={inputSize} />,
    },
    {
      title: "Convolution",
      body: <>A small filter slides over the image looking for one pattern, here edges. The result is a <Term k="fmap" />.</>,
      viz: conv ? <ConvViz reduce={reduce} conv={conv} /> : null,
    },
    {
      title: "Pooling",
      body: <><Term k="pooling" /> keeps the strongest value in each 2×2 patch. Smaller and smaller, but deeper and deeper: fewer numbers, same meaning.</>,
      viz: conv ? <PoolViz reduce={reduce} values={conv.pooled8} /> : null,
    },
    {
      title: "A simple CNN",
      body: <>Put it together: <Term k="convolution" />, pooling, again, then a regular network on top. This <Term k="cnn" /> reads handwritten digits.</>,
      viz: <DigitCnnViz reduce={reduce} />,
    },
    {
      title: "Transfer learning",
      body: <>With only {finalPairs.toLocaleString()} labeled pairs, start from a network that already knows how to see. Freeze most of it, then fine-tune the top (<Term k="transfer" />).</>,
      viz: <TransferViz reduce={reduce} finalPairs={finalPairs} backbone={backbone} />,
    },
    {
      title: "This project's model",
      body: <>The same network reads both photos (<Term k="siamese" />), turning each into numbers (an <Term k="embedding" />). Comparing them gives the looks worse score.</>,
      viz: <SiameseViz reduce={reduce} sellerUrl={pair?.seller_images[0]} customerUrl={pair?.customer_images[0]} embeddingDim={embeddingDim} stripes={stripes} />,
    },
  ];
  const ch = CHAPTERS[step];

  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} style={{ height: `${N * 75 + 25}vh` }} className="relative">
        <div className="sticky top-16 flex h-[calc(100svh-4rem)] items-center px-4 sm:px-6">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-4 pr-6 sm:pr-10 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
            {/* Visual */}
            <div className="relative aspect-[600/340] w-full overflow-hidden rounded-3xl border-2 border-neutral-300 dark:border-neutral-800 bg-white/80 dark:bg-[#1C1814] p-2 sm:p-4">
              <AnimatePresence mode="wait">
                <motion.div key={step} className="h-full w-full"
                  initial={reduce ? false : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 1.02 }} transition={{ duration: 0.3 }}>
                  {ch.viz}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Caption */}
            <div className="space-y-3" aria-live="polite">
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-stamp-red">
                From one neuron to this model · {step + 1}/{N}
              </p>
              <AnimatePresence mode="wait">
                <motion.div key={step} className="space-y-3"
                  initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}>
                  <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">{ch.title}</h2>
                  <p className="text-base sm:text-lg text-neutral-700 dark:text-neutral-300">{ch.body}</p>
                  {step === N - 1 && pair && (
                    <div className="space-y-3">
                      <ResultCard score={pair.photo_gap_score} humanLabel={pair.human_label} compact />
                      <button type="button" onClick={onTry}
                        className="inline-flex items-center gap-2 rounded-full bg-stamp-red px-6 py-3 font-mono text-sm font-bold uppercase text-white hover:bg-stamp-red-dark">
                        Try it with your photos <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
              {step < N - 1 && (
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-neutral-500">
                  Keep scrolling <ArrowDown className="h-3.5 w-3.5 animate-bounce motion-reduce:animate-none" />
                </p>
              )}
            </div>
          </div>

          {/* Progress dots */}
          <nav aria-label="Chapters" className="absolute right-1.5 sm:right-4 top-1/2 flex -translate-y-1/2 flex-col gap-2.5">
            {CHAPTERS.map((c, i) => (
              <button key={c.title} type="button" onClick={() => goTo(i)} aria-label={`Chapter ${i + 1}: ${c.title}`}
                aria-current={step === i ? "step" : undefined} title={c.title}
                className="group flex h-5 w-5 items-center justify-center">
                <span className={`block rounded-full transition-all ${step === i ? "h-3.5 w-3.5 bg-stamp-red" : "h-2.5 w-2.5 bg-neutral-400 group-hover:bg-stamp-red dark:bg-neutral-600"}`} />
              </button>
            ))}
          </nav>
        </div>
      </div>
    </MotionConfig>
  );
}
