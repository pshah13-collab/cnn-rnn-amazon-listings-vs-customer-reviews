# AGENTS.md — CNN + RNN: Amazon Listings vs. Customer Reviews

Read this file before doing anything in this repo. It describes the project, the website you are helping build,
the data formats, and the order to build things in.

## 1. The project in one paragraph

**CNN + RNN: Amazon Listings vs. Customer Reviews** (formerly "Reel vs. Real") measures how much online electronics listings oversell what customers actually receive.
It compares **seller photos** with **customer review photos** from the Amazon Reviews 2023 dataset
(Electronics + Cell Phones & Accessories), using:

- a **CNN with transfer learning** to turn photos into embeddings and score how different seller vs. customer photos look
  (the **Photo Gap Score**, 0–100, higher = customer photos look less like the listing),
- an **RNN (LSTM/GRU)** that reads review text and detects "not as pictured"-type complaints, tracked over time,
- baselines (logistic regression, a small feed-forward network) and an optional CLIP zero-shot comparison.

**Modeling framework: Keras** (Keras 3 on the TensorFlow backend, as preinstalled in Colab).
- CNN from scratch: `keras.Sequential` with Conv2D / MaxPooling2D / Dense layers.
- Transfer learning: `keras.applications.EfficientNetB0` (ImageNet weights): frozen first, then partly unfrozen to fine-tune.
- RNN: `keras.layers.Embedding` + `keras.layers.GRU` or `LSTM`.
- Baselines may use scikit-learn (logistic regression) and Keras (small feed-forward network).
- Python code in `src/` and `notebooks/` must use Keras for all neural networks. Do not switch to PyTorch.

The owner is an MSBA student building this as a portfolio project for **data analyst roles in tech & e-commerce**.
The website must make the whole pipeline **easy to understand for a non-technical hiring manager**, while letting a
technical interviewer drill into the details.

## 2. Repo layout

```
reel-vs-real/
├── AGENTS.md                 ← this file
├── README.md
├── docs/decisions.md         ← log of choices made (append to it when a decision is made)
├── notebooks/                ← Colab notebooks (Python). 01_data_setup.ipynb already exists.
├── src/                      ← reusable Python (training, export scripts)
├── sql/                      ← saved SQL queries used in analysis
└── web/                      ← the website (Next.js) — most of your work happens here
    ├── public/
    │   ├── data/             ← JSON files exported by the notebooks (see §5)
    │   └── models/           ← ONNX models + metadata exported by the notebooks (see §6)
    └── src/ ...
```

The notebooks run in Google Colab and **export** results into `web/public/data/` and `web/public/models/`.
The website only **reads** those files. The website never trains models and never touches the raw dataset.

## 3. Hard rules

1. **Never invent results.** Real numbers come only from the JSON files in `web/public/data/`.
   Until real files exist, use the mock files described in §5, which contain `"placeholder": true`.
   Whenever a page renders placeholder data, show a small visible badge: **"Sample data — real results coming soon."**
2. **No server-side ML.** Models run **in the browser** with `onnxruntime-web`. Everything else is static JSON.
   This keeps the site free to host and lets it run locally *and* on Vercel with no changes.
3. **Plain English first.** Every technical idea gets a one- to two-sentence plain-English explanation before any jargon.
   Jargon terms get a hover tooltip with a short definition.
4. **Layered detail.** Each section shows the simple version by default and an **"Under the hood"** toggle that reveals
   technical detail (layer names, metrics, code snippets).
5. **Privacy.** Photos uploaded in the demo stay in the browser. Say so on the demo page. Never send them anywhere.
6. **Images from the dataset are shown by their original URL** (Amazon CDN links from the JSON), never copied into the repo.
   Show a curated set (tens of products, not thousands) and credit the source: "Amazon Reviews 2023 (McAuley Lab, UCSD)".
7. Keep the site runnable with `npm install && npm run dev` from `web/`. No paid services, no API keys.
8. Accessibility: keyboard navigable, alt text on images, color is never the only way information is shown,
   respect `prefers-reduced-motion` (animations become instant step changes).
9. **Show, don't tell.**
   - **Text budget:** at most 2 short sentences (about 30 words) per section on screen. Move anything longer behind an "Under the hood" toggle, a hover tooltip, or a click-to-expand card.
   - **Interactive mandate:** every section must have something to DO: click, drag, hover, toggle, or play. Static text-only sections are not allowed.
   - **Lead with visual/interaction:** lead with a visual or interaction, and put the caption under it, not above.
   - **Numbers:** numbers appear as big animated counters or charts, never inside sentences.

## 4. Tech stack (web/)

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS**
- **Framer Motion** for animations
- **React Flow** (`@xyflow/react`) for the pipeline diagram
- **Recharts** for charts
- **onnxruntime-web** for in-browser models (serve its `.wasm` files from `public/` or set `ort.env.wasm.wasmPaths`)
- Static export friendly: avoid server-only features so `next build` works for both local and Vercel hosting.

## 5. Data contracts (web/public/data/)

Every file has a top-level `"placeholder"` boolean and a `"generated_at"` ISO timestamp.
Real results have `"placeholder": false`.

### pipeline_stats.json — numbers for the "How it works" page
```json
{
  "placeholder": false,
  "generated_at": "2026-11-30T20:15:48.531122+00:00",
  "data": {
    "reviews_in_database": 169419,
    "photo_reviews_kept": 169419,
    "products_kept": 19709,
    "product_types": ["Chargers", "Earbuds", "Phone cases", "Smartwatch bands"],
    "seller_images": 365936,
    "customer_images": 357060,
    "link_survival_pct": { "customer": 98.4, "seller": 100.0 }
  },
  "labeling": {
    "gold_set_size": 200,
    "ai_labeled_pairs": 2280,
    "ai_model": "gemini-3.5-flash-lite",
    "ai_agreement_with_gold_pct": 87.5,
    "cohens_kappa": 0.82,
    "final_pairs": 1573,
    "split": { "train": 1230, "val": 211, "test": 132 },
    "label_classes": ["match", "looks_worse"]
  },
  "cnn": { "backbone": "EfficientNet-B0", "input_size": 224, "embedding_dim": 1280, "test_f1": 0.588, "test_auc": 0.645 },
  "rnn": { "type": "LSTM", "max_tokens": 200, "test_f1": 0.851, "reviews_used": 32962 },
  "text_photo_combined_auc": 0.748,
  "findings_headline": "Phone cases oversell the most: their average Photo Gap Score is 51/100, vs. 19 for chargers."
}
```

### findings.json — charts on the Findings page
```json
{
  "placeholder": false, "generated_at": "...",
  "note": "Gap averages use all labeled pairs (train, val and test); price and product type overlap.",
  "by_category": [ { "category": "Chargers", "products": 333, "pairs": 413, "photo_gap_score": 19.5, "looks_worse_pct": 8.7, "complaint_rate_pct": 16.4, "avg_rating": 4.32 } ],
  "by_price_band": [ { "band": "Under $10", "pairs": 173, "photo_gap_score": 51.7, "complaint_rate_pct": 25.4 } ],
  "complaint_trend": [ { "year": 2015, "category": "Earbuds", "complaint_rate_pct": 18.8, "reviews": 38 } ],
  "gap_vs_rating": [ { "parent_asin": "X", "photo_gap_score": 0, "avg_rating": 0, "category": "Earbuds" } ],
  "text_vs_photo_auc": [ { "signal": "Review text (RNN)", "auc": 0.653 }, { "signal": "Photos (CNN Gap Score)", "auc": 0.645 }, { "signal": "Both combined (average)", "auc": 0.748 } ],
  "headline_findings": [ { "title": "...", "detail": "...", "stat": "..." } ]
}
```

### products_sample.json — curated examples (product browser + demo examples)
Each item is one seller/customer pair.
```json
{
  "placeholder": false, "generated_at": "...", "source": "...", "gradcam_note": "...",
  "products": [ {
    "pair_id": 1821, "parent_asin": "B089CV2N22", "title": "...", "category": "Phone cases", "price": 14.99,
    "featured": true,
    "seller_images": ["https://..."], "customer_images": ["https://..."],
    "human_label": "looks_worse",
    "photo_gap_score": 79.4, "complaint_rate_pct": 14.3, "review_complaint_pct": 25.0,
    "review_rating": 1.0, "avg_rating": 3.79,
    "example_complaint": "Short quote from a review",
    "gradcam": { "seller": [[0.0]], "customer": [[0.0]] }
  } ]
}
```
`gradcam` holds a 14×14 grid (values 0–1) per image computed with Grad-CAM on the Keras model.
The site overlays it as a semi-transparent heatmap on the original image URL to show **which parts of each photo drove the score**.

### embedding_map.json — 2D map of photo embeddings (Findings + How it works)
```json
{
  "placeholder": false, "generated_at": "...", "method": "t-SNE", "note": "...",
  "points": [ {
    "x": 0.13, "y": 0.10, "parent_asin": "B085C2HG7M", "source": "seller", "category": "Smartwatch bands",
    "pair_id": 1910, "label": "match", "image_url": "https://...", "photo_gap_score": 77.8
  } ]
}
```

### model_results.json — the Model Lab page
```json
{
  "placeholder": false, "generated_at": "...",
  "task_image": "Seller vs. customer photo: match / looks worse",
  "task_text": "Review text: unhappy (1-2 stars) vs. happy (4-5 stars)",
  "test_sets": { "image": "132 human-labeled gold pairs", "text": "reviews of products never seen in training" },
  "best_image_model": "Small NN (photos + review info)",
  "models": [
    { "name": "Always \"most common\"", "family": "baseline", "task": "image", "accuracy": 0.788, "precision": 0.394, "recall": 0.5, "f1": 0.441 },
    { "name": "Logistic regression (photos only)", "family": "baseline", "task": "image", "accuracy": 0.591, "precision": 0.557, "recall": 0.584, "f1": 0.534 },
    { "name": "Small NN (photos only)", "family": "baseline", "task": "image", "accuracy": 0.682, "precision": 0.626, "recall": 0.681, "f1": 0.623 },
    { "name": "Logistic regression (photos + review info)", "family": "baseline", "task": "image", "accuracy": 0.652, "precision": 0.618, "recall": 0.674, "f1": 0.603 },
    { "name": "Small NN (photos + review info)", "family": "baseline", "task": "image", "accuracy": 0.689, "precision": 0.638, "recall": 0.698, "f1": 0.635 },
    { "name": "CNN from scratch", "family": "cnn", "task": "image", "accuracy": 0.773, "precision": 0.52, "recall": 0.503, "f1": 0.467 },
    { "name": "EfficientNetB0 (transfer learning)", "family": "transfer", "task": "image", "accuracy": 0.697, "precision": 0.583, "recall": 0.599, "f1": 0.588 },
    { "name": "Keyword rule", "family": "baseline", "task": "text", "accuracy": 0.833, "precision": 0.672, "recall": 0.569, "f1": 0.617 },
    { "name": "TF-IDF + logistic regression", "family": "baseline", "task": "text", "accuracy": 0.936, "precision": 0.826, "recall": 0.924, "f1": 0.872 },
    { "name": "GRU", "family": "rnn", "task": "text", "accuracy": 0.915, "precision": 0.776, "recall": 0.902, "f1": 0.834 },
    { "name": "LSTM", "family": "rnn", "task": "text", "accuracy": 0.928, "precision": 0.828, "recall": 0.876, "f1": 0.851 }
  ],
  "confusion_matrices": {
    "Small NN (photos + review info)": { "labels": ["match","looks_worse"], "matrix": [[71,33],[8,20]] },
    "EfficientNetB0 (transfer learning)": { "labels": ["match","looks_worse"], "matrix": [[80,24],[16,12]] }
  },
  "training_history": {
    "EfficientNetB0 (transfer learning)": { "epoch": [1,2,3,4,5,6,7,8,9,10,11,12], "train_loss": [0.7657,0.5532,0.4478,0.4119,0.3404,0.2574,0.465,0.4398,0.4554,0.4355,0.4253,0.4036], "val_loss": [0.7973,0.6131,0.6556,0.6744,0.7191,0.7366,0.6308,0.6477,0.6578,0.6599,0.6644,0.663], "unfrozen_at_epoch": 7 }
  },
  "architecture": {
    "Siamese head (EfficientNetB0)": [ { "name": "seller", "type": "InputLayer", "output_shape": [224,224,3], "params": 0, "trainable": true } ]
  },
  "text_vs_photo_auc": [
    { "signal": "Review text (RNN)", "auc": 0.653 },
    { "signal": "Photos (CNN Gap Score)", "auc": 0.645 },
    { "signal": "Both combined (average)", "auc": 0.748 }
  ],
  "lessons": [ "One-sentence lessons from model results." ]
}
```

## 6. Model files (web/public/models/) — used by the live demo

The models run **in the browser** with `onnxruntime-web`.
Keras conventions apply: **channels-last (NHWC)** image layout, and EfficientNet in Keras does its own normalization inside the model, so the browser sends **raw 0–255 pixel values**.

- `cnn.onnx` — Siamese network with TWO inputs:
  - `"seller"`: float32 `[1, 224, 224, 3]` (RGB, channels-last NHWC, raw 0–255 values, batch size 1).
  - `"customer"`: float32 `[1, 224, 224, 3]` (RGB, channels-last NHWC, raw 0–255 values, batch size 1).
  Outputs:
  - `probs`: float32 `[1, 2]` (`probs[0][0]` = match probability, `probs[0][1]` = looks_worse probability).
  - `embedding_seller`: float32 `[1, 1280]`.
  - `embedding_customer`: float32 `[1, 1280]`.
  - `fmap_1`: float32 `[1, 56, 56, 24]` (customer photo early feature maps: edges & colors).
  - `fmap_2`: float32 `[1, 14, 14, 80]` (customer photo middle feature maps: textures & parts).
  - `fmap_3`: float32 `[1, 7, 7, 1280]` (customer photo late feature maps: object shapes).
  *(Note: dynamic batch dimensions in ONNX show as `"unk__..."`; always pass batch 1).*
- `rnn.onnx` — LSTM review sentiment model:
  - Input: `"tokens"` int32 `[1, 200]` (post-padded with 0).
  - Output: `"probs"` float32 `[1, 200]` (complaint probability after each token).
  - Final verdict reading: `probs[0][n_tokens - 1]`.
- `vocab.json` — `{ "<pad>": 0, "<unk>": 1, "word": 2, ... }`. 20,000 tokens. Tokenize: lowercase, regex `[a-z0-9']+`, max 200 tokens, post-padded with 0.
- `model_meta.json`:
```json
{
  "placeholder": false, "framework": "keras", "input_size": 224, "input_layout": "NHWC", "input_range": [0, 255],
  "labels": ["match", "looks_worse"],
  "cnn": {
    "file": "cnn.onnx",
    "inputs": [{ "name": "seller", "shape": ["unk__...", 224, 224, 3], "type": "tensor(float)" }, { "name": "customer", "shape": ["unk__...", 224, 224, 3], "type": "tensor(float)" }],
    "outputs": [{ "name": "probs", "shape": ["unk__...", 2] }, { "name": "embedding_seller", "shape": ["unk__...", 1280] }, { "name": "embedding_customer", "shape": ["unk__...", 1280] }, { "name": "fmap_1", "shape": ["unk__...", 56, 56, 24] }, { "name": "fmap_2", "shape": ["unk__...", 14, 14, 80] }, { "name": "fmap_3", "shape": ["unk__...", 7, 7, 1280] }]
  },
  "fmap_layers": [
    { "name": "fmap_1", "keras_layer": "block2b_add", "label": "Early layer: edges & colors", "channels": [17, 8, 10, 18, 12, 3, 13, 5], "shape": ["unk__...", 56, 56, 24] },
    { "name": "fmap_2", "keras_layer": "block4c_add", "label": "Middle layer: textures & parts", "channels": [3, 78, 0, 56, 59, 50, 76, 73], "shape": ["unk__...", 14, 14, 80] },
    { "name": "fmap_3", "keras_layer": "top_activation", "label": "Late layer: object shapes", "channels": [335, 466, 601, 973, 132, 1149, 1226, 758], "shape": ["unk__...", 7, 7, 1280] }
  ],
  "gap_score": { "method": "siamese_probability", "output": "probs", "formula": "100 * probs[0][1]", "meaning": "0 = photos match, 100 = customer photo clearly looks worse" },
  "verdict_threshold": 50,
  "rnn": {
    "file": "rnn.onnx",
    "inputs": [{ "name": "tokens", "shape": ["unk__...", 200], "type": "tensor(int32)" }],
    "outputs": [{ "name": "probs", "shape": ["unk__...", 200] }],
    "type": "LSTM",
    "tokenizer": { "lowercase": true, "pattern": "[a-z0-9']+", "pad_id": 0, "unk_id": 1, "max_tokens": 200, "padding": "post" },
    "read_final_at": "probs[0][n_tokens - 1]"
  },
  "rnn_max_tokens": 200, "rnn_threshold": 0.5
}
```

The demo computes:
- **Photo Gap Score**: `100 * probs[0][1]`.
- **Verdict**: `"Looks worse"` if score >= 50, else `"Matches listing"`.
- **RNN Complaint Probability**: `probs[0][n_tokens - 1]`. Verdict is `"Misleading complaint detected"` if probability >= 0.5.

## 7. Pages (simplified 2026-11-30: 3 pages, less text, more interaction)

Rule of thumb: a hiring manager should get the project in 60 seconds by interacting, not reading.
Max one short sentence per section; anything longer goes behind a toggle. Every technical word uses
`<Term k="...">` (`web/src/components/Term.tsx`, definitions in `web/src/lib/terms.ts`).
The UI says **"Looks worse score"** (never "Photo Gap Score"). One color scale everywhere: blue = low, red = high.

### `/` — Home (the scroll story)
- Scroll cartoon (`DeliveryIntro`), then a centered hero: generic "1 in N products look worse" headline + subline (no scratch card).
- `<CnnStory scrollDriven>` (`web/src/components/story/CnnStory.tsx`): a sticky diagram modeled on the classic
  "input → conv layers → fully connected → output" CNN figure, for our two photos. Scrolling moves through 8 steps:
  photos → layer 1 (edges & colors) → layer 2 (textures) → layer 3 (shapes) → 1,280 numbers per photo → compare →
  answer (`<ResultCard>`) → where it looked (Grad-CAM for examples; a live "difference map" from fmap_3 for uploads).
  Seller and customer photos are two rows through the same CNN (Siamese). Seller feature maps come from a second
  run with the seller photo in both inputs. If an image can't be read into a canvas (CORS), the live layers are
  skipped and the precomputed score + Grad-CAM are shown.
- `<PairPicker>` strip of the 24 example pairs inside the sticky panel; choosing one re-runs the story.
- 3 headline cards + buttons to Try it and Results.

### `/demo` — Photos (CNN)
- **Scroll story first** (`web/src/components/story/learn/LearnCnnStory.tsx` + `Chapters.tsx`): a sticky visual +
  caption (max 2 sentences) driven by Framer Motion `useScroll`, 8 chapters, side progress dots (click = scroll to
  chapter), reduced motion = no animation but chapters still switch, mobile = visual on top, caption below:
  1 one neuron → 2 a neural network (forward pass + error flowing back) → 3 why images break it (224×224×3 flattened)
  → 4 convolution (3×3 edge filter run for real in the browser on a 32×32 copy of the featured customer photo;
  built-in sample image if the photo can't be read because of CORS) → 5 pooling (2×2 max on that feature map)
  → 6 a simple digit CNN (28×28 → conv 16 → 14×14 → conv 36 → 7×7 → flatten → 128 → 0–9) → 7 transfer learning
  (frozen blocks, last blocks unlock) → 8 this project's Siamese model with the featured pair's real photos and score
  + a "Try it with your photos ↓" button that scrolls to `#live-demo`. Project numbers (final pairs, input size,
  embedding size, backbone, the pair's score) come from `pipeline_stats.json` / `products_sample.json`.
- Then the live demo (`#live-demo`): upload a listing photo + a customer photo (or pick an example) → `<CnnStory>`
  with `mode="class"`: technical step titles, Next button, a "Key idea" card per step (`web/src/lib/classConcepts.ts`),
  and a collapsible "basic CNN vs. this project" comparison. Home no longer uses `<CnnStory>`.
- `<WhereItLooked>` under it: "Show where the CNN looked" toggle. Example pairs = precomputed Grad-CAM (red = pushed
  toward "looks worse", blue = didn't matter); uploads = the live difference map from fmap_3 (red = the photos differ
  most), passed up from `<CnnStory onResult>`.
- A card linking to `/reviews`. Photos stay in the browser.

### `/reviews` — Reviews (RNN)
- `<ReviewReader>`: type a review; the LSTM reads it word by word; each word is colored by how much it moved
  P(unhappy) (red = toward unhappy, blue = toward happy). Text-model score bars (F1/accuracy/recall/precision toggle),
  unhappy-review rate by year per product type, RNN key ideas under the hood.

### `/play` — Can you beat the CNN?
- 10 rounds from `products_sample.json` (5 looks worse + 5 match, shuffled). Guess "Matches" / "Looks worse"
  (keys 1/2, Enter = next); reveal the person's label, the CNN's score and an optional Grad-CAM overlay.
  End screen: You vs. CNN, plus the CNN's test AUC from `pipeline_stats.json`.

### `/data` — Behind the data
- Log-scaled funnel (reviews → products → AI-labeled pairs → usable → final → test), photo counts + link survival,
  the 4 product types, the labeling story (gold set → AI agreement ring → scale up), a before/after toggle for
  dropping "different product", the train/val/test split, clickable SQLite tables + a real SQL query, and
  "what went wrong" flip cards. Numbers come from `pipeline_stats.json` and `public/data/behind_the_data.json`
  (which holds the figures from `docs/decisions.md`).

### `/findings` — Results
- Headline cards; 3 simple bar charts (looks worse score by product type, by price, photos vs. text vs. both AUC);
  the embedding map (hover a dot to see the pair).
- Everything technical (data numbers, all 11 models, training curves, lessons) lives in one
  "Show technical details" drawer.

### Shared
- Top nav: Home · Try it · Play · Behind the data · Results. Footer credits "Amazon Reviews 2023 (McAuley Lab, UCSD)".
- `<ResultCard>` sentence format: "Looks worse: the model is 72% sure the customer's photo looks worse than the
  listing." / "Matches: the model is 81% sure the photos match." + Match | Looks worse bar + the human label line.

## 8. Design direction

**Theme: "Reel vs. Real"** — glossy listing photos vs. what actually arrives.

**Hard rule:** No Amazon branding. No Amazon logo, smile arrow, orange-and-navy color scheme, "Prime"-style badges, or Amazon fonts. Generic shopping cues (cardboard, packing tape, barcodes, shipping labels, rubber stamps) are encouraged.

**Core motif:** A split screen.
- **"REEL" side** = the seller's polished photo. Deep charcoal background, cinematic, film-strip frame with sprocket holes.
- **"REAL" side** = the customer's photo. Warm off-white / kraft-paper background, shown as a slightly tilted Polaroid or phone snapshot held on with a strip of tape, light grain.
- Use this split wherever seller and customer photos appear, and in the Home hero.

**Colors** (defined as Tailwind theme tokens and CSS variables, light and dark modes):
- `reel`: charcoal `#16161A`, panel `#232329`, text `#F2F2F0`
- `real`: paper `#F7F3EA`, kraft `#C9A27A`, text `#2B2620`
- `accent`: stamp red `#D6453D`, for scores, highlights, and stamps
- `secondary`: teal `#2A9D8F`, for "matches the listing" / positive states
- Check text contrast meets WCAG AA.

**Fonts** (loaded with `next/font`):
- Headings: bold condensed font (`Oswald` or `Bebas Neue`), cinematic
- Body: `Inter`
- Numbers, labels, barcodes, tracking IDs: `JetBrains Mono` or `IBM Plex Mono`

**Signature components** (in `web/src/components/theme/`):
- `<FilmFrame>`: film-strip border with sprocket holes, for seller photos
- `<Polaroid>`: tilted (random -3 to 3 degrees, fixed per item), tape strip on top, caption area, for customer photos
- `<SplitReelReal>`: left/right (stacked on mobile) container with REEL / REAL labels
- `<Stamp>`: rubber-stamp label, slightly rotated, ink texture. Variants: "AS PICTURED" (teal), "LOOKS WORSE" (red)
- `<ShippingLabel>`: card styled as a shipping label (barcode strip, mono tracking-style ID, "FROM/TO" header), used for stat cards and findings
- `<TapeDivider>`: packing-tape stripe used as a section divider
- `<RevealSlider>`: drag handle that wipes from the seller photo to the customer photo (keyboard-accessible with arrow keys)

**Page-specific direction:**
- **Home:** hero is a large `SplitReelReal` ("What they show you" vs. "What you get"), the headline finding in a `ShippingLabel`, and three CTA buttons.
- **How it works:** show the pipeline as a CONVEYOR BELT in a fulfillment center. Parcels (photos and reviews) move left to right through stations: Intake (raw data) -> Sorting (SQL cleaning) -> Labeling desk (AI-assisted labels) -> Scanner (CNN: the photo passes under a scan beam and turns into a row of numbers) -> Stamping (Photo Gap Score: a Stamp slams down with the score) -> Reading room (RNN: review words scroll past one by one) -> Delivered (findings). Keep the click-a-station side panel and "Play the pipeline" behavior from section 7.
- **Demo:** the result step "unboxes": a box flap opens to reveal the customer photo next to the seller photo, then the Stamp lands.
- **Findings:** product browser cards use `FilmFrame` + `Polaroid` side by side, with `RevealSlider` in the detail view.
- **Model Lab and Method:** calmer and mostly the paper style, with `ShippingLabel` stat cards and mono numbers.

**Motion** (`framer-motion`, 200–600 ms, purposeful only):
- Page transitions: quick film-frame wipe
- Polaroids: slight drop and settle on load
- Stamp: scale-down "thunk" with a tiny shake
- Conveyor: parcels glide between stations
- Respect `prefers-reduced-motion` (instant state changes, no shaking)

**Texture:**
- Subtle paper grain on REAL areas and faint film grain on REEL areas, as lightweight CSS/SVG noise (no large image files).
- Placeholder imagery: neutral gradient boxes labeled "seller photo" / "customer photo" (no real product photos yet).

## 9. Build order (do one step at a time; stop and show the result after each)

1. **Scaffold:** create `web/` with Next.js + TS + Tailwind, nav, footer, empty pages, dark mode.
2. **Data layer:** mock JSON files from §5 and §6 (`placeholder: true`), types, loaders, `<PlaceholderBadge/>`, glossary + `<Term/>`.
3. **How it works:** pipeline diagram + side panel + "Play the pipeline", then each stage animation one by one.
4. **Home page.**
5. **Findings page** with charts and the product browser (mock data).
6. **Model Lab page** (mock data).
7. **Demo in simulation mode:** full stepper UI for both tabs, driven by canned values.
8. **Method page.**
9. **Real models:** wire `onnxruntime-web` to `cnn.onnx`/`rnn.onnx` once they exist in `public/models/`;
   fall back to simulation mode if a file is missing.
10. **Swap in real data:** replace mock JSON with notebook exports; remove placeholder badges automatically.
11. **Polish:** accessibility pass, reduced motion, mobile check, Lighthouse check, README "how to run" section.
12. **Optional deploy:** `vercel` deploy of `web/` (the site is static + in-browser models, so no config changes expected).

## 10. Running locally

```bash
cd web
npm install
npm run dev     # http://localhost:3000
npm run build   # must pass before any step is considered done
```

## 11. When you finish a step

- Run `npm run build` and fix all errors and type errors.
- Summarize what changed in 2–4 bullets and what the next step is.
- If a decision was made (library choice, formula, design change), append one line to `docs/decisions.md`.
