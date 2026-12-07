export const CORE_AXES_ORDER = [
  'Sovereignty',
  'Resource Allocation',
  'Social Ordering',
  'International Order',
  'Epistemic Progress',
  'Ecology & Biome',
  'Justice & Penal Theory',
  'Epistemic Institutionalism',
  'Labor & Production',
  'Information Architecture',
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

export interface ConditionalRoute {
  /** Inclusive [min, max] range on the [-100, 100] scaled response (r * 100) */
  trigger_range: [number, number];
  next_node_id: string;
}

export interface QuestionNode {
  node_id: string;
  tier: 1 | 2 | 3;
  category: AxisName;
  prompt: string;
  epistemic_context: string;
  vector_impacts: VectorImpact[];
  doubt_modifier: number;
  conditional_routes: ConditionalRoute[];
}

export interface RecalibrationAntecedent {
  node_id: string;
  selected_range: [number, number];
}

export interface RecalibrationTargetUpdate {
  axis: AxisName;
  recalibration_factor: number;
  uncertainty_penalty: number;
}

export interface RecalibrationRule {
  rule_id: string;
  description: string;
  antecedent_conditions: RecalibrationAntecedent;
  target_updates: RecalibrationTargetUpdate[];
}

export interface TheoreticalAnchor {
  anchor_id: string;
  label: string;
  school_of_thought: string;
  primary_texts: string[];
  target_vector: Partial<Record<AxisName, number>>;
  euclidean_threshold: number;
}

export interface ResponseRecord {
  node_id: string;
  tier: 1 | 2 | 3;
  /** Normalized response magnitude in [-1, 1] */
  magnitude: number;
  /** Timestamp (epoch ms) recorded locally in memory */
  timestamp: number;
  /** Branch route triggered by this response, if any */
  triggered_route?: string;
}

export interface RecalibrationEvent {
  rule_id: string;
  description: string;
  triggered_by_node: string;
  applied_updates: RecalibrationTargetUpdate[];
}

export interface ModeConfig {
  mode: TestMode;
  label: string;
  targetNodes: number;
  maxDepth: 1 | 2 | 3;
  recalibrationMode: 'disabled' | 'single-tier' | 'continuous';
  epistemicTarget: string;
  description: string;
}

export interface AnchorMatch {
  anchor: TheoreticalAnchor;
  distance: number;
  withinThreshold: boolean;
  confidenceScore: number;
}

export interface CompassPoint {
  x: number;
  y: number;
}
