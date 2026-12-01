"use client";

import { useEffect, useState } from "react";
import { AskTheData } from "@/components/explore/AskTheData";
import { FilterExplorer } from "@/components/explore/FilterExplorer";
import { TechnicalDetails } from "@/components/explore/TechnicalDetails";
import { PlaceholderBadge } from "@/components/theme/PlaceholderBadge";
import { getEmbeddingMap, getFindings, getModelResults, getPipelineStats, getProductsSample } from "@/lib/data";
import { useIsDark } from "@/lib/explore";
import type { EmbeddingMapData, FindingsData, ModelResultsData, PipelineStats, ProductPair } from "@/lib/types";

export default function ExplorePage() {
  const [f, setF] = useState<FindingsData | null>(null);
  const [m, setM] = useState<ModelResultsData | null>(null);
  const [e, setE] = useState<EmbeddingMapData | null>(null);
  const [s, setS] = useState<PipelineStats | null>(null);
  const [pairs, setPairs] = useState<ProductPair[]>([]);
  const [placeholder, setPlaceholder] = useState(false);
  const dark = useIsDark();

  useEffect(() => {
    Promise.all([getFindings(), getModelResults(), getEmbeddingMap(), getPipelineStats(), getProductsSample()])
      .then(([a, b, c, d, p]) => {
        setF(a);
        setM(b);
        setE(c);
        setS(d);
        setPairs(p.products);
        setPlaceholder([a, b, c, d, p].some((x) => x.placeholder));
      })
      .catch((err) => console.error("Could not load data", err));
  }, []);

  if (!f || !m || !e || !s) {
    return <p className="p-10 text-center font-mono text-sm text-neutral-500">Loading…</p>;
  }

  return (
    <div className="bg-paper-grain">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <header className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-stamp-red">Explore</p>
          <h1 className="font-heading text-4xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Ask the data</h1>
          <p className="text-neutral-700 dark:text-neutral-300">Pick a question. Every answer is computed from the real results.</p>
          <PlaceholderBadge placeholder={placeholder} />
        </header>

        <AskTheData f={f} pairs={pairs} dark={dark} />

        <div className="space-y-2">
          <h2 className="font-heading text-3xl font-bold uppercase tracking-wide text-neutral-900 dark:text-white">Filter it yourself</h2>
          <FilterExplorer f={f} e={e} pairs={pairs} dark={dark} />
        </div>

        <TechnicalDetails f={f} m={m} s={s} />

        <p className="font-mono text-[10px] text-neutral-500">
          {f.note ? `${f.note} ` : ""}Photos: Amazon Reviews 2023 (McAuley Lab, UCSD).
        </p>
      </div>
    </div>
  );
}
