import {
  AnchorMatch,
  CORE_AXES_ORDER,
  CompassPoint,
  TheoreticalAnchor,
} from '../dag/types';
import { computeAggregateMeanDoubt } from './doubt';
import { AXIS_COUNT, AXIS_INDEX_MAP, clamp } from './vector';

/**
 * Normalizes a 6-element weight vector such that sum(|w_i|) = 1.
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
 * Canopy X-axis projection: Material & Ecological Allocation
 * (-100 Commons / Limits <-> +100 Markets / Extraction)
 */
export const DEFAULT_COMPASS_X_WEIGHTS = normalizeProjectionWeights(
  new Float64Array([
    0.0,   // Sovereignty
    0.75,  // Economy (-100 Commons, +100 Markets)
    0.0,   // Culture
    0.1,   // Progress
    -0.15, // Ecology (-100 Human Utility, +100 Ecological Limits)
    0.0,   // Justice
  ])
);

/**
 * Canopy Y-axis projection: Sovereignty & Social Autonomy
 * (-100 Centralized / Traditional / Retributive <-> +100 Distributed / Pluralist / Restorative)
 */
export const DEFAULT_COMPASS_Y_WEIGHTS = normalizeProjectionWeights(
  new Float64Array([
    0.6,  // Sovereignty
    0.0,  // Economy
    0.2,  // Culture
    0.0,  // Progress
    0.0,  // Ecology
    0.2,  // Justice
  ])
);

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
