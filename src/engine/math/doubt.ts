/**
 * @fileoverview Epistemic Doubt Vector (D_i) Math
 *
 * Every axis starts at 100% epistemic doubt (completely unmeasured).
 * As the user selects premises, doubt decays proportionally to the strength of
 * each impact (`effectiveDecay * strength`). However, if a new choice pushes
 * an axis in the opposite direction of the user's established position, a
 * contradiction penalty raises doubt back up, reflecting unresolved tension.
 *
 * Coherence (%) shown in the UI is simply `100 - mean(D_i)`.
 */
import {
  AxisName,
  RecalibrationTargetUpdate,
  ResponseRecord,
  VectorImpact,
} from '../dag/types';
import { AXIS_COUNT, AXIS_INDEX_MAP, clamp, cloneVector } from './vector';

export const DEFAULT_DECAY_RATE = 0.24;
export const DEFAULT_CONTRADICTION_PENALTY = 12.0;

export function createDoubtVector(): Float64Array {
  const doubt = new Float64Array(AXIS_COUNT);
  doubt.fill(100);
  return doubt;
}

/**
 * Updates the 6-dimensional epistemic doubt vector from a premise choice's impacts.
 * Doubt decays proportionally to impact strength and surges when a premise
 * contradicts the respondent's non-zero historical position on that axis.
 */
export function updateDoubtVector(
  doubt: Float64Array,
  historicalPositions: Float64Array,
  impacts: readonly VectorImpact[],
  doubtModifier = 1.0,
  decayRate = DEFAULT_DECAY_RATE,
  contradictionPenalty = DEFAULT_CONTRADICTION_PENALTY
): Float64Array {
  const next = cloneVector(doubt);
  const effectiveDecay = clamp(decayRate * clamp(doubtModifier, 0.2, 2.0), 0, 0.95);

  for (const impact of impacts) {
    const idx = AXIS_INDEX_MAP[impact.axis];
    if (idx === undefined) continue;

    const currentDoubt = next[idx] ?? 100;
    const pBar = historicalPositions[idx] ?? 0;
    const effectiveDirection = Math.sign(impact.delta);
    const historicalSign = Math.sign(pBar);
    const strength = clamp(Math.abs(impact.delta) / 25, 0.25, 1.0);

    const isMeaningfulOpposition =
      Math.abs(pBar) >= 10 &&
      Math.abs(impact.delta) >= 6 &&
      historicalSign !== 0 &&
      effectiveDirection !== 0 &&
      effectiveDirection !== historicalSign;

    const contradictionDelta = isMeaningfulOpposition
      ? contradictionPenalty * strength * Math.abs(effectiveDirection - historicalSign)
      : 0;

    const decayed = currentDoubt * (1 - effectiveDecay * strength);
    next[idx] = clamp(decayed + contradictionDelta, 0, 100);
  }

  return next;
}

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

export interface SubjectiveCertaintySummary {
  overallPct: number | null;
  ratedCount: number;
  perAxis: Partial<Record<AxisName, number>>;
}

const CONFIDENCE_PCT_MAP: Record<1 | 2 | 3, number> = {
  1: 30,
  2: 70,
  3: 100,
};

/**
 * Aggregates self-reported subjective certainty separately from model-estimated
 * response coherence doubt so the two signals are never conflated.
 */
export function computeSubjectiveCertainty(
  responses: readonly ResponseRecord[]
): SubjectiveCertaintySummary {
  let total = 0;
  let ratedCount = 0;
  const axisSum = new Map<AxisName, number>();
  const axisCount = new Map<AxisName, number>();

  for (const r of responses) {
    if (!r.subjective_confidence) continue;
    const pct = CONFIDENCE_PCT_MAP[r.subjective_confidence];
    if (pct === undefined) continue;
    total += pct;
    ratedCount += 1;
    axisSum.set(r.category, (axisSum.get(r.category) ?? 0) + pct);
    axisCount.set(r.category, (axisCount.get(r.category) ?? 0) + 1);
  }

  const perAxis: Partial<Record<AxisName, number>> = {};
  for (const [axis, sum] of axisSum.entries()) {
    const cnt = axisCount.get(axis) ?? 1;
    perAxis[axis] = Math.round(sum / cnt);
  }

  return {
    overallPct: ratedCount > 0 ? Math.round(total / ratedCount) : null,
    ratedCount,
    perAxis,
  };
}
