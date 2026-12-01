"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ImagePlus, Play, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { CnnStory } from "@/components/story/CnnStory";
import { WhereItLooked } from "@/components/story/WhereItLooked";
import { PairPicker } from "@/components/story/PairPicker";
import { CLASS_VS_PROJECT } from "@/lib/classConcepts";
import { Term } from "@/components/Term";
import { getPipelineStats, getProductsSample } from "@/lib/data";
import { LearnCnnStory } from "@/components/story/learn/LearnCnnStory";
import { flatten, pairToStoryInput, type StoryInput } from "@/lib/story";
import type { CnnFullResult } from "@/lib/inference";
import type { PipelineStats, ProductPair } from "@/lib/types";

function UploadBox({ label, src, onFile }: { label: string; src: string | null; onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <button type="button" onClick={() => ref.current?.click()}
      className="group relative aspect-square w-full max-w-[220px] overflow-hidden rounded-2xl border-2 border-dashed border-neutral-400 dark:border-neutral-600 bg-white/60 dark:bg-[#1C1814] hover:border-stamp-red focus:outline-none focus-visible:ring-2 focus-visible:ring-stamp-red">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
          <ImagePlus className="h-8 w-8 text-neutral-400 group-hover:text-stamp-red" />
          <span className="font-mono text-xs uppercase text-neutral-600 dark:text-neutral-300">{label}</span>
          <span className="text-[11px] text-neutral-500">tap to upload</span>
        </span>
      )}
      {src && (
        <span className="absolute bottom-0 inset-x-0 bg-black/60 py-1 font-mono text-[10px] uppercase text-white">{label} · change</span>
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
    </button>
  );
}

export default function TryItPage() {
  const [pairs, setPairs] = useState<ProductPair[]>([]);
  const [featured, setFeatured] = useState<ProductPair | null>(null);
  const [stats, setStats] = useState<PipelineStats | null>(null);
  const liveDemoRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<ProductPair | null>(null);
  const [sellerSrc, setSellerSrc] = useState<string | null>(null);
  const [customerSrc, setCustomerSrc] = useState<string | null>(null);
  const [input, setInput] = useState<StoryInput | null>(null);
  const [live, setLive] = useState<{ key: string; result: CnnFullResult } | null>(null);
  const uploads = useRef<string[]>([]);

  useEffect(() => {
    getProductsSample()
      .then((d) => {
        setPairs(d.products);
        const feat = d.products.find((p) => p.featured) ?? d.products[0];
        setFeatured(feat ?? null);
        if (feat) choose(feat);
      })
      .catch((e) => console.error("Could not load examples", e));
    getPipelineStats().then(setStats).catch((e) => console.error("Could not load stats", e));
    const created = uploads.current;
    return () => created.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function choose(p: ProductPair) {
    setSelected(p);
    setSellerSrc(p.seller_images[0]);
    setCustomerSrc(p.customer_images[0]);
    setInput(pairToStoryInput(p));
  }

  function onFile(which: "seller" | "customer", f: File) {
    const url = URL.createObjectURL(f);
    uploads.current.push(url);
    const nextSeller = which === "seller" ? url : sellerSrc;
    const nextCustomer = which === "customer" ? url : customerSrc;
    const otherIsUpload = (which === "seller" ? nextCustomer : nextSeller)?.startsWith("blob:");
    setSelected(null);
    setSellerSrc(nextSeller);
    setCustomerSrc(nextCustomer);
    // Both photos uploaded: run the CNN right away
    if (otherIsUpload && nextSeller && nextCustomer) {
      setInput({ key: `upload-${Date.now()}`, sellerSrc: nextSeller, customerSrc: nextCustomer });
    }
  }

  const canRun = !!sellerSrc && !!customerSrc && !selected;

  return (
    <div className="bg-paper-grain">
      {stats && (
        <LearnCnnStory pair={featured} finalPairs={stats.labeling.final_pairs} inputSize={stats.cnn.input_size}
          embeddingDim={stats.cnn.embedding_dim} backbone={stats.cnn.backbone}
          onTry={() => liveDemoRef.current?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start",
          })} />
      )}

      <section id="live-demo" ref={liveDemoRef} className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 space-y-6 scroll-mt-16">
        <div className="space-y-2">
          <h1 className="font-heading text-4xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Try it</h1>
          <p className="text-neutral-700 dark:text-neutral-300">
            Give the <Term k="cnn" /> a listing photo and a customer photo. It tells you if the real thing looks worse.
          </p>
          <p className="flex items-center gap-1.5 font-mono text-[11px] text-stamp-teal">
            <ShieldCheck className="h-4 w-4" /> Your photos never leave your browser. The models run on your device.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <UploadBox label="Listing photo" src={sellerSrc} onFile={(f) => onFile("seller", f)} />
          <UploadBox label="Customer photo" src={customerSrc} onFile={(f) => onFile("customer", f)} />
          <button type="button" disabled={!canRun}
            onClick={() => sellerSrc && customerSrc && setInput({ key: `upload-${Date.now()}`, sellerSrc, customerSrc })}
            className="inline-flex items-center gap-2 rounded-full bg-stamp-red px-6 py-3 font-mono text-sm font-bold uppercase text-white disabled:opacity-40 hover:bg-stamp-red-dark">
            <Play className="h-4 w-4" /> Check my photos
          </button>
        </div>

        <PairPicker pairs={pairs} selectedId={selected?.pair_id} onSelect={choose} label="…or pick a real pair" />
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        <details className="group rounded-2xl border-2 border-dashed border-[#C9A27A] bg-[#C9A27A]/10">
          <summary className="cursor-pointer list-none p-4 font-mono text-xs font-bold uppercase tracking-widest text-[#8A6A45] dark:text-[#C9A27A]">
            A basic CNN vs. the one in this project <span className="group-open:hidden">(show)</span>
          </summary>
          <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
            {[
              ["CNN (handwritten digits)", CLASS_VS_PROJECT.classModel],
              ["This project (product photos)", CLASS_VS_PROJECT.projectModel],
            ].map(([title, rows]) => (
              <div key={title as string} className="space-y-1.5">
                <p className="font-heading text-lg font-bold uppercase text-neutral-900 dark:text-white">{title as string}</p>
                <ol className="space-y-1">
                  {(rows as string[]).map((r, i) => (
                    <li key={i} className="flex gap-2 text-sm text-neutral-800 dark:text-neutral-200">
                      <span className="font-mono text-xs text-stamp-red">{i + 1}</span> {r}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            <p className="sm:col-span-2 font-mono text-[10px] text-neutral-500">Same building blocks, bigger scale.</p>
          </div>
        </details>
      </section>

      <CnnStory input={input} mode="class" onResult={(r, key) => setLive(r ? { key: key ?? "", result: r } : null)} />

      {selected ? (
        <WhereItLooked kind="gradcam" resetKey={`pair-${selected.pair_id}`}
          sellerSrc={selected.seller_images[0]} customerSrc={selected.customer_images[0]}
          seller={flatten(selected.gradcam.seller)} customer={flatten(selected.gradcam.customer)}
          score={selected.photo_gap_score} />
      ) : input && live && live.key === input.key ? (
        // Uploads: no precomputed Grad-CAM, so show the live difference map on both photos
        <WhereItLooked kind="diff" resetKey={live.key}
          sellerSrc={input.sellerSrc} customerSrc={input.customerSrc}
          seller={live.result.diffMap} customer={live.result.diffMap} score={live.result.score} />
      ) : null}

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <Link href="/reviews"
          className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-neutral-900 dark:border-neutral-200 p-6 transition-colors hover:border-stamp-red">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-stamp-red">Next: the words</p>
            <p className="font-heading text-2xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Watch the RNN read a review</p>
          </div>
          <ArrowRight className="h-6 w-6 text-stamp-red transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
