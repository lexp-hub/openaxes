/**
 * @fileoverview 6-Axis Ideological Position Vector Math
 *
 * OpenAxes represents a respondent's political philosophy as a signed 6-dimensional
 * coordinate vector P ∈ [-100, +100]^6 over:
 *   [Sovereignty, Economy, Culture, Progress, Ecology, Justice]
 *
 * Unlike flat Likert surveys that sum every item equally, OpenAxes weights each
 * premise impact by its DAG depth (`getDepthWeight`):
 *   - Tier 1 (Root Axioms): 1.0x
 *   - Tier 2 (Thematic Branches): 1.15x
 *   - Tier 3 (Deep Edge Cases): 1.30x
 *
 * This ensures that concrete trade-offs and edge cases carry slightly higher
 * epistemic weight than abstract opening statements.
 */
import {
  AxisName,
  CORE_AXES_ORDER,
  RecalibrationTargetUpdate,
  VectorImpact,
} from '../dag/types';

export const AXIS_COUNT = CORE_AXES_ORDER.length;

export const AXIS_INDEX_MAP: Record<AxisName, number> = CORE_AXES_ORDER.reduce(
  (acc, axis, idx) => {
    acc[axis] = idx;
    return acc;
  },
  {} as Record<AxisName, number>
);

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function createPositionVector(): Float64Array {
  return new Float64Array(AXIS_COUNT);
}

export function cloneVector(vector: Float64Array): Float64Array {
  return new Float64Array(vector);
}

export function getDepthWeight(tier: 1 | 2 | 3): number {
  switch (tier) {
    case 1:
      return 1.0;
    case 2:
      return 1.15;
    case 3:
      return 1.3;
  }
}

/**
 * Updates the 6-dimensional position vector from a selected premise choice:
 * P_i = clamp(P_i + (Δv_i * w_depth), -100, 100)
 */
export function updatePositionVector(
  positions: Float64Array,
  impacts: readonly VectorImpact[],
  tier: 1 | 2 | 3
): Float64Array {
  const next = cloneVector(positions);
  const wDepth = getDepthWeight(tier);

  for (const impact of impacts) {
    const idx = AXIS_INDEX_MAP[impact.axis];
    if (idx === undefined) continue;
    const current = next[idx] ?? 0;
    next[idx] = clamp(current + impact.delta * wDepth, -100, 100);
  }

  return next;
}

/**
 * Applies retroactive recalibration updates to the position vector.
 */
export function applyRecalibrationToVector(
  positions: Float64Array,
  updates: readonly RecalibrationTargetUpdate[]
): Float64Array {
  const next = cloneVector(positions);

  for (const update of updates) {
    const idx = AXIS_INDEX_MAP[update.axis];
    if (idx === undefined) continue;
    const current = next[idx] ?? 0;
    next[idx] = clamp(current + update.recalibration_factor * 100, -100, 100);
  }

  return next;
}

export function vectorToRecord(vector: Float64Array): Record<AxisName, number> {
  const record = {} as Record<AxisName, number>;
  for (let i = 0; i < CORE_AXES_ORDER.length; i++) {
    const axis = CORE_AXES_ORDER[i]!;
    record[axis] = vector[i] ?? 0;
  }
  return record;
}
