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
  QuestionNode,
  RecalibrationEvent,
  RecalibrationTargetUpdate,
  ResponseRecord,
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

/**
 * Computes the normalized 6-dimensional position vector across all answered
 * nodes using directional exposure normalization.
 *
 * Raw additive clamping clips moderate views to ±100 as session length grows
 * (Bodhi 30, Irminsul 72, Yggdrasil 135). Here each axis's accumulated weighted
 * delta is divided by the maximum weighted delta reachable in that direction
 * across the answered nodes (with a floor of 55 to avoid wild swings early on),
 * scaled by 104 so consistent strong choices still reach ±95..±100 while
 * moderate choices stay faithfully centered. Retroactive recalibration grafts
 * are applied on top.
 */
export function computeNormalizedPositionVector(
  responses: readonly ResponseRecord[],
  nodeMap: ReadonlyMap<string, QuestionNode>,
  recalibrationEvents: readonly RecalibrationEvent[] = []
): Float64Array {
  const sum = new Float64Array(AXIS_COUNT);
  const posCap = new Float64Array(AXIS_COUNT);
  const negCap = new Float64Array(AXIS_COUNT);

  for (const r of responses) {
    const node = nodeMap.get(r.node_id);
    if (!node) continue;
    const choice = node.choices.find((c) => c.choice_id === r.choice_id);
    if (!choice) continue;

    const w = getDepthWeight(node.tier);
    const nPos = new Float64Array(AXIS_COUNT);
    const nNeg = new Float64Array(AXIS_COUNT);

    for (const c of node.choices) {
      for (const imp of c.vector_impacts) {
        const idx = AXIS_INDEX_MAP[imp.axis];
        if (idx === undefined) continue;
        const val = imp.delta * w;
        if (val > nPos[idx]!) nPos[idx] = val;
        if (val < nNeg[idx]!) nNeg[idx] = val;
      }
    }

    for (let i = 0; i < AXIS_COUNT; i++) {
      posCap[i] = (posCap[i] ?? 0) + (nPos[i] ?? 0);
      negCap[i] = (negCap[i] ?? 0) + Math.abs(nNeg[i] ?? 0);
    }

    for (const imp of choice.vector_impacts) {
      const idx = AXIS_INDEX_MAP[imp.axis];
      if (idx === undefined) continue;
      sum[idx] = (sum[idx] ?? 0) + imp.delta * w;
    }
  }

  let base: Float64Array = new Float64Array(AXIS_COUNT);
  for (let i = 0; i < AXIS_COUNT; i++) {
    const s = sum[i] ?? 0;
    const pCap = posCap[i] ?? 0;
    const nCap = negCap[i] ?? 0;
    const dirCap = s >= 0 ? pCap : nCap;
    const symCap = 0.5 * (pCap + nCap);
    const denom = Math.max(55, dirCap, 0.9 * symCap);
    base[i] = clamp((s / denom) * 104, -100, 100);
  }

  for (const ev of recalibrationEvents) {
    base = applyRecalibrationToVector(base, ev.applied_updates);
  }

  return base;
}
