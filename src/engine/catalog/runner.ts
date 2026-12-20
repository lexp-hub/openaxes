/**
 * @fileoverview Pure scoring engine for standalone OpenAxes Test Hub modules.
 *
 * Computes normalized [-100, +100] coordinates along each test's custom axes
 * from the respondent's selected premise choices, then ranks archetypes by
 * Euclidean proximity.
 */
import { clamp } from '@/engine/math/vector';
import type {
  CatalogArchetypeMatch,
  CatalogAxisScore,
  CatalogScoreResult,
  CatalogTestDef,
} from './types';

export function scoreCatalogTest(
  test: CatalogTestDef,
  answers: Record<string, string>
): CatalogScoreResult {
  const rawSums: Record<string, number> = {};
  const maxPossible: Record<string, number> = {};

  for (const ax of test.axes) {
    rawSums[ax.id] = 0;
    maxPossible[ax.id] = 0;
  }

  for (const q of test.questions) {
    // Track theoretical maximum swing per axis for proper normalization
    for (const ax of test.axes) {
      let maxAbs = 0;
      for (const ch of q.choices) {
        const val = Math.abs(ch.impacts[ax.id] ?? 0);
        if (val > maxAbs) maxAbs = val;
      }
      maxPossible[ax.id] = (maxPossible[ax.id] ?? 0) + maxAbs;
    }

    const pickedId = answers[q.id];
    if (!pickedId) continue;
    const choice = q.choices.find((c) => c.id === pickedId);
    if (!choice) continue;

    for (const [axisId, delta] of Object.entries(choice.impacts)) {
      if (rawSums[axisId] !== undefined) {
        rawSums[axisId] = (rawSums[axisId] ?? 0) + delta;
      }
    }
  }

  const axisScores: CatalogAxisScore[] = test.axes.map((axis) => {
    const denom = maxPossible[axis.id] || 1;
    const normalized = clamp(((rawSums[axis.id] ?? 0) / denom) * 100, -100, 100);
    return {
      axis,
      score: normalized,
      pct: Math.round(((normalized + 100) / 200) * 100),
    };
  });

  const scoreMap = new Map(axisScores.map((s) => [s.axis.id, s.score]));

  const rankedArchetypes: CatalogArchetypeMatch[] = test.archetypes
    .map((archetype) => {
      const entries = Object.entries(archetype.target);
      if (entries.length === 0) {
        return { archetype, distance: 999, fitPct: 0 };
      }
      let sq = 0;
      for (const [axisId, targetVal] of entries) {
        const userVal = scoreMap.get(axisId) ?? 0;
        const diff = userVal - targetVal;
        sq += (diff * diff) / entries.length;
      }
      const distance = Math.sqrt(sq);
      const fitPct = clamp(100 * Math.exp(-distance / 78), 0, 100);
      return { archetype, distance, fitPct };
    })
    .sort((a, b) => a.distance - b.distance);

  return { axisScores, rankedArchetypes };
}
