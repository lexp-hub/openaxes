export const CORE_AXES_ORDER = [
  'Sovereignty',
  'Economy',
  'Culture',
  'Progress',
  'Ecology',
  'Justice',
] as const;

export type AxisName = (typeof CORE_AXES_ORDER)[number];

export type TestMode = 'bodhi' | 'irminsul' | 'yggdrasil';

export interface AxisDefinition {
  id: string;
  name: AxisName;
  negative_pole: string;
  positive_pole: string;
  description: string;
  theoretical_anchors: string[];
}

export interface VectorImpact {
  axis: AxisName;
  delta: number;
}

export interface PremiseChoice {
  choice_id: string;
  label: string;
  reasoning: string;
  vector_impacts: VectorImpact[];
  doubt_modifier?: number;
  next_node_id?: string;
}

export interface QuestionNode {
  node_id: string;
  tier: 1 | 2 | 3;
  category: AxisName;
  prompt: string;
  epistemic_context: string;
  choices: PremiseChoice[];
}

export interface RecalibrationAntecedent {
  node_id: string;
  choice_ids: string[];
}

export interface RecalibrationTargetUpdate {
  axis: AxisName;
  recalibration_factor: number;
  uncertainty_penalty: number;
}

export type TensionType =
  | 'institutional_tradeoff'
  | 'normative_tension'
  | 'potential_inconsistency'
  | 'logical_contradiction';

export type SubjectiveConfidence = 1 | 2 | 3;

export interface RecalibrationRule {
  rule_id: string;
  description: string;
  tension_type?: TensionType;
  antecedent_conditions: RecalibrationAntecedent;
  target_updates: RecalibrationTargetUpdate[];
}

export type AnchorPrevalence = 'mainstream' | 'established' | 'niche';

export interface TheoreticalAnchor {
  anchor_id: string;
  label: string;
  school_of_thought: string;
  thinker_name: string;
  thinker_role: string;
  primary_texts: string[];
  target_vector: Partial<Record<AxisName, number>>;
  euclidean_threshold: number;
  prevalence?: AnchorPrevalence;
}

export interface ResponseRecord {
  node_id: string;
  tier: 1 | 2 | 3;
  category: AxisName;
  choice_id: string;
  choice_label: string;
  timestamp: number;
  triggered_route?: string;
  subjective_confidence?: SubjectiveConfidence;
}

export interface RecalibrationEvent {
  rule_id: string;
  description: string;
  tension_type?: TensionType;
  triggered_by_node: string;
  triggered_by_choice: string;
  applied_updates: RecalibrationTargetUpdate[];
}

export interface ModeConfig {
  mode: TestMode;
  label: string;
  targetNodes: number;
  maxDepth: 1 | 2 | 3;
  recalibrationMode: 'axiomatic' | 'single-tier' | 'continuous';
  recalibrationLabel: string;
  epistemicTarget: string;
  description: string;
}

export interface AnchorMatch {
  anchor: TheoreticalAnchor;
  distance: number;
  withinThreshold: boolean;
  confidenceScore: number;
  rawSimilarityPct?: number;
}

export interface CompassPoint {
  x: number;
  y: number;
}
