// Plain-English definitions used by the <Term> tooltip everywhere on the site.
export const TERMS = {
  score: {
    label: "Looks worse score",
    def: "How sure the model is that the customer's photo looks worse than the seller's listing photo. 72 = 72% sure.",
  },
  match: {
    label: "Match",
    def: "The customer's photo looks like what the listing showed.",
  },
  cnn: {
    label: "CNN",
    def: "A model that reads a picture in layers: first colors and edges, then textures, then whole shapes.",
  },
  transfer: {
    label: "Transfer learning",
    def: "We started from a model that had already learned from millions of photos, then taught it our task.",
  },
  fmap: {
    label: "Feature map",
    def: "What one filter inside the CNN 'lights up' on. Red = it found its pattern there, blue = it didn't.",
  },
  embedding: {
    label: "Embedding",
    def: "A list of numbers that sums up how a photo looks. Similar-looking photos get similar numbers.",
  },
  siamese: {
    label: "Siamese model",
    def: "The same CNN looks at both photos the same way, then a small layer compares the two results.",
  },
  gradcam: {
    label: "Heatmap (Grad-CAM)",
    def: "Red = the part of the photo that pushed the score toward 'looks worse'. Blue = parts that didn't matter.",
  },
  diffmap: {
    label: "Difference map",
    def: "Where the CNN's view of the two photos differs most. Red = big difference, blue = they look alike there.",
  },
  rnn: {
    label: "RNN / LSTM",
    def: "A model that reads a review one word at a time and remembers what came before.",
  },
  auc: {
    label: "AUC",
    def: "How well a score separates two groups. 0.5 = coin flip, 1.0 = perfect.",
  },
  neuron: {
    label: "Neuron",
    def: "The smallest unit of a neural network: it multiplies its inputs by weights, adds them up and passes the total through an activation.",
  },
  weights: {
    label: "Weights",
    def: "The numbers a network learns: each one says how much an input matters.",
  },
  activation: {
    label: "Activation",
    def: "A simple rule (like 'negative becomes 0') that decides how strongly a neuron fires.",
  },
  convolution: {
    label: "Convolution",
    def: "Sliding a small filter over an image and recording how well each spot matches the filter's pattern.",
  },
  pooling: {
    label: "Pooling",
    def: "Shrinking a feature map by keeping only the strongest value in each small patch.",
  },
  f1: {
    label: "F1 score",
    def: "One number for how well a model finds the cases it's looking for, balancing misses and false alarms. 1.0 = perfect.",
  },
} as const;

export type TermKey = keyof typeof TERMS;
