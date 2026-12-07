import { RecalibrationTargetUpdate, VectorImpact } from '../dag/types';
import { AXIS_COUNT, AXIS_INDEX_MAP, clamp, cloneVector } from './vector';

export const DEFAULT_DECAY_RATE = 0.22;
export const DEFAULT_CONTRADICTION_PENALTY = 12.0;

export function createDoubtVector(): Float64Array {
  const doubt = new Float64Array(AXIS_COUNT);
  doubt.fill(100);
  return doubt;
}

/**
 * Updates the 10-dimensional epistemic doubt vector using:
 * D_i = clamp(D_i * (1 - λ_eff * |r|) + (ψ_contradiction * |sign(r * Δv_i) - sign(P_bar_i)|), 0, 100)
 * Contradiction surge is evaluated only when an axis already has a non-zero historical mean
 * and the current response is non-zero.
 */
export function updateDoubtVector(
  doubt: Float64Array,
  historicalPositions: Float64Array,
  impacts: readonly VectorImpact[],
  responseMagnitude: number,
  doubtModifier = 1.0,
  decayRate = DEFAULT_DECAY_RATE,
  contradictionPenalty = DEFAULT_CONTRADICTION_PENALTY
): Float64Array {
  const next = cloneVector(doubt);
  const r = clamp(responseMagnitude, -1, 1);
  const absR = Math.abs(r);
  const effectiveDecay = clamp(decayRate * clamp(doubtModifier, 0.1, 2.0), 0, 0.95);

  for (const impact of impacts) {
    const idx = AXIS_INDEX_MAP[impact.axis];
    if (idx === undefined) continue;

    const currentDoubt = next[idx] ?? 100;
    const pBar = historicalPositions[idx] ?? 0;
    const effectiveDirection = Math.sign(r * impact.delta);
    const historicalSign = Math.sign(pBar);

    const contradictionDelta =
      historicalSign !== 0 && effectiveDirection !== 0
        ? contradictionPenalty * Math.abs(effectiveDirection - historicalSign)
        : 0;

    const decayed = currentDoubt * (1 - effectiveDecay * absR);
    next[idx] = clamp(decayed + contradictionDelta, 0, 100);
  }

  return next;
}

/**
 * Applies uncertainty penalties from retroactive recalibration rules.
 */
export function applyRecalibrationToDoubt(
  doubt: Float64Array,
  updates: readonly RecalibrationTargetUpdate[]
): Float64Array {
  const next = cloneVector(doubt);

  for (const update of updates) {
    const idx = AXIS_INDEX_MAP[update.axis];
    if (idx === undefined) continue;
    const current = next[idx] ?? 100;
    next[idx] = clamp(current + update.uncertainty_penalty, 0, 100);
  }

  return next;
}

export function computeAggregateMeanDoubt(doubt: Float64Array): number {
  if (doubt.length === 0) return 100;
  let sum = 0;
  for (let i = 0; i < doubt.length; i++) {
    sum += doubt[i] ?? 0;
  }
  return sum / doubt.length;
}
