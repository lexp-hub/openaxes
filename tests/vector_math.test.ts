import { describe, expect, it } from 'vitest';
import {
  computeAggregateMeanDoubt,
  createDoubtVector,
  updateDoubtVector,
} from '@/engine/math/doubt';
import {
  DEFAULT_COMPASS_X_WEIGHTS,
  DEFAULT_COMPASS_Y_WEIGHTS,
  computeAnchorDistance,
  normalizeProjectionWeights,
  projectToCompass,
  rankTheoreticalAnchors,
} from '@/engine/math/projection';
import {
  AXIS_COUNT,
  AXIS_INDEX_MAP,
  clamp,
  createPositionVector,
  getDepthWeight,
  updatePositionVector,
} from '@/engine/math/vector';
import type { TheoreticalAnchor } from '@/engine/dag/types';

describe('Vector Math & Dual-State Scoring (6 Axes)', () => {
  it('initializes 6D position vector to 0 and doubt vector to 100', () => {
    const pos = createPositionVector();
    const doubt = createDoubtVector();
    expect(pos).toBeInstanceOf(Float64Array);
    expect(pos.length).toBe(6);
    expect(AXIS_COUNT).toBe(6);
    expect(Array.from(pos).every((v) => v === 0)).toBe(true);
    expect(Array.from(doubt).every((v) => v === 100)).toBe(true);
    expect(computeAggregateMeanDoubt(doubt)).toBe(100);
  });

  it('clamps position updates within [-100, 100] with depth weighting', () => {
    let pos = createPositionVector();
    pos = updatePositionVector(
      pos,
      [
        { axis: 'Economy', delta: 60 },
        { axis: 'Sovereignty', delta: -60 },
      ],
      1
    );
    expect(pos[AXIS_INDEX_MAP['Economy']]).toBe(60);
    expect(pos[AXIS_INDEX_MAP['Sovereignty']]).toBe(-60);

    // Tier 3 depth weight = 1.3 -> 60 + 50 * 1.3 = 125 -> clamped to 100
    pos = updatePositionVector(pos, [{ axis: 'Economy', delta: 50 }], 3);
    expect(getDepthWeight(3)).toBe(1.3);
    expect(pos[AXIS_INDEX_MAP['Economy']]).toBe(100);
    expect(clamp(Number.NaN, -100, 100)).toBe(-100);
  });

  it('decays epistemic doubt on consistent premise and surges on contradiction', () => {
    let pos = createPositionVector();
    let doubt = createDoubtVector();

    doubt = updateDoubtVector(doubt, pos, [{ axis: 'Sovereignty', delta: 25 }], 1.0);
    pos = updatePositionVector(pos, [{ axis: 'Sovereignty', delta: 25 }], 1);
    const afterFirst = doubt[AXIS_INDEX_MAP['Sovereignty']]!;
    expect(afterFirst).toBeLessThan(100);

    const afterContradiction = updateDoubtVector(
      doubt,
      pos,
      [{ axis: 'Sovereignty', delta: -25 }],
      1.0
    );
    expect(afterContradiction[AXIS_INDEX_MAP['Sovereignty']]!).toBeGreaterThan(afterFirst);

    // Small secondary nudges (|delta| < 6) must NOT trigger a false contradiction surge
    const afterMinorNudge = updateDoubtVector(
      doubt,
      pos,
      [{ axis: 'Sovereignty', delta: -4 }],
      1.0
    );
    expect(afterMinorNudge[AXIS_INDEX_MAP['Sovereignty']]!).toBeLessThan(afterFirst);
  });

  it('normalizes projection weights so sum(|w_i|) = 1 and projects cleanly', () => {
    const sumAbs = (arr: Float64Array) =>
      Array.from(arr).reduce((acc, v) => acc + Math.abs(v), 0);

    expect(sumAbs(DEFAULT_COMPASS_X_WEIGHTS)).toBeCloseTo(1.0, 8);
    expect(sumAbs(DEFAULT_COMPASS_Y_WEIGHTS)).toBeCloseTo(1.0, 8);

    const custom = normalizeProjectionWeights(new Float64Array([2, -2, 0, 0, 0, 0]));
    expect(custom[0]).toBeCloseTo(0.5, 8);
    expect(custom[1]).toBeCloseTo(-0.5, 8);

    const pos = createPositionVector();
    pos[AXIS_INDEX_MAP['Economy']] = 100;
    pos[AXIS_INDEX_MAP['Sovereignty']] = -100;
    const point = projectToCompass(pos);
    expect(point.x).toBeGreaterThan(50);
    expect(point.y).toBeLessThan(-40);
  });

  it('computes doubt-penalized anchor distance and ranks closest anchors first', () => {
    const pos = createPositionVector();
    pos[AXIS_INDEX_MAP['Sovereignty']] = 85;
    pos[AXIS_INDEX_MAP['Economy']] = -80;
    pos[AXIS_INDEX_MAP['Culture']] = 80;
    pos[AXIS_INDEX_MAP['Justice']] = 75;

    const zeroDoubt = new Float64Array(AXIS_COUNT);
    const highDoubt = createDoubtVector();

    const anchors: TheoreticalAnchor[] = [
      {
        anchor_id: 'LIB_SOC',
        label: 'Libertarian Socialism',
        school_of_thought: 'Anarcho-Syndicalism',
        thinker_name: 'Noam Chomsky',
        thinker_role: 'Linguist & Political Theorist',
        primary_texts: ['Chomsky, N. (1970). For Reasons of State.'],
        target_vector: {
          Sovereignty: 85,
          Economy: -80,
          Culture: 80,
          Justice: 75,
        },
        euclidean_threshold: 34,
      },
      {
        anchor_id: 'STATIST_MKT',
        label: 'Authoritarian Marketism',
        school_of_thought: 'State Capitalism',
        thinker_name: 'Test Thinker',
        thinker_role: 'Theorist',
        primary_texts: [],
        target_vector: {
          Sovereignty: -85,
          Economy: 80,
        },
        euclidean_threshold: 34,
      },
    ];

    expect(computeAnchorDistance(pos, zeroDoubt, anchors[0]!)).toBeCloseTo(0, 8);
    pos[AXIS_INDEX_MAP['Sovereignty']] = 65;
    const distZero = computeAnchorDistance(pos, zeroDoubt, anchors[0]!);
    const distHigh = computeAnchorDistance(pos, highDoubt, anchors[0]!);
    expect(distHigh).toBeCloseTo(distZero * 2, 6);

    const ranked = rankTheoreticalAnchors(pos, zeroDoubt, anchors);
    expect(ranked[0]?.anchor.anchor_id).toBe('LIB_SOC');
  });
});
