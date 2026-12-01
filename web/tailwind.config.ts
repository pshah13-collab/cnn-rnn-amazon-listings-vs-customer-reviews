import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        reel: {
          DEFAULT: "#16161A",
          charcoal: "#16161A",
          panel: "#232329",
          border: "#32323B",
          text: "#F2F2F0",
          muted: "#9E9EA8",
        },
        real: {
          DEFAULT: "#F7F3EA",
          paper: "#F7F3EA",
          kraft: "#C9A27A",
          panel: "#EFE9DC",
          border: "#DDD4C2",
          text: "#2B2620",
          muted: "#786F63",
        },
        stamp: {
          red: "#D6453D",
          "red-dark": "#B3332C",
          teal: "#2A9D8F",
          "teal-dark": "#1E756B",
        },
      },
      fontFamily: {
        heading: ["var(--font-heading)", "Oswald", "Bebas Neue", "Impact", "sans-serif"],
        sans: ["var(--font-sans)", "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "IBM Plex Mono", "monospace"],
      },
      boxShadow: {
        polaroid: "0 10px 25px -5px rgba(43, 38, 32, 0.18), 0 8px 10px -6px rgba(43, 38, 32, 0.12)",
        "polaroid-dark": "0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.3)",
        cinematic: "0 12px 35px -8px rgba(0, 0, 0, 0.7)",
        stamp: "inset 0 0 0 2px currentColor",
      },
      keyframes: {
        thunk: {
          "0%": { transform: "scale(1.8) rotate(-10deg)", opacity: "0" },
          "50%": { transform: "scale(0.92) rotate(2deg)", opacity: "1" },
          "75%": { transform: "scale(1.04) rotate(-1deg)" },
          "100%": { transform: "scale(1) rotate(0deg)" },
        },
      },
      animation: {
        thunk: "thunk 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards",
      },
    },
  },
  plugins: [],
};

export default config;
