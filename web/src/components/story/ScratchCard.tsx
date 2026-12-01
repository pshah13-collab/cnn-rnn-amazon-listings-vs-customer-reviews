"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

interface ScratchCardProps {
  sellerSrc: string;
  customerSrc: string;
  score: number; // 0-100 looks worse score
  humanLabel?: "match" | "looks_worse";
  onRevealed?: () => void;
}

const GRID = 16; // the card is split into 16x16 cells to measure how much has been scratched
const REVEAL_AT = 0.45;

/** The listing photo sits on top like a scratch-off ticket; scratching uncovers the customer's photo. */
export function ScratchCard({ sellerSrc, customerSrc, score, humanLabel, onRevealed }: ScratchCardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const cells = useRef<Set<number>>(new Set());
  const [revealed, setRevealed] = useState(false);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);

  // Paint the listing photo onto the canvas (cover-fit), whenever the pair changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    setRevealed(false);
    setStarted(false);
    setReady(false);
    cells.current = new Set();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = wrap.clientWidth;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#EFE9DC";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const img = new Image();
    img.onload = () => {
      const s = Math.max(canvas.width / img.width, canvas.height / img.height);
      const w = img.width * s;
      const h = img.height * s;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      setReady(true);
    };
    img.onerror = () => setReady(true);
    img.src = sellerSrc;
  }, [sellerSrc]);

  const reveal = useCallback(() => {
    setRevealed(true);
    onRevealed?.();
  }, [onRevealed]);

  const scratchTo = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const k = canvas.width / rect.width;
    const x = (clientX - rect.left) * k;
    const y = (clientY - rect.top) * k;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const r = Math.max(22, rect.width * 0.07) * k;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = r * 2;
    ctx.beginPath();
    const from = last.current ?? { x, y };
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
    // mark the cells the brush passed over
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (r / 2)));
    const cell = canvas.width / GRID;
    for (let i = 0; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      for (let gy = Math.floor((py - r) / cell); gy <= Math.floor((py + r) / cell); gy++)
        for (let gx = Math.floor((px - r) / cell); gx <= Math.floor((px + r) / cell); gx++)
          if (gx >= 0 && gy >= 0 && gx < GRID && gy < GRID) cells.current.add(gy * GRID + gx);
    }
    last.current = { x, y };
    if (!started) setStarted(true);
    if (cells.current.size / (GRID * GRID) >= REVEAL_AT) reveal();
  };

  const s = Math.max(0, Math.min(100, Math.round(score)));
  const worse = s >= 50;
  const agrees = humanLabel ? worse === (humanLabel === "looks_worse") : null;

  return (
    <div className="space-y-3">
      <div ref={wrapRef} className="relative aspect-square w-full select-none overflow-hidden rounded-3xl border-4 border-white dark:border-neutral-800 shadow-polaroid dark:shadow-polaroid-dark bg-white">
        {/* What the customer got (underneath) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={customerSrc} alt="What a customer actually received" className="absolute inset-0 h-full w-full object-cover" draggable={false} />

        {/* The listing photo (on top, scratchable) */}
        <canvas
          ref={canvasRef}
          aria-label="Listing photo. Scratch it to reveal the customer's photo."
          className={`absolute inset-0 h-full w-full cursor-crosshair touch-none transition-opacity duration-700 ${revealed ? "opacity-0 pointer-events-none" : "opacity-100"}`}
          onPointerDown={(e) => {
            drawing.current = true;
            last.current = null;
            (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
            scratchTo(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => drawing.current && scratchTo(e.clientX, e.clientY)}
          onPointerUp={() => {
            drawing.current = false;
            last.current = null;
          }}
          onPointerCancel={() => {
            drawing.current = false;
            last.current = null;
          }}
        />

        <span className={`absolute left-3 top-3 rounded-md px-2 py-1 font-mono text-[11px] font-bold uppercase text-white ${revealed ? "bg-stamp-red" : "bg-neutral-900/80"}`}>
          {revealed ? "What arrived" : "The listing"}
        </span>

        {ready && !started && !revealed && (
          <span className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto flex w-max items-center gap-2 rounded-full bg-neutral-900/85 px-4 py-2 font-mono text-xs font-bold uppercase text-white animate-pulse">
            <Sparkles className="h-4 w-4" /> Scratch to see what arrived
          </span>
        )}

        {revealed && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className={`animate-thunk rounded-md border-4 border-double px-4 py-2 text-center font-heading uppercase shadow-lg backdrop-blur-sm ${
              worse ? "border-stamp-red bg-white/85 text-stamp-red" : "border-stamp-teal bg-white/85 text-stamp-teal"
            }`} style={{ transform: "rotate(-6deg)" }}>
              <p className="text-3xl sm:text-4xl font-black tracking-widest">{worse ? "Looks worse" : "Matches"}</p>
              <p className="font-mono text-xs font-bold">AI is {worse ? s : 100 - s}% sure</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex min-h-[1.5rem] flex-wrap items-center justify-between gap-2 text-sm">
        {revealed ? (
          <p className="text-neutral-700 dark:text-neutral-300">
            {agrees === null
              ? null
              : agrees
              ? <>A person who checked this pair agreed ✓</>
              : <>A person who checked this pair disagreed: even AI gets fooled ✗</>}
          </p>
        ) : (
          <button type="button" onClick={reveal} className="font-mono text-xs uppercase underline underline-offset-4 hover:text-stamp-red">
            Reveal it for me
          </button>
        )}
      </div>
    </div>
  );
}
