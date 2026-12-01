"use client";

import { useEffect, useState } from "react";
import { heatRGB } from "./story";

/**
 * One fixed color per product type, used everywhere on /explore.
 * Validated with the dataviz palette checker (lightness, chroma, color-blind separation, contrast)
 * on the light surface and, with its own steps, on the dark surface.
 */
export const TYPE_ORDER = ["Chargers", "Phone cases", "Earbuds", "Smartwatch bands"];
const LIGHT: Record<string, string> = {
  Chargers: "#2A9D8F",
  "Phone cases": "#D6453D",
  Earbuds: "#3E63B8",
  "Smartwatch bands": "#C9A23A",
};
const DARK: Record<string, string> = {
  Chargers: "#2A9D8F",
  "Phone cases": "#E0564E",
  Earbuds: "#6487DD",
  "Smartwatch bands": "#B08A2A",
};
const FALLBACK = "#786F63";

export function typeColor(category: string, dark: boolean): string {
  return (dark ? DARK : LIGHT)[category] ?? FALLBACK;
}

/** Tracks the site's `dark` class on <html> (set by the theme toggle). */
export function useIsDark(): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const update = () => setDark(el.classList.contains("dark"));
    update();
    const obs = new MutationObserver(update);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

/** Background + readable text for a 0-100 looks worse score on the site's blue -> red scale. */
export function scoreBadge(score: number): { background: string; color: string } {
  const [r, g, b] = heatRGB(score / 100);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return { background: `rgb(${r},${g},${b})`, color: lum > 0.6 ? "#2B2620" : "#FFFFFF" };
}

/** Parse band labels from findings.json ("Under $10", "$10-20", "$40+") into [min, max) ranges. */
export function bandRange(band: string): [number, number] {
  const nums = (band.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  if (/under/i.test(band)) return [0, nums[0] ?? Infinity];
  if (band.includes("+")) return [nums[0] ?? 0, Infinity];
  return [nums[0] ?? 0, nums[1] ?? Infinity];
}

export function inBand(price: number | null | undefined, band: string): boolean {
  if (price === null || price === undefined || !(price > 0)) return false;
  const [lo, hi] = bandRange(band);
  return price >= lo && price < hi;
}

/** Plural-safe lowercase type name for sentences ("phone cases"). */
export const lower = (s: string) => s.toLowerCase();
