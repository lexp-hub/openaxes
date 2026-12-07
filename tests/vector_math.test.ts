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

describe('Vector Math & Dual-State Scoring', () => {
  it('initializes 10D position vector to 0 and doubt vector to 100', () => {
    const pos = createPositionVector();
    const doubt = createDoubtVector();
    expect(pos).toBeInstanceOf(Float64Array);
    expect(pos.length).toBe(AXIS_COUNT);
    expect(Array.from(pos).every((v) => v === 0)).toBe(true);
    expect(Array.from(doubt).every((v) => v === 100)).toBe(true);
    expect(computeAggregateMeanDoubt(doubt)).toBe(100);
  });

  it('clamps position updates within [-100, 100] with depth weighting', () => {
    let pos = createPositionVector();
    pos = updatePositionVector(
      pos,
      [
        { axis: 'Resource Allocation', delta: 60 },
        { axis: 'Sovereignty', delta: -60 },
      ],
      1.0,
      1
    );
    expect(pos[AXIS_INDEX_MAP['Resource Allocation']]).toBe(60);
    expect(pos[AXIS_INDEX_MAP['Sovereignty']]).toBe(-60);

    // Tier 3 depth weight = 1.3 -> 60 + 1.0 * 50 * 1.3 = 125 -> clamped to 100
    pos = updatePositionVector(
      pos,
      [{ axis: 'Resource Allocation', delta: 50 }],
      1.0,
      3
    );
    expect(getDepthWeight(3)).toBe(1.3);
    expect(pos[AXIS_INDEX_MAP['Resource Allocation']]).toBe(100);
    expect(clamp(Number.NaN, -100, 100)).toBe(-100);
  });

  it('decays epistemic doubt on consistent conviction and surges on contradiction', () => {
    let pos = createPositionVector();
    let doubt = createDoubtVector();

    const impacts = [{ axis: 'Sovereignty' as const, delta: 25 }];
    // First strong positive response: decays doubt from 100 without contradiction surge
    doubt = updateDoubtVector(doubt, pos, impacts, 1.0, 1.0);
    pos = updatePositionVector(pos, impacts, 1.0, 1);
    const afterFirst = doubt[AXIS_INDEX_MAP['Sovereignty']]!;
    expect(afterFirst).toBeLessThan(100);
    expect(afterFirst).toBeGreaterThan(70);

    // Contradictory strong negative response against positive historical mean
    const afterContradiction = updateDoubtVector(doubt, pos, impacts, -1.0, 1.0);
    expect(afterContradiction[AXIS_INDEX_MAP['Sovereignty']]!).toBeGreaterThan(
      afterFirst
    );
  });

  it('normalizes projection weights so sum(|w_i|) = 1 and projects cleanly', () => {
    const sumAbs = (arr: Float64Array) =>
      Array.from(arr).reduce((acc, v) => acc + Math.abs(v), 0);

    expect(sumAbs(DEFAULT_COMPASS_X_WEIGHTS)).toBeCloseTo(1.0, 8);
    expect(sumAbs(DEFAULT_COMPASS_Y_WEIGHTS)).toBeCloseTo(1.0, 8);

    const custom = normalizeProjectionWeights(new Float64Array([2, -2, 0, 0, 0, 0, 0, 0, 0, 0]));
    expect(custom[0]).toBeCloseTo(0.5, 8);
    expect(custom[1]).toBeCloseTo(-0.5, 8);

    const pos = createPositionVector();
    pos[AXIS_INDEX_MAP['Resource Allocation']] = 100;
    pos[AXIS_INDEX_MAP['Sovereignty']] = -100;
    const point = projectToCompass(pos);
    expect(point.x).toBeGreaterThan(50);
    expect(point.y).toBeLessThan(-40);
  });

  it('computes doubt-penalized anchor distance and ranks closest anchors first', () => {
    const pos = createPositionVector();
    pos[AXIS_INDEX_MAP['Sovereignty']] = 85;
    pos[AXIS_INDEX_MAP['Resource Allocation']] = -80;
    pos[AXIS_INDEX_MAP['Social Ordering']] = 80;
    pos[AXIS_INDEX_MAP['Information Architecture']] = 95;
    pos[AXIS_INDEX_MAP['Justice & Penal Theory']] = 75;

    const zeroDoubt = new Float64Array(AXIS_COUNT);
    const highDoubt = createDoubtVector();

    const anchors: TheoreticalAnchor[] = [
      {
        anchor_id: 'LIB_SOC_CHOMSKY',
        label: 'Libertarian Socialism',
        school_of_thought: 'Anarcho-Syndicalism',
        primary_texts: ['Chomsky, N. (1970). For Reasons of State.'],
        target_vector: {
          Sovereignty: 85,
          'Resource Allocation': -80,
          'Social Ordering': 80,
          'Information Architecture': 95,
          'Justice & Penal Theory': 75,
        },
        euclidean_threshold: 28.5,
      },
      {
        anchor_id: 'STATIST_MKT',
        label: 'Authoritarian Marketism',
        school_of_thought: 'State Capitalism',
        primary_texts: [],
        target_vector: {
          Sovereignty: -85,
          'Resource Allocation': 80,
        },
        euclidean_threshold: 28.5,
      },
    ];

    expect(computeAnchorDistance(pos, zeroDoubt, anchors[0]!)).toBeCloseTo(0, 8);
    expect(computeAnchorDistance(pos, highDoubt, anchors[0]!)).toBeCloseTo(0, 8);

    pos[AXIS_INDEX_MAP['Sovereignty']] = 65;
    const distZero = computeAnchorDistance(pos, zeroDoubt, anchors[0]!);
    const distHigh = computeAnchorDistance(pos, highDoubt, anchors[0]!);
    expect(distHigh).toBeCloseTo(distZero * 2, 6);

    const ranked = rankTheoreticalAnchors(pos, zeroDoubt, anchors);
    expect(ranked[0]?.anchor.anchor_id).toBe('LIB_SOC_CHOMSKY');
  });
});
