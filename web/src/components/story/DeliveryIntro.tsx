"use client";

import { motion } from "framer-motion";

/**
 * Cartoon intro for Home: a truck delivers a parcel, the customer opens it, the product looks nothing
 * like the listing, they're shocked, pull out their phone and open the site (zoom into the screen).
 * Pure inline SVG + framer-motion; no image files. Steps are driven by scrolling (see app/page.tsx).
 */

export const INTRO_STEPS = 7;
// 0 truck drives in · 1 parcel lands · 2 dream of the listing · 3 box opens: reality · 4 shock
// 5 phone out, site opens · 6 zoom into the phone

const CAPTIONS = [
  "Your order is on its way…",
  "Delivered!",
  "It looked amazing in the listing…",
  "…but this is what arrived.",
  "Wait. What?!",
  "Time to check the listing against the reviews.",
  "Amazon Listings vs. Customer Reviews",
];

const INK = "#16161A";
const KRAFT = "#C9A27A";
const RED = "#D6453D";
const TEAL = "#2A9D8F";
const PAPER = "#F7F3EA";

// The phone's position in the 800x360 scene, used as the zoom origin
const PHONE = { x: 648, y: 166 };

const flapStyle = (origin: string) => ({ transformBox: "fill-box" as const, transformOrigin: origin });

/** `step` (0-6) is driven by the page's scroll position; scrolling back up rewinds the story. */
export function DeliveryIntro({ step }: { step: number }) {
  const shocked = step >= 4;
  const phoneOut = step >= 5;

  return (
    <div className="relative overflow-hidden rounded-3xl border-4 border-white dark:border-neutral-800 shadow-polaroid dark:shadow-polaroid-dark" style={{ background: PAPER }}>
      <motion.div
        animate={{ scale: step >= 6 ? 9 : 1 }}
        transition={{ duration: 0.7, ease: step >= 6 ? [0.7, 0, 0.84, 0] : "easeOut" }}
        style={{ transformOrigin: `${(PHONE.x / 800) * 100}% ${(PHONE.y / 360) * 100}%` }}
      >
        <svg viewBox="0 0 800 360" className="block h-auto w-full" role="img"
          aria-label="Cartoon: a delivery arrives, the customer opens the box, the product looks much worse than its listing photo, and they open this site on their phone.">
          <defs>
            <linearGradient id="shiny" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#7FE0D3" />
              <stop offset="1" stopColor={TEAL} />
            </linearGradient>
          </defs>

          {/* Sky + ground */}
          <rect width="800" height="360" fill={PAPER} />
          <circle cx="90" cy="70" r="30" fill="#F2D49B" opacity="0.7" />
          <rect y="300" width="800" height="60" fill="#E4DACA" />
          <line x1="0" y1="300" x2="800" y2="300" stroke={INK} strokeWidth="3" />

          {/* House */}
          <rect x="560" y="110" width="240" height="190" fill="#EADFCB" stroke={INK} strokeWidth="3" />
          <polygon points="545,112 680,40 815,112" fill={RED} stroke={INK} strokeWidth="3" />
          <rect x="680" y="190" width="62" height="110" fill="#8C6A48" stroke={INK} strokeWidth="3" />
          <circle cx="730" cy="248" r="4" fill={INK} />
          <rect x="590" y="140" width="50" height="40" fill="#BFE3F2" stroke={INK} strokeWidth="3" />

          {/* Truck: drives in from the left and parks */}
          <motion.g initial={{ x: -460 }} animate={{ x: 0 }} transition={{ duration: 1.2, ease: "easeOut" }}>
            <rect x="170" y="165" width="190" height="115" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
            {/* packing-tape stripe + generic parcel label */}
            <rect x="170" y="205" width="190" height="14" fill={KRAFT} opacity="0.8" />
            <text x="265" y="198" textAnchor="middle" fontFamily="monospace" fontSize="16" fontWeight="700" fill={INK}>PARCEL CO.</text>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <rect key={i} x={200 + i * 14} y="235" width={i % 3 === 0 ? 6 : 3} height="26" fill={INK} />
            ))}
            <path d="M360 200 h45 l25 35 v45 h-70 z" fill={RED} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M372 210 h28 l17 24 h-45 z" fill="#BFE3F2" stroke={INK} strokeWidth="2" />
            {[215, 395].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="284" r="18" fill={INK} />
                <motion.g animate={{ rotate: step === 0 ? 360 : 0 }} transition={{ duration: 1.2, ease: "easeOut" }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                  <circle cx={cx} cy="284" r="7" fill="#999" />
                  <line x1={cx - 7} y1="284" x2={cx + 7} y2="284" stroke={INK} strokeWidth="2" />
                </motion.g>
              </g>
            ))}
          </motion.g>

          {/* Parcel: tossed from the truck onto the doorstep */}
          {step >= 1 && (
            <motion.g initial={{ x: -90, y: -70, rotate: -20, opacity: 0 }} animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 14 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
              {/* the "real" product rises out of the box once it opens */}
              {step >= 3 && (
                <motion.g initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: "backOut" }}>
                  <g transform="rotate(-14 520 232)">
                    <rect x="488" y="212" width="64" height="40" rx="8" fill="#9A9A92" stroke={INK} strokeWidth="3" />
                    <circle cx="505" cy="226" r="6" fill="#6E6E68" stroke={INK} strokeWidth="2" />
                    <polyline points="528,212 522,226 532,234 524,252" fill="none" stroke={INK} strokeWidth="2.5" />
                    <path d="M552 238 q12 8 6 20" fill="none" stroke={INK} strokeWidth="2.5" />
                  </g>
                  {/* stink lines */}
                  {[498, 520, 542].map((x, i) => (
                    <motion.path key={x} d={`M${x} 200 q-6 -10 0 -20 q6 -10 0 -20`} fill="none" stroke="#8A8A82" strokeWidth="2"
                      animate={{ opacity: [0.2, 0.9, 0.2], y: [0, -4, 0] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
                  ))}
                </motion.g>
              )}
              <rect x="480" y="258" width="80" height="42" fill={KRAFT} stroke={INK} strokeWidth="3" />
              <rect x="514" y="258" width="12" height="42" fill="#E8D3A8" opacity="0.8" />
              <rect x="490" y="272" width="22" height="14" fill="#FFF" stroke={INK} strokeWidth="1.5" />
              {/* flaps */}
              <motion.rect x="480" y="252" width="40" height="8" fill={KRAFT} stroke={INK} strokeWidth="2.5"
                animate={{ rotate: step >= 3 ? -135 : 0 }} transition={{ duration: 0.4 }} style={flapStyle("0% 100%")} />
              <motion.rect x="520" y="252" width="40" height="8" fill={KRAFT} stroke={INK} strokeWidth="2.5"
                animate={{ rotate: step >= 3 ? 135 : 0 }} transition={{ duration: 0.4 }} style={flapStyle("100% 100%")} />
            </motion.g>
          )}

          {/* Dream bubble: the listing photo in their head */}
          {step >= 2 && (
            <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }}
              style={{ transformBox: "fill-box", transformOrigin: "100% 100%" }}>
              <circle cx="600" cy="140" r="6" fill="#FFF" stroke={INK} strokeWidth="2" />
              <circle cx="585" cy="118" r="10" fill="#FFF" stroke={INK} strokeWidth="2" />
              <ellipse cx="500" cy="72" rx="88" ry="54" fill="#FFF" stroke={INK} strokeWidth="3" />
              <text x="500" y="34" textAnchor="middle" fontFamily="monospace" fontSize="11" fontWeight="700" fill={INK}>THE LISTING</text>
              <rect x="468" y="50" width="64" height="40" rx="8" fill="url(#shiny)" stroke={INK} strokeWidth="3" />
              <circle cx="485" cy="64" r="6" fill="#FFF" opacity="0.9" stroke={INK} strokeWidth="2" />
              <path d="M500 54 l18 0" stroke="#FFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
              {[[445, 52], [552, 60], [540, 100]].map(([x, y], i) => (
                <motion.path key={i} d={`M${x} ${y - 8} L${x + 2} ${y - 2} L${x + 8} ${y} L${x + 2} ${y + 2} L${x} ${y + 8} L${x - 2} ${y + 2} L${x - 8} ${y} L${x - 2} ${y - 2} Z`}
                  fill="#F2C14E" animate={{ scale: [0.6, 1.2, 0.6] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.25 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }} />
              ))}
              {/* crossed out once reality lands */}
              {step >= 4 && (
                <motion.g initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.25 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                  <line x1="452" y1="40" x2="548" y2="104" stroke={RED} strokeWidth="7" strokeLinecap="round" />
                  <line x1="548" y1="40" x2="452" y2="104" stroke={RED} strokeWidth="7" strokeLinecap="round" />
                </motion.g>
              )}
            </motion.g>
          )}

          {/* Customer */}
          <motion.g animate={shocked && !phoneOut ? { y: [0, -18, 0, -8, 0] } : { y: 0 }} transition={{ duration: 0.6 }}>
            {/* legs */}
            <line x1="612" y1="255" x2="604" y2="298" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <line x1="628" y1="255" x2="636" y2="298" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            {/* body */}
            <rect x="598" y="196" width="44" height="64" rx="14" fill={TEAL} stroke={INK} strokeWidth="3" />
            {/* left arm: down, flung up in shock */}
            <motion.line x1="602" y1="208" x2="584" y2={shocked && !phoneOut ? 176 : 248} stroke={INK} strokeWidth="6" strokeLinecap="round"
              initial={false} animate={{ y2: shocked && !phoneOut ? 176 : 248, x2: shocked && !phoneOut ? 578 : 584 }} transition={{ duration: 0.2 }} />
            {/* right arm: holds the phone up at the end */}
            <motion.line x1="638" y1="208" stroke={INK} strokeWidth="6" strokeLinecap="round"
              initial={false} animate={phoneOut ? { x2: 648, y2: 180 } : shocked ? { x2: 662, y2: 176 } : { x2: 656, y2: 248 }} transition={{ duration: 0.25 }} />
            {/* head */}
            <circle cx="620" cy="172" r="24" fill="#F1C9A5" stroke={INK} strokeWidth="3" />
            <path d="M598 166 q4 -26 26 -24 q18 2 20 22 q-12 -12 -46 2 z" fill={INK} />
            {shocked ? (
              <g>
                {/* wide eyes, raised brows, open mouth */}
                <circle cx="611" cy="172" r="5" fill="#FFF" stroke={INK} strokeWidth="2" />
                <circle cx="629" cy="172" r="5" fill="#FFF" stroke={INK} strokeWidth="2" />
                <circle cx="611" cy="172" r="1.8" fill={INK} />
                <circle cx="629" cy="172" r="1.8" fill={INK} />
                <path d="M604 162 q7 -6 14 -1 M622 161 q7 -5 14 1" stroke={INK} strokeWidth="2" fill="none" />
                <ellipse cx="620" cy="187" rx="5" ry="6.5" fill={INK} />
              </g>
            ) : (
              <g>
                <circle cx="611" cy="172" r="2.4" fill={INK} />
                <circle cx="629" cy="172" r="2.4" fill={INK} />
                <path d="M610 182 q10 9 20 0" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </g>
            )}
            {/* phone with the site on screen */}
            {phoneOut && (
              <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 15 }}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                <rect x={PHONE.x - 11} y={PHONE.y - 19} width="22" height="38" rx="4" fill={INK} />
                <rect x={PHONE.x - 8.5} y={PHONE.y - 15} width="17" height="30" rx="1.5" fill={PAPER} />
                <rect x={PHONE.x - 8.5} y={PHONE.y - 15} width="8.5" height="30" fill="#232329" />
                <text x={PHONE.x} y={PHONE.y - 2} textAnchor="middle" fontFamily="sans-serif" fontWeight="900" fontSize="4.2" fill={RED}>CNN</text>
                <text x={PHONE.x} y={PHONE.y + 3} textAnchor="middle" fontFamily="sans-serif" fontWeight="700" fontSize="3" fill={INK}>+</text>
                <text x={PHONE.x} y={PHONE.y + 8} textAnchor="middle" fontFamily="sans-serif" fontWeight="900" fontSize="4.2" fill={TEAL}>RNN</text>
              </motion.g>
            )}
          </motion.g>

          {/* "?!" */}
          {shocked && !phoneOut && (
            <motion.text x="662" y="150" fontFamily="sans-serif" fontWeight="900" fontSize="40" fill={RED}
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 10 }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}>?!</motion.text>
          )}
        </svg>
      </motion.div>

      {/* The phone screen fills the frame: the site "opens" */}
      <motion.div aria-hidden={step < 6} initial={false} animate={{ opacity: step >= 6 ? 1 : 0 }}
        transition={{ duration: 0.3, delay: step >= 6 ? 0.45 : 0 }}
        className="pointer-events-none absolute inset-0 grid grid-cols-2">
        <div className="flex items-center justify-end bg-reel-charcoal pr-3 font-heading text-3xl sm:text-6xl font-bold uppercase text-reel-text">Listings</div>
        <div className="flex items-center justify-start bg-real-paper pl-3 font-heading text-3xl sm:text-6xl font-bold uppercase text-real-text">
          <span className="text-stamp-red mr-3 text-2xl sm:text-3xl">vs.</span>Reviews
        </div>
      </motion.div>

      <p aria-live="polite" className="absolute inset-x-0 bottom-3 mx-auto w-max max-w-[90%] rounded-full bg-neutral-900/85 px-4 py-1.5 text-center font-mono text-xs font-bold uppercase text-white">
        {CAPTIONS[step]}
      </p>
    </div>
  );
}
