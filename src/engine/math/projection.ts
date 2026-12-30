/**
 * @fileoverview Downstream Projections: 2D Compass, Thinker Anchors, & Traits
 *
 * All downstream comparisons (2D orthogonal compass, historical thinkers,
 * country systems, and political movements) are pure functions of the final
 * dual-state vectors (positions P_i, doubt D_i).
 *
 * Key design principle:
 *   - Axes with lower epistemic doubt (higher confidence) carry greater weight
 *     when computing Euclidean similarity against theoretical anchors, countries,
 *     and movements (`1 / (1 + doubt/100)`).
 *   - The 2D Compass follows standard political-compass orientation:
 *       X < 0: Collective / Commons    |  X > 0: Market / Individual
 *       Y < 0: Centralized / Authority |  Y > 0: Distributed / Autonomy
 */
import {
  AnchorMatch,
  AnchorPrevalence,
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

/**
 * Computes an intuitive, linear-normalized 0–100% proximity score between the
 * respondent's 6-axis vector and a target vector in [-100, +100]^6:
 *   - 0 avg point gap   -> 100% (identical)
 *   - 20 avg point gap  ->  90% (very close)
 *   - 100 avg point gap ->  50% (halfway / neutral vs pole)
 *   - 200 avg point gap ->   0% (exact opposite on every axis)
 *
 * A gentle certainty factor (`1 - 0.15 * doubt/100`) slightly tempers scores
 * when remaining epistemic doubt is high without collapsing genuine matches.
 */
export function computeSimilarityPct(
  positions: Float64Array,
  doubt: Float64Array,
  targetVector: Partial<Record<(typeof CORE_AXES_ORDER)[number], number>>,
  axisWeights?: Float64Array
): number {
  const entries = Object.entries(targetVector) as [
    (typeof CORE_AXES_ORDER)[number],
    number,
  ][];
  if (entries.length === 0) return 0;

  let weightSum = 0;
  for (const [axis] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    weightSum += axisWeights ? Math.max(0, axisWeights[idx] ?? 0) : 1;
  }
  if (weightSum === 0) return 0;

  let squaredSum = 0;
  let weightedDoubt = 0;
  for (const [axis, targetVal] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    const w = (axisWeights ? Math.max(0, axisWeights[idx] ?? 0) : 1) / weightSum;
    const diff = (positions[idx] ?? 0) - targetVal;
    squaredSum += w * diff * diff;
    weightedDoubt += w * (doubt[idx] ?? 100);
  }

  const rms = Math.sqrt(squaredSum);
  const rawSim = clamp(100 * (1 - rms / 200), 0, 100);
  const certainty = 1 - 0.15 * clamp(weightedDoubt / 100, 0, 1);
  return clamp(rawSim * certainty, 0, 100);
}

/**
 * Gentle prevalence prior lift (percentage points at 100% raw similarity).
 * Resolves ~1–2% statistical near-ties in favor of widely recognized schools
 * while ensuring a genuinely closer niche match (>2% better raw proximity)
 * still takes #1 cleanly.
 */
const PREVALENCE_PRIOR_LIFT: Record<AnchorPrevalence, number> = {
  mainstream: 1.4,
  established: 0.6,
  niche: 0.0,
};

const PREVALENCE_POSTERIOR_WEIGHT: Record<AnchorPrevalence, number> = {
  mainstream: 1.35,
  established: 1.0,
  niche: 0.72,
};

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
      const rawSimilarityPct = computeSimilarityPct(
        positions,
        doubt,
        anchor.target_vector,
        axisWeights
      );
      const prev: AnchorPrevalence = anchor.prevalence ?? 'niche';
      const priorLift = (PREVALENCE_PRIOR_LIFT[prev] * rawSimilarityPct) / 100;
      const confidenceScore = clamp(rawSimilarityPct + priorLift, 0, 100);
      return {
        anchor,
        distance,
        withinThreshold,
        confidenceScore,
        rawSimilarityPct,
      };
    })
    .sort((a, b) => {
      const diff = b.confidenceScore - a.confidenceScore;
      return Math.abs(diff) > 1e-9 ? diff : a.distance - b.distance;
    });
}

export interface PodiumContender {
  rank: number;
  match: AnchorMatch;
  prevalence: AnchorPrevalence;
  /** Raw similarity % before prevalence lift (0..100). */
  rawSimilarityPct: number;
  /** Normalized relative share across podium contenders (sums to 100%; not a calibrated population probability). */
  relativeSharePct: number;
  /** Alias kept for backwards compatibility; equals `relativeSharePct`. */
  likelihoodPct: number;
}

export interface PodiumResolution {
  isCloseCall: boolean;
  gapPct: number;
  classificationMargin: number;
  contenders: PodiumContender[];
  dualLabel: string | null;
}

/**
 * Detects statistically close podium finishes (within `gapThreshold` pct points
 * of #1) and computes a prevalence-weighted posterior identification share
 * across up to 3 contenders so the user can choose their closest tradition or
 * display both as a Dual Synthesis (`#1 × #2`).
 */
export function computePodiumResolution(
  rankedAnchors: readonly AnchorMatch[],
  gapThreshold = 4.0
): PodiumResolution {
  const first = rankedAnchors[0];
  if (!first) {
    return { isCloseCall: false, gapPct: 0, classificationMargin: 0, contenders: [], dualLabel: null };
  }

  const closeMatches = rankedAnchors
    .slice(0, 3)
    .filter((m) => first.confidenceScore - m.confidenceScore <= gapThreshold);

  const isCloseCall = closeMatches.length >= 2;
  const second = rankedAnchors[1];
  const gapPct = second ? Math.max(0, first.confidenceScore - second.confidenceScore) : 0;

  const temp = 2.8;
  const weights = closeMatches.map((m) => {
    const prev: AnchorPrevalence = m.anchor.prevalence ?? 'niche';
    return (
      PREVALENCE_POSTERIOR_WEIGHT[prev] *
      Math.exp((m.confidenceScore - first.confidenceScore) / temp)
    );
  });
  const totalW = weights.reduce((acc, w) => acc + w, 0) || 1;
  const rawShares = weights.map((w) => (w / totalW) * 100);
  const rounded = rawShares.map((s) => Math.floor(s));
  let remainder = 100 - rounded.reduce((a, b) => a + b, 0);
  const order = rawShares
    .map((s, idx) => ({ idx, frac: s - Math.floor(s) }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < order.length && remainder > 0; i++) {
    rounded[order[i]!.idx] = (rounded[order[i]!.idx] ?? 0) + 1;
    remainder--;
  }

  const contenders: PodiumContender[] = closeMatches.map((match, idx) => {
    const share = rounded[idx] ?? 0;
    return {
      rank: idx + 1,
      match,
      prevalence: match.anchor.prevalence ?? 'niche',
      rawSimilarityPct: match.rawSimilarityPct ?? match.confidenceScore,
      relativeSharePct: share,
      likelihoodPct: share,
    };
  });

  const dualLabel =
    isCloseCall && closeMatches[1]
      ? `${first.anchor.label} × ${closeMatches[1].anchor.label}`
      : null;

  return { isCloseCall, gapPct, classificationMargin: gapPct, contenders, dualLabel };
}

export function computeVectorMatchPct(
  positions: Float64Array,
  doubt: Float64Array,
  targetVector: Partial<Record<(typeof CORE_AXES_ORDER)[number], number>>
): { distance: number; fitPct: number } {
  const entries = Object.entries(targetVector) as [
    (typeof CORE_AXES_ORDER)[number],
    number,
  ][];
  if (entries.length === 0) return { distance: 999, fitPct: 0 };

  let squaredSum = 0;
  for (const [axis, targetVal] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    const diff = (positions[idx] ?? 0) - targetVal;
    squaredSum += (diff * diff) / entries.length;
  }

  const dBar = computeAggregateMeanDoubt(doubt);
  const distance = Math.sqrt(squaredSum) * (1 + dBar / 100);
  const fitPct = computeSimilarityPct(positions, doubt, targetVector);
  return { distance, fitPct };
}

export interface StructuralTrait {
  id: 'axiomatic' | 'dialectical' | 'skeptic' | 'deep_explorer';
  label_en: string;
  label_it: string;
  desc_en: string;
  desc_it: string;
}

export function computeStructuralTraits(
  doubt: Float64Array,
  responseCount: number,
  deepCount: number,
  graftCount: number
): StructuralTrait[] {
  const dBar = computeAggregateMeanDoubt(doubt);
  const traits: StructuralTrait[] = [];

  if (graftCount === 0 && dBar < 45 && responseCount > 0) {
    traits.push({
      id: 'axiomatic',
      label_en: 'Axiomatic Coherence',
      label_it: 'Coerenza Assiomatica',
      desc_en: 'Zero revision grafts: your deeper branches stayed consistent with your roots.',
      desc_it: 'Zero innesti di revisione: i rami profondi sono rimasti coerenti con le radici.',
    });
  }

  if (graftCount > 0) {
    traits.push({
      id: 'dialectical',
      label_en: 'Dialectical Thinking',
      label_it: 'Pensiero Dialettico',
      desc_en: `${graftCount} revision ${graftCount === 1 ? 'graft' : 'grafts'} resolved tensions between axioms and edge cases.`,
      desc_it: `${graftCount} ${graftCount === 1 ? 'innesto' : 'innesti'} di revisione hanno risolto tensioni tra assiomi e casi limite.`,
    });
  }

  if (dBar >= 50) {
    traits.push({
      id: 'skeptic',
      label_en: 'Methodical Skepticism',
      label_it: 'Scetticismo Metodico',
      desc_en: 'High remaining epistemic doubt keeps multiple interpretations open.',
      desc_it: 'Dubbio epistemico elevato: mantieni aperte più interpretazioni senza dogmi.',
    });
  }

  if (deepCount >= 6) {
    traits.push({
      id: 'deep_explorer',
      label_en: 'Deep Branch Explorer',
      label_it: 'Esploratore Profondo',
      desc_en: 'Strong convictions unlocked multiple Tier-2 and Tier-3 edge branches.',
      desc_it: 'Scelte nette hanno sbloccato molti rami di secondo e terzo livello.',
    });
  }

  return traits.slice(0, 3);
}

export interface ComparePayload {
  p: number[];
  d: number[];
  m: string;
}

export function encodeCompareHash(
  positions: Float64Array,
  doubt: Float64Array,
  mode: string
): string {
  const payload: ComparePayload = {
    p: Array.from(positions).map((v) => Math.round(v)),
    d: Array.from(doubt).map((v) => Math.round(v)),
    m: mode,
  };
  const json = JSON.stringify(payload);
  const b64 =
    typeof window !== 'undefined'
      ? window.btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      : Buffer.from(json).toString('base64url');
  return `#compare=${b64}`;
}

export function decodeCompareHash(hash: string): ComparePayload | null {
  try {
    const match = hash.match(/compare=([A-Za-z0-9_-]+)/);
    if (!match?.[1]) return null;
    const b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    const json =
      typeof window !== 'undefined'
        ? window.atob(b64)
        : Buffer.from(b64, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as ComparePayload;
    if (!Array.isArray(parsed.p) || parsed.p.length !== AXIS_COUNT) return null;
    return parsed;
  } catch {
    return null;
  }
}
