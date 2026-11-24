# Architectural & Design Decisions

- **2026-11-23 — Step 1 Scaffolding**: Initialized `web/` with Next.js 14 App Router, TypeScript, and Tailwind CSS. Configured `next-themes` (class-based) for dark mode, installed core visualization and ML libraries (`framer-motion`, `@xyflow/react`, `recharts`, `onnxruntime-web`, `lucide-react`), and created all 6 core route scaffolds with shared responsive navigation and data credit footer.
- **2026-11-23 — Theme Design System ("Reel vs. Real")**: Replaced Section 8 of `AGENTS.md` with the "Reel vs. Real" aesthetic (glossy listing vs. delivered reality, no Amazon branding, generic packaging cues). Configured theme tokens (`reel` charcoal `#16161A`, `real` paper `#F7F3EA`, stamp red `#D6453D`, teal `#2A9D8F`), typography (`Oswald`, `Inter`, `JetBrains Mono`), and built signature reusable components (`<FilmFrame>`, `<Polaroid>`, `<SplitReelReal>`, `<Stamp>`, `<ShippingLabel>`, `<TapeDivider>`, `<RevealSlider>`, `<PlaceholderImage>`). Applied theme across layout, navbar, footer, and all 6 routes.
- **2026-11-23 — UX Overhaul ("Show, Don't Tell")**: Added Rule 9 to `AGENTS.md` section 3 (text budget <= 2 short sentences / ~30 words per section, mandatory interactivity in every section, visual/interaction first with caption below, numbers in animated counters/charts). Rebuilt all 6 routes with interactive components: Home (RevealSlider hero, animated counter labels, 3-round "Guess the gap" mini-game), How it Works (timeline scrubber, whole-page conveyor belt, hover scanner grid, live text reaction), Demo (visual stepper with auto-play & feature map hover zoom), Findings (category chips, synchronized Recharts, swipeable card deck), Models (multi-model switcher, expandable layer blocks, clickable confusion matrix cells), and Method (vertical expandable timeline).


## 2026-11-23 — Data choices (Phase 1)
- Source: Amazon Reviews 2023 (McAuley Lab, UCSD), categories Electronics + Cell_Phones_and_Accessories. The old datarepo.eng.ucsd.edu links return 404; using mcauleylab.ucsd.edu, with the Hugging Face mirror as fallback.
- Kept only reviews with at least one customer photo, plus those products' seller photos.
- Image links are reliable: seller photos 100% load, customer photos 95–100% load in every chosen category.
- Product types (8 categories grouped into 4):
  - Phone cases: Basic Cases, Cases, Hard Shell Cases, Flip Cases
  - Smartwatch bands: Smartwatch Bands
  - Earbuds: Earbud Headphones
  - Chargers: Wall Chargers, Wireless Chargers (comparison group: functional products, expected small gap)
- Excluded Screen Protectors: transparent glass, so photos show little (possible later text-only study).
- Keyword filter in step 7 picked up irrelevant categories (Briefcases, Case Fans, etc.), so exact category names are used instead.

## 2026-11-23 — Draft findings (Phase 2, TRIAL DATA ONLY)
Note: based on the trial run (first 2M lines per file: ~36k photo reviews in the 4 types). Re-run 02_explore.ipynb on the full data before treating these as final.
1. Phone cases have the highest rate of "not as pictured" complaints (~1.7% of photo reviews), then smartwatch bands (~1.4%), chargers (~0.9%), earbuds (~0.7%).
2. Cheaper phone cases draw more mismatch complaints: 1.8% under $20 vs. 1.0% at $20+ (~12.8k vs. ~3.5k reviews; a two-proportion z-test gives z ≈ 3.2). Smartwatch bands show the same direction but are not yet significant.
3. The earbuds price pattern is NOT reliable: the Under $10 band has only 50 reviews (2 complaints).
4. Spot check: the photo gap appears mostly as quality differences (material, finish), not a different product.
5. Only 1–2% of photo reviewers explicitly write "not as pictured", so text alone underestimates the gap. This motivates the CNN photo comparison.
6. Lead to re-check on full data: "fake" complaints for phone cases rise with price (1.2% at $40+, only ~6 reviews).

## 2026-11-23 — Implications for modeling
- RNN labels will be heavily imbalanced (~1–2% positive): use class weights and judge on precision, recall and F1, not accuracy.
- Label scheme stays match / looks_worse / different_product; expect looks_worse to be the largest group.
- About 25% of reviews have no price ("Unknown"): price findings use the remaining ~75%. List as a limitation.
