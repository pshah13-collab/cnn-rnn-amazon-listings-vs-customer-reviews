// Deep learning concepts, each tied to where it shows up in this project.
// `source` is an internal note of where the concept was studied (not shown on the site).

export interface ClassConcept {
  concept: string;
  classSays: string;
  inProject: string;
  source: string;
  beyondClass?: string; // shown as "Going further"
}

// One card per step of the CNN story (same order as the 8 steps)
export const CNN_STEP_CONCEPTS: ClassConcept[] = [
  {
    concept: "Input, resize & rescale + data augmentation",
    classSays:
      "Every image enters the network at one fixed size. Data augmentation adds realistic variants (flips, brightness, rotations) to reduce overfitting.",
    inProject:
      "Both photos are resized to 224×224×3. In training I added random flips, brightness and contrast changes so the model couldn't memorize photos.",
    source: "Transfer Learning lecture (Data Augmentation) · Data Augmentation with Keras notebook",
  },
  {
    concept: "Convolution: kernel → feature map",
    classSays:
      "A small kernel (filter) slides over the image looking for one pattern. The output is a feature map (filtered image).",
    inProject: "Each tile is one feature map from an early EfficientNet-B0 block: 56×56 pixels, 24 filters.",
    source: "Convolutional Neural Networks lecture (Convolution) · CNN Visualization notebook",
  },
  {
    concept: "Pooling (subsampling)",
    classSays:
      "Subsampling the pixels doesn't change the object but leaves fewer parameters. The image gets smaller and smaller, but deeper and deeper.",
    inProject: "From layer 1 to layer 2 the maps shrink from 56×56 to 14×14 while the filters grow from 24 to 80.",
    source: "Convolutional Neural Networks lecture (Pooling) · Transfer Learning lecture (Typical CNN architectures)",
  },
  {
    concept: "Why deep learning: automatic representation learning",
    classSays:
      "Traditional ML needs experts to hand-make features. Deep learning learns its own features from the raw pixels.",
    inProject:
      "My baseline models used hand-made photo features. The CNN learns its own: by layer 3 it has 1,280 shape detectors on a 7×7 grid.",
    source: "Why Deep Learning lecture · Neural Network lecture (Limitations of regression)",
  },
  {
    concept: "Transfer learning (feature extraction)",
    classSays:
      "Not enough labeled data? Reuse a CNN pretrained on ImageNet (1.2M images), freeze it, and use it to extract features for the new task.",
    inProject:
      "I had only 1,573 labeled pairs, so I started from EfficientNet-B0 pretrained on ImageNet. Each photo becomes 1,280 numbers.",
    source: "Transfer Learning lecture (Feature Extraction) · Transfer Learning with Keras notebook",
    beyondClass: "Global average pooling instead of Flatten, and EfficientNet, a newer and more efficient architecture than classics like VGG or ResNet.",
  },
  {
    concept: "Fine-tuning, dropout & early stopping",
    classSays:
      "Fine-tuning unfreezes a few top layers and trains them with the new dense layers. Early stopping halts training when validation loss stops improving.",
    inProject:
      "I unfroze the last 40 layers with a tiny learning rate (0.00001), used dropout 0.4, and early stopping kept the best epoch (about 2) before overfitting.",
    source: "Transfer Learning lecture (Fine-Tuning) · Neural Network lecture (Hyperparameters: Epoch)",
    beyondClass:
      "A Siamese design: the same CNN reads both photos, then their difference and product are compared by a dense layer.",
  },
  {
    concept: "Output layer: softmax + cross entropy",
    classSays: "For classification, softmax turns the last layer's scores into probabilities that add up to 1, trained with cross entropy.",
    inProject:
      "2 outputs (match, looks worse). Looks-worse pairs are rarer, so I gave them more weight in training (class weights).",
    source: "Neural Network lecture (Multi-class classification: softmax, cross entropy)",
  },
  {
    concept: "Post-analysis: looking inside the model",
    classSays: "After training, visualize the feature maps of each layer to see what the network has learned.",
    inProject:
      "Beyond feature maps, the heatmap shows which parts of each photo pushed the answer toward 'looks worse'.",
    source: "CNN Visualization notebook (Post-analysis)",
    beyondClass: "Grad-CAM heatmaps (for example pairs) and a live difference map (for your uploads).",
  },
];

// Side-by-side: a basic digit CNN vs. the one in this project
export const CLASS_VS_PROJECT = {
  classModel: [
    "28×28×1 handwritten digit",
    "Conv 16 filters (5×5) → MaxPool → 14×14",
    "Conv 36 filters → MaxPool → 7×7",
    "Flatten → Dense 128 → Dropout 0.2",
    "Softmax: 10 digits",
  ],
  projectModel: [
    "Two 224×224×3 product photos",
    "EfficientNet-B0 (pretrained): many conv blocks",
    "56×56×24 → 14×14×80 → 7×7×1280",
    "Global average pooling → 1,280 numbers per photo → compare → Dense 128 → Dropout 0.4",
    "Softmax: match / looks worse",
  ],
  source: "Convolutional Neural Network with Keras notebook",
};

// Cards for the review model on the Try it page
export const RNN_CONCEPTS: ClassConcept[] = [
  {
    concept: "Sequential data",
    classSays: "In sequential data the order matters. CNNs are made for images; RNNs are made for sequences like words.",
    inProject: "A review is a sequence of words: 'not good' and 'good, not bad' mean different things.",
    source: "Recurrent Neural Networks lecture (Sequential data)",
  },
  {
    concept: "Tokenization & padding",
    classSays: "Turn each word into an ID number, then pad or cut every review to the same length.",
    inProject: "A 20,000-word vocabulary (unknown words → 1). Reviews padded or cut to 200 words; your browser does the same.",
    source: "RNN for Natural Language Processing notebook (Tokenization, Padding)",
  },
  {
    concept: "Embedding layer",
    classSays: "Each word ID becomes a small vector; words with similar meaning (good, great) end up close together.",
    inProject: "Each word becomes 64 numbers, learned from about 33,000 reviews.",
    source: "RNN for Natural Language Processing notebook (Learned Embeddings)",
  },
  {
    concept: "LSTM vs. GRU (short-term memory)",
    classSays:
      "Plain RNNs forget the start of long sequences. LSTM adds long-term memory; GRU is a faster version of LSTM.",
    inProject: "I trained both: LSTM F1 0.85, GRU 0.83. A simple TF-IDF baseline still scored 0.87.",
    source: "Recurrent Neural Networks lecture (Short-term memory problem)",
  },
  {
    concept: "Sigmoid + binary cross entropy",
    classSays: "For yes/no prediction, the output layer uses a sigmoid and is trained with binary cross entropy.",
    inProject: "One sigmoid output: the chance a review is unhappy (1–2 stars vs. 4–5 stars).",
    source: "Neural Network lecture (Binary classification)",
  },
];
