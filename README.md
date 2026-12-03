# CNN + RNN: Amazon Listings vs. Customer Reviews

**Do product photos tell the truth?** This project measures how much online listing photos oversell what customers
actually receive. It compares the seller's photo with customers' own photos and reviews using deep learning
(a CNN with transfer learning, and an RNN), then puts it all in an interactive website where the models run live
in your browser.

**What the model is for:** someone looking at a listing asks, "Will what arrives look like this photo?" That's a real question people can't answer from the listing alone. If there are two different product like Seller photo = headphone and buyer photo is phone case, that test is outside the job, simply that is not what it does. The "same product?" check  isn't the feature; it's a guardrail so the demo doesn't give nonsense answers to nonsense input.

**What it does, step by step:**
1. **Input:** two photos of the *same* product: the seller's listing photo and a customer's real photo.
2. **Reading the photos:** both go through the same CNN (EfficientNet-B0, pretrained on millions of photos and then
   fine-tuned on this project's pairs). Early layers pick up colors and edges, middle layers textures and parts,
   and late layers whole shapes. Each photo ends up as 1,280 numbers, a "fingerprint" of how it looks.
3. **Comparing:** a small layer on top compares the two fingerprints: where they differ, and by how much.
4. **Output:** a **looks worse score** from 0 to 100, meaning how sure the model is that the customer's photo looks
   worse than the listing. 72 means 72% sure. Scores of 50 and above count as "looks worse," below 50 as "matches."
5. **Explanation:** a heatmap shows which parts of each photo pushed the score up (red) and which didn't matter (blue).

**What "looks worse" means here:** the same item, but the real one looks cheaper, duller, flimsier or a different
shade than the listing promised. It does **not** mean "a different product," a damaged box or a bad photo.

**How to read the score:**
- **High (70+):** the model sees a clear gap between the listing and reality.
- **Around 50:** the model isn't sure. That's often the honest answer when the customer photo is dark, blurry or
  taken from an odd angle.
- **Low (under 30):** the customer's photo looks like the listing.

**How reliable is it?** On 132 photo pairs that I labeled by hand (from products the model never saw), it's
better than guessing but far from perfect (AUC 0.65). One customer photo can be thrown off by lighting, background
or a hand in the frame, so treat a single score as a hint, not a verdict. Adding the review text raises the AUC to
0.75, and averaging over many customer photos of the same product should help more (see "What I'd do next").

**What it can't do (yet):** it has no "these are different products" answer. Two unrelated photos still get a score,
usually around 50%, and that score is meaningless. The planned guardrail will catch that case before scoring.

> **Headline finding:** more than 1 in 3 phone cases look worse in real life than in their listing photo
> (35.5% of labeled pairs), compared with fewer than 1 in 10 chargers (8.7%).

Built end to end with free tools only: Google Colab, SQLite, Keras, the free Gemini tier, ONNX and Next.js.

---

## The website

Everything runs in the browser. Uploaded photos and typed reviews never leave your device.

| Page | What you can do |
|---|---|
| **Home** | Scroll through a short story, then scratch off a listing photo to reveal what a customer actually got, with the AI's verdict. |
| **Photos (CNN)** | Upload a listing photo and a customer photo (or pick a real pair) and watch them pass through the CNN step by step: feature maps, the 1,280-number "fingerprint" of each photo, the comparison, the verdict and where the model looked. |
| **Reviews (RNN)** | Type a review and watch the LSTM read it one word at a time. Each word is colored by how much it pushed the review toward unhappy (red) or happy (blue). |
| **Behind the data** | Step through the pipeline (collect → filter → pair → label → clean → split → query), run a real SQL query, see what went wrong and how it was fixed, and read an honest account of how good the models are. |
| **Explore** | Ask the data questions ("Do cheaper items look worse?") and filter the results by product type and price yourself. |

---

## How it works

### 1. Data
- **Source:** [Amazon Reviews 2023](https://amazon-reviews-2023.github.io/) (McAuley Lab, UCSD), categories Electronics
  and Cell Phones & Accessories.
- Kept only reviews where the customer posted a photo, plus each product's listing photos.
- **4 product types** (8 store categories): phone cases, smartwatch bands, earbuds, chargers. Chargers are the
  comparison group: functional products where looks matter less. Screen protectors were left out because clear
  glass shows almost nothing in a photo.
- Everything is stored in one **SQLite** database (products, reviews, images, pairs, labels, scores).

| Step | Count |
|---|---|
| Photo reviews | 169,419 |
| Products in the 4 types | 19,709 |
| Listing / customer photos | 365,936 / 357,060 (100% / 98.4% of links still work) |
| Photo pairs labeled by AI | 2,280 |
| Final labeled pairs | 1,573 (train 1,230 · validation 211 · test 132) |

![Behind the data page: a 7-step pipeline tracker (Collect 169.4k → Filter 19.7k → Pair 2,280 → Label 200 → Clean 1,573 → Split 132 → Query 10) with the Collect step open](docs/images/data-pipeline.png)

*The live pipeline on the site's **Behind the data** page: click any step to see its numbers.*

### 2. Labels (for $0)
- A **pair** = one listing photo + one customer photo of the same product. Label: **match** or **looks worse**.
- I labeled **200 pairs by hand** (175 usable). This "gold set" is the only data the models are tested on.
- **Gemini (free tier)** labeled the rest. It agreed with my labels **87.5%** of the time (Cohen's kappa 0.82, strong).
- A third label, "different product," was dropped: in a hand check, 14 of 20 were just another color of the same listing.
- Pairs are split **by product**, so no product appears in both training and testing.

### 3. Models (all in Keras)
| Model | What it does |
|---|---|
| **Baselines** | Logistic regression and a small neural network on hand-made photo features. |
| **CNN from scratch** | A small Siamese CNN trained only on this data. |
| **CNN with transfer learning** | **EfficientNet-B0** pretrained on ImageNet, fine-tuned (last 40 layers, learning rate 0.00001). The same network reads both photos (Siamese), and a small head compares them. Its "looks worse" probability × 100 is the **looks worse score**. |
| **RNN** | A word-embedding layer + **LSTM** (and a GRU for comparison) reading review text, trained to tell unhappy (1–2★) from happy (4–5★) reviews. Compared against a keyword rule and TF-IDF + logistic regression. |

Training used data augmentation (flips, brightness, contrast), class weights for the rarer "looks worse" label,
dropout and early stopping.

### 4. From notebook to browser
Both models were exported to **ONNX** and run in the browser with **onnxruntime-web**. Every exported model was
checked against the Keras original: max difference 0.000003 (CNN) and 0.000002 (RNN).

---

## Results (honest version)

All scores are on the **132 hand-labeled test pairs** from products the models never saw in training.

**Photos (the hard part).** The CNN is better than guessing but far from perfect.

| Image model | Accuracy | Macro F1 |
|---|---|---|
| Always say "match" | 0.79 | 0.44 |
| Logistic regression (photos) | 0.59 | 0.53 |
| Small NN (photos + review info) | 0.69 | 0.64 |
| CNN from scratch | 0.77 | 0.47 |
| **EfficientNet-B0 (transfer learning)** | **0.70** | **0.59** |

- Accuracy is misleading here: most pairs match, so always saying "match" scores 79%.
- The CNN catches **12 of 28** "looks worse" pairs. When it says "looks worse," it's right about **1 time in 3**.
- **AUC 0.645** (0.5 = coin flip, 1.0 = perfect).
- Transfer learning clearly beat training from scratch, but only tied the best simple baseline. With ~1,200
  AI-labeled training pairs, **the bottleneck is labeled data, not the model**.

**Review text (the easier part).**

| Text model | Accuracy | F1 (unhappy) |
|---|---|---|
| Keyword rule | 0.83 | 0.62 |
| **TF-IDF + logistic regression** | **0.94** | **0.87** |
| GRU | 0.92 | 0.83 |
| LSTM | 0.93 | 0.85 |

TF-IDF slightly beat the RNNs: for "is this review unhappy?", *which* words appear matters more than their order.
The LSTM powers the website because it can show its reading word by word.

**Photos + words together.** On the test pairs, the "looks worse" AUC is 0.645 for photos alone, 0.653 for
review text alone, and **0.748 for both combined**. Photos and words each catch something the other misses.

**In one line:** *Photo model AUC 0.65; combined with review text AUC 0.75, on a held-out human-labeled test set.*

---

## What the data says

| Product type | Looks worse score (0–100) | Pairs labeled "looks worse" | Reviews read as unhappy | Avg rating |
|---|---|---|---|---|
| Phone cases | 51.4 | 35.5% | 30.4% | 3.75 |
| Smartwatch bands | 51.0 | 30.9% | 17.3% | 4.23 |
| Earbuds | 34.5 | 16.2% | 16.9% | 4.18 |
| Chargers | 19.5 | 8.7% | 16.4% | 4.32 |

1. **Phone cases and watch bands oversell the most; chargers the least.** This matches the keyword analysis of
   review text ("not as pictured" complaints).
2. **Cheaper items look worse in photos:** score 51.7 under $10 → 30.7 at $40+. But **written complaints stay flat**
   (23–25% of reviews in every price band), so buyers of cheap items seem to expect less.
3. **Watch bands look as bad as phone cases in photos, but buyers complain much less** (17% vs. 30%).

Caveats: these averages include training pairs, and price overlaps with product type.

---

## Limitations
- Small labeled set (175 hand-labeled pairs, only 28 "looks worse" in the test set), so every number has wide error bars.
- Training labels come from an AI labeler, and "looks worse" is partly subjective.
- Customer photos vary a lot (lighting, angle, hands, background), and a single photo pair is noisy.
- The CNN only knows "same product: does it look worse?" It wasn't trained to recognize two different products.
- Data ends in 2023 and covers 4 product types only.

## What I'd do next
- **Product-level "Reality score":** score every customer photo and review of a product and combine them, since
  shoppers judge a listing from many photos, not one.
- More hand labels, especially "looks worse" examples.
- Crop the product out of each photo before comparing, to remove background and lighting noise.
- A guard that flags pairs that aren't the same product.

---

## Run it yourself

### Website
```bash
cd web
npm install
npm run dev
```
Open http://localhost:3000. The models (`web/public/models/`) and data (`web/public/data/`) are already included.

### Notebooks (Google Colab, free GPU)
Run in order, with a Google Drive folder `MyDrive/reel_vs_real`:

| Notebook | What it does |
|---|---|
| `01_data_setup` | Download the data, filter it, load it into SQLite, test and download images |
| `02_explore` | Charts and complaint keywords by product type and price |
| `03_labels` | Build photo pairs, hand-label a gold set, label the rest with Gemini (free tier) |
| `04_baselines` | Hand-made photo features + logistic regression and a small neural network |
| `05_cnn` | CNN from scratch, EfficientNet-B0 transfer learning and fine-tuning, looks worse score |
| `06_rnn` | Tokenizer, TF-IDF baseline, GRU and LSTM, words vs. photos comparison |
| `07_export` | Grad-CAM, feature maps, t-SNE map, ONNX export, website JSON files |

The Gemini API key goes in Colab **Secrets** as `GEMINI_API_KEY`; it's never written in a notebook.

### Tech stack
Python · SQLite · Keras/TensorFlow · scikit-learn · Gemini API (free tier) · ONNX · Next.js · TypeScript ·
Tailwind CSS · Framer Motion · Recharts · onnxruntime-web

---

## Repository layout
```
notebooks/          Colab notebooks (01–07)
web/                Next.js website
  public/data/      JSON exported by the notebooks (stats, findings, examples, model results)
  public/models/    cnn.onnx, rnn.onnx, vocab.json, model_meta.json
  src/              pages, components and in-browser model code
docs/decisions.md   running log of decisions and results
AGENTS.md           spec used to build the website with AI coding agents
```

## Credits
Data: Amazon Reviews 2023, McAuley Lab, UC San Diego (Hou et al., 2024). Product photos are shown by their
original links and are not stored in this repository. This project is not affiliated with Amazon.
