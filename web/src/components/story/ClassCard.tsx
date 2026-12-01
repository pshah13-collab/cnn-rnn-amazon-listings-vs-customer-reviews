"use client";

import { Lightbulb } from "lucide-react";
import type { ClassConcept } from "@/lib/classConcepts";

/** "Key idea" card: the deep learning concept + where it shows up in this project. */
export function ClassCard({ c, compact = false }: { c: ClassConcept; compact?: boolean }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-[#C9A27A] bg-[#C9A27A]/10 p-4 space-y-2">
      <p className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#8A6A45] dark:text-[#C9A27A]">
        <Lightbulb className="h-4 w-4" /> Key idea
      </p>
      <p className="font-heading text-lg font-bold uppercase tracking-wide text-neutral-900 dark:text-white">{c.concept}</p>
      <p className="text-sm text-neutral-800 dark:text-neutral-200">{c.classSays}</p>
      <p className="text-sm text-neutral-700 dark:text-neutral-300">
        <strong className="text-stamp-red">In my project:</strong> {c.inProject}
      </p>
      {!compact && c.beyondClass && (
        <p className="text-sm text-neutral-700 dark:text-neutral-300">
          <strong className="text-stamp-teal">Going further:</strong> {c.beyondClass}
        </p>
      )}
    </div>
  );
}
