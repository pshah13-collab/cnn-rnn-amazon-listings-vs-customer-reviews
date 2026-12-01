"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { heatRGB } from "@/lib/story";

/** Every chapter draws into the same 600x340 box so they all scale identically (desktop and 375px). */
export const VB = "0 0 600 340";
const RED = "#D6453D";
const TEAL = "#2A9D8F";
const BLUE = "rgb(59,111,212)";
const KRAFT = "#C9A27A";
const rgb = (v: number) => {
  const [r, g, b] = heatRGB(v);
  return `rgb(${r},${g},${b})`;
};

const svgCls = "h-full w-full text-neutral-800 dark:text-neutral-100";
const label = { fill: "currentColor", fontFamily: "var(--font-mono), monospace", fontSize: 16 } as const;
const small = { ...label, fontSize: 15, opacity: 0.8 } as const;

/** Loop helper: show `segment` [t0, t1] (fractions of `cycle` seconds) of a pulse travelling from a to b. */
function pulse(a: [number, number], b: [number, number], t0: number, t1: number, cycle: number) {
  const times = [0, t0, t0 + 0.005, t1 - 0.005, t1, 1];
  return {
    animate: {
      cx: [a[0], a[0], a[0], b[0], b[0], b[0]],
      cy: [a[1], a[1], a[1], b[1], b[1], b[1]],
      opacity: [0, 0, 1, 1, 0, 0],
    },
    transition: { duration: cycle, repeat: Infinity, times, ease: "linear" as const },
  };
}

/* 1 ---------------------------------------------------------------- */
export function NeuronViz({ reduce }: { reduce: boolean }) {
  const inputs = [
    { y: 80, v: "0.9", w: 0.8 },
    { y: 170, v: "0.2", w: -0.4 },
    { y: 260, v: "0.6", w: 0.5 },
  ];
  const N: [number, number] = [300, 170];
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label="One neuron: three inputs, each multiplied by a weight, summed with a bias, passed through an activation to one output">
      <text x="70" y="28" textAnchor="middle" {...small}>inputs</text>
      <text x="185" y="28" textAnchor="middle" {...small}>× weights</text>
      <text x="300" y="28" textAnchor="middle" {...small}>sum + bias</text>
      <text x="440" y="28" textAnchor="middle" {...small}>activation</text>
      <text x="560" y="28" textAnchor="middle" {...small}>output</text>
      {inputs.map((p, i) => (
        <g key={i}>
          <motion.path d={`M92 ${p.y} L${N[0] - 38} ${N[1]}`} stroke={p.w > 0 ? RED : BLUE} strokeWidth={2 + Math.abs(p.w) * 10}
            strokeLinecap="round" fill="none" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: i * 0.15 }} />
          <text x={175} y={(p.y + N[1]) / 2 - 10} {...label} fontWeight={700}>×{p.w}</text>
          <circle cx="70" cy={p.y} r="22" fill="white" stroke="currentColor" strokeWidth="2.5" />
          <text x="70" y={p.y + 5} textAnchor="middle" {...label} fill="#16161A">{p.v}</text>
          {!reduce && <motion.circle r="6" fill={RED} {...pulse([92, p.y], [N[0] - 38, N[1]], 0.05, 0.45, 2.4)} />}
        </g>
      ))}
      <circle cx={N[0]} cy={N[1]} r="38" fill={KRAFT} stroke="currentColor" strokeWidth="2.5" />
      <text x={N[0]} y={N[1] + 6} textAnchor="middle" {...label} fontSize={18} fontWeight={700} fill="#16161A">Σ + b</text>
      <line x1="338" y1="170" x2="400" y2="170" stroke="currentColor" strokeWidth="2.5" />
      <rect x="400" y="125" width="80" height="90" rx="10" fill="white" stroke="currentColor" strokeWidth="2.5" />
      <path d="M410 195 L440 195 L470 140" stroke={RED} strokeWidth="4" fill="none" strokeLinecap="round" />
      <line x1="480" y1="170" x2="535" y2="170" stroke="currentColor" strokeWidth="2.5" />
      <motion.circle cx="560" cy="170" r="22" fill={RED}
        animate={reduce ? undefined : { scale: [1, 1, 1.25, 1] }} transition={{ duration: 2.4, repeat: Infinity, times: [0, 0.5, 0.6, 0.75] }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }} />
      <text x="560" y="214" textAnchor="middle" {...label} fontWeight={700}>fires</text>
      <text x="300" y="320" textAnchor="middle" {...small}>thicker line = bigger weight · red = pushes up, blue = pushes down</text>
    </svg>
  );
}

/* 2 ---------------------------------------------------------------- */
export function NetworkViz({ reduce }: { reduce: boolean }) {
  const layers = [3, 5, 5, 2];
  const xs = [70, 230, 390, 540];
  const names = ["input", "hidden", "hidden", "output"];
  const pos = layers.map((n, li) => Array.from({ length: n }, (_, i) => [xs[li], 60 + ((i + 0.5) * 230) / n] as [number, number]));
  // a few fixed edges per gap carry the animated pulses
  const picks = [[0, 1], [1, 3], [2, 4], [4, 0]];
  const CYCLE = 5;
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label="A neural network: an input layer, two hidden layers and an output layer. Signals flow forward, then the error flows back during training.">
      {pos.slice(0, -1).map((col, li) =>
        col.flatMap((a, i) => pos[li + 1].map((b, j) => (
          <line key={`${li}-${i}-${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="currentColor" strokeOpacity={0.18} strokeWidth={1.5} />
        ))),
      )}
      {!reduce && pos.slice(0, -1).map((col, li) =>
        picks.map(([i, j], k) => {
          const a = col[i % col.length];
          const b = pos[li + 1][j % pos[li + 1].length];
          const f0 = 0.03 + li * 0.13;
          const b0 = 0.55 + (2 - li) * 0.13;
          return (
            <g key={`p-${li}-${k}`}>
              <motion.circle r="6" fill={TEAL} {...pulse(a, b, f0, f0 + 0.13, CYCLE)} />
              <motion.circle r="5" fill={RED} fillOpacity={0.55} {...pulse(b, a, b0, b0 + 0.13, CYCLE)} />
            </g>
          );
        }),
      )}
      {pos.map((col, li) => col.map(([x, y], i) => (
        <circle key={`${li}-${i}`} cx={x} cy={y} r="15" fill="white" stroke="currentColor" strokeWidth="2.5" />
      )))}
      {names.map((n, i) => <text key={i} x={xs[i]} y="30" textAnchor="middle" {...small}>{n}</text>)}
      <g transform="translate(130 318)">
        <circle cx="0" cy="-5" r="6" fill={TEAL} />
        <text x="12" y="0" {...small}>forward pass</text>
        <circle cx="170" cy="-5" r="6" fill={RED} fillOpacity={0.55} />
        <text x="182" y="0" {...small}>training: error flows back</text>
      </g>
    </svg>
  );
}

/* 3 ---------------------------------------------------------------- */
export function FlattenViz({ reduce, imageUrl, inputSize }: { reduce: boolean; imageUrl?: string; inputSize: number }) {
  const total = inputSize * inputSize * 3;
  const G = 8; // grid drawn over the photo
  const cell = 180 / G;
  const cells = 22;
  // the same three pixels: left/right neighbours stay close, the pixel below ends up far away
  const marks = [3, 4, 17];
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label={`A ${inputSize} by ${inputSize} photo flattened into one column of ${total.toLocaleString()} numbers`}>
      <defs><clipPath id="flat-clip"><rect x="20" y="70" width="180" height="180" rx="8" /></clipPath></defs>
      {imageUrl
        ? <image href={imageUrl} x="20" y="70" width="180" height="180" preserveAspectRatio="xMidYMid slice" clipPath="url(#flat-clip)" />
        : <rect x="20" y="70" width="180" height="180" rx="8" fill={KRAFT} />}
      {Array.from({ length: G - 1 }, (_, i) => (
        <g key={i} stroke="white" strokeOpacity={0.6}>
          <line x1={20 + (i + 1) * cell} y1="70" x2={20 + (i + 1) * cell} y2="250" />
          <line x1="20" y1={70 + (i + 1) * cell} x2="200" y2={70 + (i + 1) * cell} />
        </g>
      ))}
      <rect x={20 + 3 * cell} y={70 + 3 * cell} width={cell} height={cell} fill={RED} fillOpacity={0.85} />
      <rect x={20 + 4 * cell} y={70 + 3 * cell} width={cell} height={cell} fill={RED} fillOpacity={0.85} />
      <rect x={20 + 3 * cell} y={70 + 4 * cell} width={cell} height={cell} fill={BLUE} fillOpacity={0.85} />
      <text x="110" y="275" textAnchor="middle" {...small}>{inputSize}×{inputSize} photo, 3 colors</text>

      <text x="245" y="165" textAnchor="middle" {...label} fontSize={24}>→</text>
      {Array.from({ length: cells }, (_, i) => {
        const y = 22 + i * 13;
        const gap = i === 9 || i === 10;
        return gap ? (
          i === 9 ? <text key={i} x="290" y={y + 18} textAnchor="middle" {...label}>⋮</text> : null
        ) : (
          <motion.rect key={i} x="280" y={y} width="20" height="10" rx="2"
            fill={i === marks[0] || i === marks[1] ? RED : i === marks[2] ? BLUE : "currentColor"}
            fillOpacity={marks.includes(i) ? 0.9 : 0.25}
            initial={{ opacity: reduce ? 1 : 0, x: reduce ? 0 : -30 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: reduce ? 0 : i * 0.04, duration: 0.25 }} />
        );
      })}
      {Array.from({ length: 6 }, (_, j) => (
        <g key={j}>
          {[30, 90, 160, 230, 300].map((y) => (
            <motion.line key={y} x1="300" y1={y} x2="470" y2={60 + j * 44} stroke="currentColor" strokeOpacity={0.15}
              initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ delay: reduce ? 0 : 0.9, duration: 0.6 }} />
          ))}
          <circle cx="480" cy={60 + j * 44} r="11" fill="white" stroke="currentColor" strokeWidth="2" />
        </g>
      ))}
      <text x="420" y="28" textAnchor="middle" {...label} fontSize={22} fontWeight={700} fill={RED}>{total.toLocaleString()}</text>
      <text x="420" y="48" textAnchor="middle" {...small}>numbers ({inputSize}×{inputSize}×3)</text>
      <text x="300" y="322" textAnchor="middle" {...small}>red: next-door pixels · blue: pixel below, now far away</text>
    </svg>
  );
}

/* 4 ---------------------------------------------------------------- */
export interface ConvData {
  grayUrl: string;
  mapUrl: string;
  n: number; // input side (map side = n - 2)
  pooled8: number[]; // 8x8 summary of the feature map, 0..1
  fromPhoto: boolean;
}
export const KERNEL = [-1, -1, -1, -1, 8, -1, -1, -1, -1];

export function ConvViz({ reduce, conv }: { reduce: boolean; conv: ConvData }) {
  const m = conv.n - 2;
  const total = m * m;
  const [idx, setIdx] = useState(reduce ? total : 0);
  useEffect(() => {
    if (reduce) {
      setIdx(total);
      return;
    }
    let raf = 0;
    let start = performance.now();
    const RUN = 5000;
    const HOLD = 1500;
    const tick = (now: number) => {
      const t = now - start;
      if (t > RUN + HOLD) start = now;
      setIdx(Math.min(total, Math.floor((Math.min(t, RUN) / RUN) * total)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce, total]);

  const S = 220;
  const ci = S / conv.n;
  const co = S / m;
  const row = Math.floor(Math.min(idx, total - 1) / m);
  const col = Math.min(idx, total - 1) % m;
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label="A 3 by 3 edge filter sliding over the photo; the matching feature map fills in next to it">
      <defs>
        <clipPath id="conv-reveal">
          <rect x="360" y="70" width={S} height={row * co} />
          <rect x="360" y={70 + row * co} width={(col + 1) * co} height={co} />
        </clipPath>
      </defs>
      <text x="130" y="55" textAnchor="middle" {...small}>{conv.fromPhoto ? "customer photo" : "sample image"} ({conv.n}×{conv.n})</text>
      <image href={conv.grayUrl} x="20" y="70" width={S} height={S} style={{ imageRendering: "pixelated" }} preserveAspectRatio="none" />
      <rect x={20 + col * ci} y={70 + row * ci} width={ci * 3} height={ci * 3} fill={RED} fillOpacity={0.25} stroke={RED} strokeWidth="2.5" />

      <g transform="translate(262 120)">
        {KERNEL.map((k, i) => (
          <g key={i}>
            <rect x={(i % 3) * 26} y={Math.floor(i / 3) * 26} width="24" height="24" rx="3" fill={k > 0 ? RED : "white"} stroke="currentColor" strokeWidth="1.5" />
            <text x={(i % 3) * 26 + 12} y={Math.floor(i / 3) * 26 + 17} textAnchor="middle" {...label} fontSize={12} fill={k > 0 ? "white" : "#16161A"}>{k}</text>
          </g>
        ))}
        <text x="38" y="100" textAnchor="middle" {...small}>edge filter</text>
      </g>

      <rect x="360" y="70" width={S} height={S} fill="currentColor" fillOpacity={0.06} />
      <image href={conv.mapUrl} x="360" y="70" width={S} height={S} style={{ imageRendering: "pixelated" }} preserveAspectRatio="none" clipPath="url(#conv-reveal)" />
      {idx < total && <rect x={360 + col * co} y={70 + row * co} width={co} height={co} fill="none" stroke={RED} strokeWidth="2" />}
      <text x="470" y="55" textAnchor="middle" {...small}>feature map ({m}×{m})</text>
      <text x="300" y="320" textAnchor="middle" {...small}>{conv.fromPhoto ? "computed live in your browser" : "sample image (photo can't be read)"} · red = strong edge</text>
    </svg>
  );
}

/* 5 ---------------------------------------------------------------- */
function maxPool(v: number[], n: number) {
  const h = n / 2;
  const out: number[] = [];
  const arg: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < h; x++) {
      const idx = [(2 * y) * n + 2 * x, (2 * y) * n + 2 * x + 1, (2 * y + 1) * n + 2 * x, (2 * y + 1) * n + 2 * x + 1];
      const best = idx.reduce((a, b) => (v[b] > v[a] ? b : a), idx[0]);
      out.push(v[best]);
      arg.push(best);
    }
  return { out, arg };
}

export function PoolViz({ reduce, values }: { reduce: boolean; values: number[] }) {
  const p1 = useMemo(() => maxPool(values, 8), [values]);
  const p2 = useMemo(() => maxPool(p1.out, 4), [p1]);
  const STEPS = 16 + 4 + 4; // 16 windows, 4 windows, then hold
  const [s, setS] = useState(reduce ? STEPS : 0);
  useEffect(() => {
    if (reduce) {
      setS(STEPS);
      return;
    }
    const t = setInterval(() => setS((v) => (v >= STEPS ? 0 : v + 1)), 380);
    return () => clearInterval(t);
  }, [reduce, STEPS]);

  const grid = (vals: number[], n: number, x0: number, y0: number, cell: number, shown: number, hi: number[], best: number | null) =>
    vals.map((v, i) => {
      const x = x0 + (i % n) * cell;
      const y = y0 + Math.floor(i / n) * cell;
      const on = i < shown;
      return (
        <g key={i} opacity={on ? 1 : 0.12}>
          <rect x={x} y={y} width={cell - 2} height={cell - 2} rx="3" fill={rgb(v)}
            stroke={best === i ? "currentColor" : hi.includes(i) ? RED : "none"} strokeWidth={best === i ? 3 : 2} />
          <text x={x + (cell - 2) / 2} y={y + cell / 2 + 4} textAnchor="middle" {...label} fontSize={cell > 30 ? 15 : 12}
            fill={v > 0.75 || v < 0.25 ? "white" : "#16161A"}>{Math.round(v * 9)}</text>
        </g>
      );
    });

  const w1 = s < 16 ? s : -1; // active window in the 8x8
  const w2 = s >= 16 && s < 20 ? s - 16 : -1; // active window in the 4x4
  const block = (w: number, n: number) => {
    if (w < 0) return [];
    const y = Math.floor(w / (n / 2));
    const x = w % (n / 2);
    return [(2 * y) * n + 2 * x, (2 * y) * n + 2 * x + 1, (2 * y + 1) * n + 2 * x, (2 * y + 1) * n + 2 * x + 1];
  };
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label="Max pooling: an 8 by 8 feature map shrinks to 4 by 4, then 2 by 2, keeping the strongest value in each 2 by 2 patch">
      <text x="122" y="40" textAnchor="middle" {...small}>8×8 = 64 numbers</text>
      {grid(values, 8, 18, 60, 26, 64, block(w1, 8), w1 >= 0 ? p1.arg[w1] : null)}
      <text x="250" y="175" textAnchor="middle" {...label} fontSize={22}>→</text>
      <text x="350" y="40" textAnchor="middle" {...small}>4×4 = 16</text>
      {grid(p1.out, 4, 282, 80, 34, Math.min(16, s >= 16 ? 16 : s + (w1 >= 0 ? 1 : 0)), block(w2, 4), w2 >= 0 ? p2.arg[w2] : null)}
      <text x="450" y="175" textAnchor="middle" {...label} fontSize={22}>→</text>
      <text x="530" y="40" textAnchor="middle" {...small}>2×2 = 4</text>
      {grid(p2.out, 2, 486, 110, 44, s >= 20 ? 4 : s >= 16 ? s - 16 + 1 : 0, [], null)}
      <text x="300" y="318" textAnchor="middle" {...small}>each 2×2 patch keeps only its biggest number (outlined)</text>
    </svg>
  );
}

/* 6 ---------------------------------------------------------------- */
export function DigitCnnViz({ reduce }: { reduce: boolean }) {
  const STAGES = 8;
  const [a, setA] = useState(reduce ? STAGES : 0);
  useEffect(() => {
    if (reduce) {
      setA(STAGES);
      return;
    }
    const t = setInterval(() => setA((v) => (v >= STAGES + 2 ? 0 : v + 1)), 550);
    return () => clearInterval(t);
  }, [reduce]);
  const lit = (i: number) => (a >= i ? 1 : 0.2);
  const ring = (i: number) => (a === i ? RED : "currentColor");
  const stack = (x: number, y: number, size: number, n: number, i: number, fill: string) =>
    Array.from({ length: n }, (_, k) => (
      <rect key={k} x={x + k * 4} y={y - k * 4} width={size} height={size} rx="2" fill={fill} stroke={ring(i)} strokeWidth={a === i ? 2.5 : 1.2} />
    ));
  const labels = ["28×28", "conv 16", "14×14", "conv 36", "7×7", "flatten", "128", "0–9"];
  const xs = [42, 116, 190, 252, 316, 370, 432, 520];
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label="A simple digit-reading CNN: 28 by 28 input, convolution with 16 filters, pool to 14 by 14, convolution with 36 filters, pool to 7 by 7, flatten, dense 128, 10 outputs">
      {labels.map((l, i) => (
        <text key={l} x={xs[i]} y="40" textAnchor="middle" {...label} fontSize={15} fontWeight={a === i ? 700 : 400} fill={a === i ? RED : "currentColor"}>{l}</text>
      ))}
      <g opacity={lit(0)}>
        <rect x="10" y="130" width="64" height="64" rx="3" fill="white" stroke={ring(0)} strokeWidth="2" />
        <path d="M24 146 H60 L38 184" stroke="#16161A" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g opacity={lit(1)}>{stack(90, 140, 52, 6, 1, "#F2D49B")}</g>
      <g opacity={lit(2)}>{stack(172, 150, 34, 6, 2, "#F2D49B")}</g>
      <g opacity={lit(3)}>{stack(228, 150, 34, 9, 3, KRAFT)}</g>
      <g opacity={lit(4)}>{stack(300, 158, 22, 9, 4, KRAFT)}</g>
      <g opacity={lit(5)}>
        <rect x="362" y="80" width="16" height="200" rx="3" fill="currentColor" fillOpacity={0.2} stroke={ring(5)} strokeWidth="1.5" />
      </g>
      <g opacity={lit(6)}>
        {Array.from({ length: 7 }, (_, k) => <circle key={k} cx="432" cy={95 + k * 26} r="9" fill="white" stroke={ring(6)} strokeWidth="2" />)}
      </g>
      <g opacity={lit(7)}>
        {Array.from({ length: 10 }, (_, d) => (
          <g key={d}>
            <text x="490" y={84 + d * 21} {...label} fontSize={13}>{d}</text>
            <rect x="504" y={73 + d * 21} width={d === 7 ? 80 : 6 + ((d * 7) % 5) * 3} height="13" rx="2" fill={d === 7 ? RED : "currentColor"} fillOpacity={d === 7 ? 1 : 0.25} />
          </g>
        ))}
      </g>
      {[74, 146, 210, 276, 336, 386, 448].map((x, i) => (
        <text key={x} x={x + 4} y="300" {...label} fontSize={16} opacity={lit(i + 1)}>›</text>
      ))}
      <text x="300" y="325" textAnchor="middle" {...small}>reads a handwritten digit → &quot;it&apos;s a 7&quot;</text>
    </svg>
  );
}

/* 7 ---------------------------------------------------------------- */
function Lock({ x, y, open, color }: { x: number; y: number; open: boolean; color: string }) {
  return (
    <g>
      <motion.path d={`M${x - 6} ${y} v-6 a6 6 0 0 1 12 0 v6`} fill="none" stroke={color} strokeWidth="2.5"
        animate={{ y: open ? -6 : 0, rotate: open ? -25 : 0 }} transition={{ duration: 0.35 }}
        style={{ transformBox: "fill-box", transformOrigin: "100% 100%" }} />
      <rect x={x - 9} y={y} width="18" height="13" rx="2" fill={color} />
    </g>
  );
}

export function TransferViz({ reduce, finalPairs, backbone }: { reduce: boolean; finalPairs: number; backbone: string }) {
  const N = 14;
  const UNLOCK = 3;
  const [open, setOpen] = useState(reduce ? UNLOCK : 0);
  useEffect(() => {
    if (reduce) {
      setOpen(UNLOCK);
      return;
    }
    setOpen(0);
    const ts = Array.from({ length: UNLOCK }, (_, k) => setTimeout(() => setOpen(k + 1), 900 + k * 450));
    return () => ts.forEach(clearTimeout);
  }, [reduce]);
  const FROZEN = "#8E99AD";
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label="The pretrained on ImageNet photos: most blocks are frozen, the last blocks are unlocked and fine-tuned on this project's labeled pairs">
      <text x="300" y="34" textAnchor="middle" {...label} fontSize={16} fontWeight={700}>{backbone}, trained on 1.2M ImageNet photos</text>
      {Array.from({ length: N }, (_, i) => {
        const unlocked = i >= N - open;
        const x = 22 + i * 36;
        const h = 120 - i * 3;
        return (
          <g key={i}>
            <motion.rect x={x} y={170 - h / 2} width="28" height={h} rx="4"
              animate={{ fill: unlocked ? RED : FROZEN }} transition={{ duration: 0.4 }} stroke="currentColor" strokeWidth="1.2" />
            <Lock x={x + 14} y={88 - (120 - h) / 2 + 2} open={unlocked} color={unlocked ? RED : FROZEN} />
          </g>
        );
      })}
      <rect x="530" y="140" width="50" height="60" rx="6" fill={TEAL} stroke="currentColor" strokeWidth="1.2" />
      <text x="555" y="175" textAnchor="middle" {...label} fontSize={13} fill="white">head</text>
      <path d={`M22 250 H${22 + (N - UNLOCK) * 36 - 8}`} stroke={FROZEN} strokeWidth="3" />
      <text x={(22 + (N - UNLOCK) * 36) / 2} y="272" textAnchor="middle" {...small}>frozen: already knows edges, textures, shapes</text>
      <path d={`M${22 + (N - UNLOCK) * 36} 250 H580`} stroke={RED} strokeWidth="3" />
      <text x="505" y="272" textAnchor="middle" {...small} fill={RED} opacity={1}>fine-tuned</text>
      <text x="300" y="315" textAnchor="middle" {...label} fontSize={15}>
        + <tspan fontWeight={700} fill={RED}>{finalPairs.toLocaleString()}</tspan> labeled photo pairs from this project
      </text>
    </svg>
  );
}

/* 8 ---------------------------------------------------------------- */
export function SiameseViz({ reduce, sellerUrl, customerUrl, embeddingDim, stripes }: {
  reduce: boolean; sellerUrl?: string; customerUrl?: string; embeddingDim: number;
  stripes: { listing: number[]; customer: number[] }; // a short visual stand-in for each photo's numbers
}) {
  const rows = [
    { y: 30, url: sellerUrl, name: "listing" as const },
    { y: 200, url: customerUrl, name: "customer" as const },
  ];
  return (
    <svg viewBox={VB} className={svgCls} role="img" aria-label={`The same network reads the listing photo and the customer photo; each becomes ${embeddingDim} numbers, which are compared`}>
      <defs>
        {rows.map((r) => <clipPath key={r.name} id={`sia-${r.name}`}><rect x="12" y={r.y} width="100" height="100" rx="8" /></clipPath>)}
      </defs>
      {rows.map((r) => (
        <g key={r.name}>
          {r.url ? <image href={r.url} x="12" y={r.y} width="100" height="100" preserveAspectRatio="xMidYMid slice" clipPath={`url(#sia-${r.name})`} />
            : <rect x="12" y={r.y} width="100" height="100" rx="8" fill={KRAFT} />}
          <rect x="12" y={r.y} width="100" height="100" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <text x="62" y={r.y + 120} textAnchor="middle" {...small}>{r.name}</text>
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={128 + k * 34} y={r.y + 10 + k * 8} width="26" height={80 - k * 16} rx="3" fill="#8E99AD" stroke="currentColor" strokeWidth="1.2" />
          ))}
          <g>
            {stripes[r.name].map((v, i) => (
              <rect key={i} x={272 + i * 4} y={r.y + 38} width="4" height="24" fill={rgb(v)} />
            ))}
            <rect x="272" y={r.y + 38} width={stripes[r.name].length * 4} height="24" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <text x={272 + stripes[r.name].length * 2} y={r.y + 82} textAnchor="middle" {...small}>{embeddingDim.toLocaleString()} numbers</text>
          </g>
          <line x1={274 + stripes[r.name].length * 4} y1={r.y + 50} x2="470" y2="165" stroke="currentColor" strokeWidth="2" />
          {!reduce && <motion.circle r="6" fill={RED} {...pulse([112, r.y + 50], [470, 165], 0.05, 0.6, 2.6)} />}
        </g>
      ))}
      <path d="M150 140 V190" stroke={RED} strokeWidth="2" strokeDasharray="4 4" />
      <text x="160" y="170" {...label} fontSize={13} fill={RED}>same network</text>
      <circle cx="490" cy="165" r="30" fill="white" stroke="currentColor" strokeWidth="2.5" />
      <text x="490" y="170" textAnchor="middle" {...label} fontSize={13} fill="#16161A">compare</text>
      <line x1="520" y1="165" x2="580" y2="165" stroke="currentColor" strokeWidth="2.5" />
      <text x="575" y="155" textAnchor="end" {...small}>score</text>
      <text x="300" y="332" textAnchor="middle" {...small} fontSize={11}>number strips are an illustration</text>
    </svg>
  );
}
