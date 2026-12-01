export interface PipelineStats {
  placeholder: boolean;
  generated_at: string;
  data: {
    reviews_in_database: number;
    photo_reviews_kept: number;
    products_kept: number;
    product_types: string[];
    seller_images: number;
    customer_images: number;
    link_survival_pct: {
      customer: number;
      seller: number;
    };
  };
  labeling: {
    gold_set_size: number;
    ai_labeled_pairs: number;
    ai_model: string;
    ai_agreement_with_gold_pct: number;
    cohens_kappa: number;
    final_pairs: number;
    split: {
      train: number;
      val: number;
      test: number;
    };
    label_classes: string[];
  };
  cnn: {
    backbone: string;
    input_size: number;
    embedding_dim: number;
    test_f1: number;
    test_auc: number;
  };
  rnn: {
    type: string;
    max_tokens: number;
    test_f1: number;
    reviews_used: number;
  };
  text_photo_combined_auc: number;
  findings_headline: string;
}

export interface FindingsCategory {
  category: string;
  products: number;
  pairs: number;
  photo_gap_score: number;
  looks_worse_pct: number;
  complaint_rate_pct: number;
  avg_rating: number;
}

export interface FindingsPriceBand {
  band: string;
  pairs: number;
  photo_gap_score: number;
  complaint_rate_pct: number;
}

export interface FindingsComplaintTrend {
  year: number;
  category: string;
  complaint_rate_pct: number;
  reviews: number;
}

export interface FindingsGapVsRating {
  parent_asin: string;
  photo_gap_score: number;
  avg_rating: number;
  category: string;
}

export interface TextVsPhotoAuc {
  signal: string;
  auc: number;
}

export interface HeadlineFinding {
  title: string;
  detail: string;
  stat: string;
}

export interface FindingsData {
  placeholder: boolean;
  generated_at: string;
  note?: string;
  by_category: FindingsCategory[];
  by_price_band: FindingsPriceBand[];
  complaint_trend: FindingsComplaintTrend[];
  gap_vs_rating: FindingsGapVsRating[];
  text_vs_photo_auc: TextVsPhotoAuc[];
  headline_findings: HeadlineFinding[];
}

export interface ProductPair {
  pair_id: number;
  parent_asin: string;
  title: string;
  category: string;
  price: number | null; // 4 of the 24 sampled products have no listed price
  featured?: boolean;
  seller_images: string[];
  customer_images: string[];
  human_label: "match" | "looks_worse";
  photo_gap_score: number;
  complaint_rate_pct: number;
  review_complaint_pct: number;
  review_rating: number;
  avg_rating: number;
  example_complaint: string;
  gradcam: {
    seller: number[][];
    customer: number[][];
  };
}

export interface ProductsSampleData {
  placeholder: boolean;
  generated_at: string;
  source: string;
  gradcam_note?: string;
  products: ProductPair[];
}

export interface EmbeddingPoint {
  x: number;
  y: number;
  parent_asin: string;
  source: "seller" | "customer";
  category: string;
  pair_id: number;
  label: "match" | "looks_worse" | string;
  image_url: string;
  photo_gap_score: number;
}

export interface EmbeddingMapData {
  placeholder: boolean;
  generated_at: string;
  method: string;
  note?: string;
  points: EmbeddingPoint[];
}

export interface ModelItem {
  name: string;
  family: string;
  task: "image" | "text";
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface ConfusionMatrixItem {
  labels: string[];
  matrix: number[][];
}

export interface TrainingHistoryItem {
  epoch: number[];
  train_loss: number[];
  val_loss: number[];
  val_f1?: number[];
  unfrozen_at_epoch?: number;
}

export interface LayerArchitecture {
  name: string;
  type: string;
  output_shape: number[];
  params: number;
  trainable: boolean;
}

export interface ModelResultsData {
  placeholder: boolean;
  generated_at: string;
  task_image: string;
  task_text: string;
  test_sets: {
    image: string;
    text: string;
  };
  best_image_model: string;
  models: ModelItem[];
  confusion_matrices: Record<string, ConfusionMatrixItem>;
  training_history: Record<string, TrainingHistoryItem>;
  architecture: Record<string, LayerArchitecture[]>;
  text_vs_photo_auc: TextVsPhotoAuc[];
  lessons: string[];
}

export interface FMapLayerMeta {
  name: string;
  keras_layer: string;
  label: string;
  channels: number[];
  shape: (number | string)[];
}

export interface ModelMeta {
  placeholder: boolean;
  generated_at?: string;
  framework: string;
  input_size: number;
  input_layout: string;
  input_range: [number, number];
  labels: string[];
  cnn: {
    file: string;
    inputs: { name: string; shape: (number | string)[]; type: string }[];
    outputs: { name: string; shape: (number | string)[] }[];
    notes?: string;
  };
  fmap_layers: FMapLayerMeta[];
  gap_score: {
    method: string;
    output: string;
    formula: string;
    meaning: string;
  };
  verdict_threshold: number;
  rnn: {
    file: string;
    inputs: { name: string; shape: (number | string)[]; type: string }[];
    outputs: { name: string; shape: (number | string)[] }[];
    type: string;
    tokenizer: {
      lowercase: boolean;
      pattern: string;
      pad_id: number;
      unk_id: number;
      max_tokens: number;
      padding: string;
    };
    read_final_at: string;
  };
  rnn_max_tokens: number;
  rnn_threshold: number;
}
