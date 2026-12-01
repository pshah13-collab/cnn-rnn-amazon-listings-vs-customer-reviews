"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { TERMS, type TermKey } from "@/lib/terms";

/** A word with a dotted underline; hover, tap or focus it for a one-sentence explanation. */
export function Term({ k, children }: { k: TermKey; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const t = TERMS[k];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span
      ref={ref}
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline font-semibold underline decoration-dotted decoration-2 underline-offset-4 decoration-stamp-red/70 cursor-help focus:outline-none focus-visible:ring-2 focus-visible:ring-stamp-red rounded-sm"
      >
        {children ?? t.label}
        <span aria-hidden="true" className="ml-0.5 text-[0.7em] text-stamp-red align-super">
          ⓘ
        </span>
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 w-64 max-w-[80vw] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#26211C] p-3 text-left shadow-xl normal-case tracking-normal"
        >
          <span className="block font-heading text-sm font-bold uppercase tracking-wide text-stamp-red">
            {t.label}
          </span>
          <span className="block mt-1 font-sans text-xs font-normal leading-snug text-neutral-800 dark:text-neutral-200">
            {t.def}
          </span>
        </span>
      )}
    </span>
  );
}
