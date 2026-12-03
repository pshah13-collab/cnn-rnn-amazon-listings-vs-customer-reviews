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


## 2026-11-26 — Phase 3: Labels (done)
- Photo pairs: one seller photo (main image) + one customer photo of the same product. Up to 600 pairs per product type, all keyword-flagged pairs kept.
- Gold set: 200 pairs labeled by hand (50 per product type), with low-star and keyword-flagged pairs over-sampled so rare labels appear. 25 were "unusable" and dropped, leaving 175 gold pairs.
- AI labeler: gemini-3.5-flash-lite (free tier), prompt version v3. Switched from gemini-3.8-flash because its free daily quota was too small. No paid services used.
- Agreement with the gold set: 87.5%, Cohen's kappa 0.82 (strong agreement).
- Final label counts (unusable pairs removed):

  | Split | different_product | looks_worse | match | Total |
  |---|---|---|---|---|
  | test (human gold labels) | 43 | 28 | 104 | 175 |
  | train (Gemini labels) | 301 | 288 | 942 | 1,531 |
  | val (Gemini labels) | 67 | 45 | 166 | 278 |
  | Total | 411 | 361 | 1,212 | 1,984 |

- Splits are by product: no product appears in more than one split, and the test set uses only human labels.
- Caveat: the labeling prompt was tuned (v1 to v3) on gold-set disagreements, so the reported 87.5% agreement may be slightly optimistic. Final CNN/RNN scores are still measured only against human labels.
- Open question: "different_product" (411) outnumbers "looks_worse" (361), although the spot check suggested mostly quality differences. Hypothesis: product variants (one listing covers several colors or designs; the seller's main photo shows one variant, the customer bought another). To check on a sample of 20 different_product pairs before Phase 5.


## 2026-11-26 — Phase 4: Baselines (done)
- Per-label F1: match 0.64, looks_worse 0.30, different_product 0.35.
- "The small NN overfits after about 15 epochs (photos only) and about 5 epochs (with review info). Review features mainly increased overfitting."
- "looks_worse is hardest for simple features; the CNN should improve it most."
- Last step before Phase 5: the variant check.
- **Variant check result & label simplification**: Dropped the `different_product` label. In a 20-pair check, 14 (70%) were listing variants (another color or design of the same item), and an automated variant fix with Gemini proved unreliable. Final modeling task is simplified to binary: `match` vs. `looks_worse`. `03b_variants.ipynb` is retired/ignored.


## 2026-11-30 — Phase 4 + 5: Baselines and CNN
- Dropped the different_product label: in a 20-pair check, 14 were listing variants (another color/design of the same item); an automated Gemini fix proved unreliable. Final task: match vs. looks_worse.
- Baselines (macro F1, test = 132 human-labeled pairs): always-most-common 0.44 | logistic regression (photos) 0.53 | small NN (photos) 0.62 | logistic regression (photos+review) 0.60 | small NN (photos+review) 0.64.
- CNN from scratch: macro F1 0.47 (looks_worse F1 0.06; it mostly predicted "match").
- EfficientNetB0 transfer learning: 0.59 (95% CI 0.50–0.68). Hybrid (CNN embeddings + photo features): 0.62 (95% CI 0.52–0.70). All models' confidence ranges overlap: transfer learning matched the best baseline but didn't clearly beat it; the bottleneck is labeled data.
- A cutoff tuned on Gemini-labeled validation didn't carry over to human test labels (0.59 → 0.53).
- EfficientNetB0 overfit after ~2 epochs; early stopping kept the best version.
- Photo Gap Score v1 (cosine distance of embeddings) failed: looks_worse 35.1 vs. match 34.6, AUC 0.47. Embeddings capture background/lighting/angle.
- Photo Gap Score v2 = 100 × fine-tuned EfficientNetB0's "looks worse" probability. Test AUC 0.645; test averages looks_worse 42.7 vs. match 33.9.
- Findings (all pairs): gap by type: phone cases 51.4, smartwatch bands 51.0, earbuds 34.5, chargers 19.5. By price: under $10 51.7, $10–20 42.2, $20–40 36.8, $40+ 30.7. Agrees with the Phase 2 keyword complaint ranking.
- Caveats: averages include training pairs; the price trend may partly reflect product type (to check within phone cases).
- Chose fine-tuned EfficientNetB0 for the demo and the gap score (runs in the browser as one model).


## 2026-11-30 — Phase 6 + 7: RNN, export, website
- RNN (review text, 1–2★ = unhappy vs. 4–5★ = happy, split by product): keyword rule F1 0.62 | TF-IDF + logistic regression 0.87 | GRU 0.83 | LSTM 0.85. TF-IDF slightly beat the RNNs: for this task which words appear matters more than order. LSTM chosen for the demo (word-by-word view).
- Words vs. photos on the 132 human-labeled test pairs (AUC): review text 0.65 | photos 0.65 | both combined 0.75. Small test set (28 looks_worse), so promising rather than final.
- Complaints by type: phone cases 30%, others 16–17%. By price: flat (23–25%), unlike the photo score, which falls with price. Watch bands look worse in photos but buyers complain less.
- Export: CNN and LSTM converted to ONNX with Keras's built-in exporter (tf2onnx's direct route failed). Keras left EfficientNet's normalization constants as graph inputs; fixed by turning them into initializers. Browser versions match Keras (max difference 0.000003 CNN, 0.000002 RNN).
- Website redesigned for simplicity: 3 pages (Home scroll story through the CNN, Try it, Results), plain-English <Term> tooltips, one blue→red color scale, technical details in a drawer.
- Added two tabs: Play (guess match / looks worse against the CNN on 10 test pairs) and Behind the data (funnel, labeling, split, SQL tables, problems fixed). Try it now shows "From class" cards tied to the MSIS 2636 lectures and notebooks; Home stays in plain shopper language.
- 2026-11-30: Home hero replaced the scroll CNN story (kept on /demo) with a data-driven headline + ScratchCard. "Behind the data" gained "Honestly, how good is it?": photo-model catch rate and precision for "looks worse" are computed from the EfficientNetB0 confusion matrix, because model_results precision/recall are averaged over both labels.
- 2026-11-30: Home now opens with a scroll-driven cartoon (delivery → unbox → shock → opens Reel vs. Real on a phone), pure SVG + framer-motion. Headline made generic: share of all labeled pairs judged "looks worse" (pair-weighted over types, ~23% → "Nearly 1 in 4"); headline cards naming a product type are hidden on Home. "Textbook CNN" wording replaced with "CNN".
- 2026-11-30: RNN moved to its own page /reviews ("Reviews (RNN)" in the nav): live LSTM reader, text-model score bars (F1/accuracy/recall/precision toggle), unhappy-review rate by year per product type, RNN key ideas under the hood. "Try it" renamed "Photos (CNN)"; /demo now links to /reviews.
- 2026-11-30: Play removed from nav, footer and Home doors to cut clutter (page file kept at web/src/app/play/ but unlinked).
- 2026-11-30: Results replaced by /explore ("Explore"; /findings redirects permanently). "Ask the data" (5 questions, answers computed from findings.json, real example pairs) + "Filter it yourself" (type/price chips, KPI tiles, score-vs-rating scatter, complaint trend, photo map). Charts use Recharts. Fixed product-type colors validated for color-blind safety: Chargers #2A9D8F, Phone cases #D6453D, Earbuds #3E63B8, Smartwatch bands #C9A23A (darker/lighter steps in dark mode). "All" tiles show pair-weighted means only where exact; complaint % and rating show the range across types, and price-band tiles show "—" for numbers not broken out by price.
- 2026-11-30: /demo "Where did the CNN look?" toggle: example pairs show precomputed Grad-CAM; uploads show the live difference map from fmap_3 (labeled as such: "where the photos differ most"), passed up from CnnStory via a new onResult prop.
- 2026-11-30: /demo (Photos (CNN)) now opens with an 8-chapter scroll story "From one neuron to this model" (LearnCnnStory): neuron → network → flattening problem → real in-browser 3×3 edge convolution on the featured customer photo (sample image fallback on CORS) → 2×2 max pooling → simple digit CNN → frozen/fine-tuned EfficientNet-B0 → Siamese model with the featured pair's score; numbers read from pipeline_stats/products_sample. New glossary terms: neuron, weights, activation, convolution, pooling. Chapter 6 titled "A simple CNN" (no "textbook", per earlier request).
- 2026-11-30: Scratch card removed from the Home hero; the hero is now a single centered headline + subline (ScratchCard.tsx kept but unused).
- 2026-12-03: Project renamed to "CNN + RNN: Amazon Listings vs. Customer Reviews" (site title, nav, footer, Home, cartoon, README, AGENTS.md). The two-sided visual theme (film strip vs. snapshot) stays; repo folder name unchanged.
