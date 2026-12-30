import { describe, expect, it } from 'vitest';
import theoreticalAnchors from '../src/data/anchors/theoretical_anchors.json';
import recalibrationsData from '../src/data/rules/recalibrations.json';
import type { RecalibrationRule, ResponseRecord, TheoreticalAnchor } from '../src/engine/dag/types';
import { evaluateRecalibrations } from '../src/engine/dag/traversal';
import { computeSubjectiveCertainty } from '../src/engine/math/doubt';
import {
  computePodiumResolution,
  rankTheoreticalAnchors,
} from '../src/engine/math/projection';
import {
  SPECTRUM_FAMILIES,
  classifyAnchorFamily,
  computeDistinctionProfile,
  computeEconomicProfile,
  computeReadingList,
  computeSpectrumBreakdown,
} from '../src/engine/math/projectionsExtended';
import { useOpenAxesStore } from '../src/engine/state/store';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];

describe('v2 features — progressive extension, distinction, spectra & readings', () => {
  it('classifies all 130 theoretical anchors across all 8 populated spectrum families', () => {
    const counts = new Map<string, number>();
    for (const fam of SPECTRUM_FAMILIES) counts.set(fam.id, 0);

    for (const anchor of ANCHORS) {
      const famId = classifyAnchorFamily(anchor);
      expect(counts.has(famId)).toBe(true);
      counts.set(famId, (counts.get(famId) ?? 0) + 1);
    }

    let total = 0;
    for (const fam of SPECTRUM_FAMILIES) {
      const c = counts.get(fam.id) ?? 0;
      expect(c).toBeGreaterThan(0);
      total += c;
    }
    expect(total).toBe(ANCHORS.length);
  });

  it('computes 8 sorted spectrum scores bounded in [0, 100]', () => {
    const positions = new Float64Array([74, -68, 70, 18, 86, 72]);
    const doubt = new Float64Array([16, 18, 18, 24, 14, 16]);
    const breakdown = computeSpectrumBreakdown(positions, doubt, ANCHORS);

    expect(breakdown).toHaveLength(8);
    for (let i = 0; i < breakdown.length; i++) {
      const row = breakdown[i]!;
      expect(row.scorePct).toBeGreaterThanOrEqual(0);
      expect(row.scorePct).toBeLessThanOrEqual(100);
      expect(row.anchorCount).toBeGreaterThan(0);
      if (i > 0) {
        expect(row.scorePct).toBeLessThanOrEqual(breakdown[i - 1]!.scorePct);
      }
    }
  });

  it('computes distinction profile with valid percentiles and rare internal tension', () => {
    const positions = new Float64Array([82, -72, 68, -45, 90, 70]);
    const doubt = new Float64Array([15, 18, 18, 22, 12, 16]);
    const profile = computeDistinctionProfile(positions, doubt, ANCHORS, []);

    expect(profile.mostUnusual.axis).not.toBe(profile.mostTypical.axis);
    expect(profile.mostUnusual.percentile).toBeGreaterThanOrEqual(1);
    expect(profile.mostUnusual.percentile).toBeLessThanOrEqual(99);
    expect(profile.internalTension).not.toBeNull();
    expect(profile.internalTension!.sharedCount).toBeLessThanOrEqual(ANCHORS.length);
    expect(profile.internalTension!.totalAnchors).toBe(ANCHORS.length);
  });

  it('builds a distinct reading list with non-empty primary_texts', () => {
    const positions = new Float64Array([74, -68, 70, 18, 86, 72]);
    const doubt = new Float64Array([16, 18, 18, 24, 14, 16]);
    const ranked = rankTheoreticalAnchors(positions, doubt, ANCHORS);
    const list = computeReadingList(ranked, 4);

    expect(list.length).toBe(4);
    const names = new Set(list.map((e) => e.anchor.thinker_name.toLowerCase()));
    expect(names.size).toBe(4);
    for (const item of list) {
      expect(item.texts.length).toBeGreaterThan(0);
    }
  });

  it('extends Bodhi (30) -> Irminsul (72) -> Yggdrasil (135) without losing prior answers', () => {
    const store = useOpenAxesStore.getState();
    store.startSession('bodhi');

    for (let step = 0; step < 30; step++) {
      const s = useOpenAxesStore.getState();
      expect(s.status).toBe('in_progress');
      const node = s.dag.nodeMap.get(s.currentNodeId!);
      expect(node).toBeDefined();
      s.submitChoice(node!.choices[0]!.choice_id);
    }

    const afterBodhi = useOpenAxesStore.getState();
    expect(afterBodhi.mode).toBe('bodhi');
    expect(afterBodhi.status).toBe('completed');
    expect(afterBodhi.responses).toHaveLength(30);
    const bodhiVisited = new Set(afterBodhi.visitedNodeIds);
    expect(bodhiVisited.size).toBe(30);

    // Extend to Irminsul
    afterBodhi.extendSession('irminsul');
    const inIrminsul = useOpenAxesStore.getState();
    expect(inIrminsul.mode).toBe('irminsul');
    expect(inIrminsul.status).toBe('in_progress');
    expect(inIrminsul.responses).toHaveLength(30);
    expect(inIrminsul.visitedNodeIds).toHaveLength(30);
    expect(inIrminsul.currentNodeId).toBeDefined();
    expect(bodhiVisited.has(inIrminsul.currentNodeId!)).toBe(false);

    // Complete Irminsul up to 72
    while (useOpenAxesStore.getState().status === 'in_progress') {
      const s = useOpenAxesStore.getState();
      const node = s.dag.nodeMap.get(s.currentNodeId!);
      if (!node) break;
      s.submitChoice(node.choices[0]!.choice_id);
    }

    const afterIrminsul = useOpenAxesStore.getState();
    expect(afterIrminsul.status).toBe('completed');
    expect(afterIrminsul.responses.length).toBeGreaterThanOrEqual(72);

    // Extend to Yggdrasil
    const irminsulVisited = new Set(afterIrminsul.visitedNodeIds);
    afterIrminsul.extendSession('yggdrasil');
    const inYgg = useOpenAxesStore.getState();
    expect(inYgg.mode).toBe('yggdrasil');
    expect(inYgg.status).toBe('in_progress');
    expect(inYgg.responses.length).toBe(afterIrminsul.responses.length);
    expect(inYgg.currentNodeId).toBeDefined();
    expect(irminsulVisited.has(inYgg.currentNodeId!)).toBe(false);
  });
});

describe('Bayesian prevalence prior & close-match podium resolution', () => {
  it('breaks ~1% near-ties in favor of mainstream while letting genuine niche matches win', () => {
    const pos = new Float64Array([50, -40, 20, 10, 30, 20]);
    const doubt = new Float64Array([15, 15, 15, 15, 15, 15]);
    const baseVec = { Sovereignty: 50, Economy: -40, Culture: 20, Progress: 10, Ecology: 30, Justice: 20 };

    const mainstreamAnchor: TheoreticalAnchor = {
      anchor_id: 'TEST_MAIN',
      label: 'Mainstream Current',
      school_of_thought: 'Mainstream',
      thinker_name: 'Thinker M',
      thinker_role: 'Scholar',
      primary_texts: ['Book M (1950)'],
      target_vector: { ...baseVec, Sovereignty: 46 },
      euclidean_threshold: 35,
      prevalence: 'mainstream',
    };
    const nicheNearTie: TheoreticalAnchor = {
      anchor_id: 'TEST_NICHE_TIE',
      label: 'Obscure Near Tie',
      school_of_thought: 'Niche',
      thinker_name: 'Thinker N1',
      thinker_role: 'Scholar',
      primary_texts: ['Pamphlet N1 (1990)'],
      target_vector: { ...baseVec },
      euclidean_threshold: 35,
      prevalence: 'niche',
    };

    const tieRanked = rankTheoreticalAnchors(pos, doubt, [nicheNearTie, mainstreamAnchor]);
    expect(tieRanked[0]!.anchor.anchor_id).toBe('TEST_MAIN');
    expect(tieRanked[0]!.confidenceScore).toBeGreaterThanOrEqual(tieRanked[1]!.confidenceScore);

    // Clear niche win (>4% better raw proximity) beats mainstream
    const farMainstream: TheoreticalAnchor = {
      ...mainstreamAnchor,
      target_vector: { Sovereignty: 20, Economy: -15, Culture: 0, Progress: -10, Ecology: 5, Justice: 0 },
    };
    const nicheWin = rankTheoreticalAnchors(pos, doubt, [farMainstream, nicheNearTie]);
    expect(nicheWin[0]!.anchor.anchor_id).toBe('TEST_NICHE_TIE');
  });

  it('detects close podium finishes, computes normalized probabilities summing to 100%, and builds dual synthesis', () => {
    const pos = new Float64Array([74, -68, 70, 18, 86, 72]);
    const doubt = new Float64Array([16, 18, 18, 24, 14, 16]);
    const ranked = rankTheoreticalAnchors(pos, doubt, ANCHORS);
    const podium = computePodiumResolution(ranked, 4.0);

    expect(podium.contenders.length).toBeGreaterThanOrEqual(1);
    const totalProb = podium.contenders.reduce((acc, c) => acc + c.likelihoodPct, 0);
    expect(totalProb).toBe(100);

    if (podium.isCloseCall) {
      expect(podium.dualLabel).toContain(' × ');
    }

    // Clear winner case
    const syntheticClear = [
      ranked[0]!,
      { ...ranked[1]!, confidenceScore: ranked[0]!.confidenceScore - 15 },
    ];
    const clearPodium = computePodiumResolution(syntheticClear, 4.0);
    expect(clearPodium.isCloseCall).toBe(false);
    expect(clearPodium.contenders).toHaveLength(1);
    expect(clearPodium.dualLabel).toBeNull();
  });

  it('distinguishes hybrid market-mutualist economy from centralized planning across 6 economic dimensions', () => {
    const pos = new Float64Array([60, 10, 40, 20, 40, 40]);
    const doubt = new Float64Array([20, 20, 20, 20, 20, 20]);

    const mutualistResponses: ResponseRecord[] = [
      { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker & community cooperatives', timestamp: 1 },
      { node_id: 'EX_T2_054', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Widespread small ownership', timestamp: 2 },
      { node_id: 'EX_T2_058', tier: 2, category: 'Economy', choice_id: 'B', choice_label: 'Free mutual credit banks', timestamp: 3 },
      { node_id: 'ECO_PAT_026', tier: 2, category: 'Economy', choice_id: 'C', choice_label: 'Prize funds instead of monopolies', timestamp: 4 },
    ];
    const plannerResponses: ResponseRecord[] = [
      { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'A', choice_label: 'Public planning boards', timestamp: 1 },
      { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Binding state quotas', timestamp: 2 },
      { node_id: 'ECO_CYB_033', tier: 3, category: 'Economy', choice_id: 'A', choice_label: 'Compute physical inputs directly', timestamp: 3 },
    ];

    const mut = computeEconomicProfile(pos, doubt, mutualistResponses);
    const plan = computeEconomicProfile(pos, doubt, plannerResponses);
    expect(mut).toHaveLength(6);
    expect(plan).toHaveLength(6);

    const byId = (arr: typeof mut, id: string) => arr.find((d) => d.id === id)!;
    expect(byId(mut, 'market_coordination').score).toBeGreaterThan(byId(plan, 'market_coordination').score);
    expect(byId(mut, 'productive_ownership').score).toBeGreaterThan(byId(plan, 'productive_ownership').score);
    expect(byId(mut, 'ownership_pluralism').score).toBeGreaterThan(byId(plan, 'ownership_pluralism').score);
    expect(byId(mut, 'competition').score).toBeGreaterThan(byId(plan, 'competition').score);
  });

  it('aggregates optional self-reported subjective certainty separately from model doubt', () => {
    const empty = computeSubjectiveCertainty([]);
    expect(empty.overallPct).toBeNull();
    expect(empty.ratedCount).toBe(0);

    const rated = computeSubjectiveCertainty([
      { node_id: 'N1', tier: 1, category: 'Economy', choice_id: 'A', choice_label: 'A', timestamp: 1, subjective_confidence: 3 },
      { node_id: 'N2', tier: 1, category: 'Economy', choice_id: 'B', choice_label: 'B', timestamp: 2, subjective_confidence: 1 },
      { node_id: 'N3', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'C', timestamp: 3, subjective_confidence: 2 },
    ]);
    expect(rated.ratedCount).toBe(3);
    expect(rated.overallPct).toBe(67);
    expect(rated.perAxis.Economy).toBe(65);
    expect(rated.perAxis.Sovereignty).toBe(70);
  });

  it('assigns a valid tension_type to all 15 recalibration rules and propagates it to events', () => {
    const rules = recalibrationsData as RecalibrationRule[];
    const valid = new Set([
      'institutional_tradeoff',
      'normative_tension',
      'potential_inconsistency',
      'logical_contradiction',
    ]);
    expect(rules).toHaveLength(15);
    for (const r of rules) {
      expect(valid.has(r.tension_type ?? '')).toBe(true);
    }

    const events = evaluateRecalibrations(
      'irminsul',
      rules,
      [
        { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Enforce binding state quotas', timestamp: 1 },
      ],
      new Set()
    );
    expect(events).toHaveLength(1);
    expect(events[0]!.tension_type).toBe('institutional_tradeoff');
  });
});
