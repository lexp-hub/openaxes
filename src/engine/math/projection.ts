import {
  AnchorMatch,
  CORE_AXES_ORDER,
  CompassPoint,
  TheoreticalAnchor,
} from '../dag/types';
import { computeAggregateMeanDoubt } from './doubt';
import { AXIS_COUNT, AXIS_INDEX_MAP, clamp } from './vector';

/**
 * Normalizes a 10-element weight vector such that sum(|w_i|) = 1.
 */
export function normalizeProjectionWeights(weights: Float64Array): Float64Array {
  const normalized = new Float64Array(AXIS_COUNT);
  let absSum = 0;
  for (let i = 0; i < AXIS_COUNT; i++) {
    absSum += Math.abs(weights[i] ?? 0);
  }
  if (absSum === 0) {
    normalized[0] = 1;
    return normalized;
  }
  for (let i = 0; i < AXIS_COUNT; i++) {
    normalized[i] = (weights[i] ?? 0) / absSum;
  }
  return normalized;
}

/**
 * Default X-axis projection: Economic & Material Allocation plane
 * (-100 Collectivist / Commons <-> +100 Market / Industrial / Enclosed IP)
 */
export const DEFAULT_COMPASS_X_WEIGHTS = normalizeProjectionWeights(
  new Float64Array([
    0.0,   // Sovereignty
    0.65,  // Resource Allocation (-100 Collective, +100 Market)
    0.0,   // Social Ordering
    0.0,   // International Order
    0.05,  // Epistemic Progress
    -0.05, // Ecology & Biome
    0.0,   // Justice & Penal Theory
    0.0,   // Epistemic Institutionalism
    -0.1,  // Labor & Production (-100 Productivist, +100 Degrowth)
    -0.15, // Information Architecture (-100 Enclosed IP, +100 Open Commons)
  ])
);

/**
 * Default Y-axis projection: Sovereignty & Social Autonomy plane
 * (-100 Centralist / Traditional / Retributive <-> +100 Polycentric / Pluralist / Restorative)
 */
export const DEFAULT_COMPASS_Y_WEIGHTS = normalizeProjectionWeights(
  new Float64Array([
    0.55, // Sovereignty (-100 State Centralism, +100 Polycentric Anarchism)
    0.0,  // Resource Allocation
    0.2,  // Social Ordering
    0.1,  // International Order
    0.0,  // Epistemic Progress
    0.0,  // Ecology & Biome
    0.15, // Justice & Penal Theory
    0.0,  // Epistemic Institutionalism
    0.0,  // Labor & Production
    0.0,  // Information Architecture
  ])
);

/**
 * Projects a 10D vector V onto a 2D orthogonal plane:
 * X_proj = sum(w_x,i * V_i), Y_proj = sum(w_y,i * V_i)
 */
export function projectToCompass(
  positions: Float64Array,
  xWeights: Float64Array = DEFAULT_COMPASS_X_WEIGHTS,
  yWeights: Float64Array = DEFAULT_COMPASS_Y_WEIGHTS
): CompassPoint {
  const normX = normalizeProjectionWeights(xWeights);
  const normY = normalizeProjectionWeights(yWeights);

  let x = 0;
  let y = 0;
  for (let i = 0; i < AXIS_COUNT; i++) {
    const v = positions[i] ?? 0;
    x += (normX[i] ?? 0) * v;
    y += (normY[i] ?? 0) * v;
  }

  return {
    x: clamp(x, -100, 100),
    y: clamp(y, -100, 100),
  };
}

/**
 * Computes weighted Euclidean distance penalized by aggregate epistemic doubt:
 * Distance(V, Anchor_k) = sqrt(sum(w_axis,i * (V_i - Anchor_k,i)^2)) * (1 + (D_bar / 100))
 * Weights are normalized over the axes specified in Anchor_k.target_vector so
 * anchors with partial axis specifications remain comparable.
 */
export function computeAnchorDistance(
  positions: Float64Array,
  doubt: Float64Array,
  anchor: TheoreticalAnchor,
  axisWeights?: Float64Array
): number {
  const entries = Object.entries(anchor.target_vector) as [
    (typeof CORE_AXES_ORDER)[number],
    number,
  ][];

  if (entries.length === 0) {
    return Number.POSITIVE_INFINITY;
  }

  let weightSum = 0;
  for (const [axis] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    weightSum += axisWeights ? Math.max(0, axisWeights[idx] ?? 1) : 1;
  }

  if (weightSum === 0) {
    return Number.POSITIVE_INFINITY;
  }

  let squaredSum = 0;
  for (const [axis, targetValue] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    const w = (axisWeights ? Math.max(0, axisWeights[idx] ?? 1) : 1) / weightSum;
    const diff = (positions[idx] ?? 0) - targetValue;
    squaredSum += w * diff * diff;
  }

  const dBar = computeAggregateMeanDoubt(doubt);
  return Math.sqrt(squaredSum) * (1 + dBar / 100);
}

export function rankTheoreticalAnchors(
  positions: Float64Array,
  doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[],
  axisWeights?: Float64Array
): AnchorMatch[] {
  return anchors
    .map((anchor) => {
      const distance = computeAnchorDistance(positions, doubt, anchor, axisWeights);
      const withinThreshold = distance <= anchor.euclidean_threshold;
      const confidenceScore = clamp(
        100 * Math.exp(-distance / Math.max(anchor.euclidean_threshold * 1.5, 1)),
        0,
        100
      );
      return {
        anchor,
        distance,
        withinThreshold,
        confidenceScore,
      };
    })
    .sort((a, b) => a.distance - b.distance);
}
