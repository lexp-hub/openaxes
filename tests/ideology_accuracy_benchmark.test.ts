/**
 * @fileoverview Scientific Ideology Accuracy Benchmark
 *
 * Simulates 10 realistic political-philosophy personas answering OpenAxes across
 * all three diagnostic lengths: Bodhi (30), Irminsul (72), and Yggdrasil (135).
 *
 * Each persona's target vector is derived from authoritative political-science
 * scholarship rather than cherry-picked from node weights:
 *   1. Nordic Social Democracy — Eduard Bernstein / Esping-Andersen / Nordic Model
 *   2. Classical Liberalism — Friedrich Hayek (Stanford Encyclopedia of Philosophy)
 *   3. Liberal Conservatism — Luigi Einaudi / Roger Scruton
 *   4. Ordoliberalism — Walter Eucken (Freiburg School)
 *   5. Distributism — G.K. Chesterton & Hilaire Belloc (Rerum Novarum)
 *   6. National-Syndicalism — José Antonio Primo de Rivera / Stanley Payne
 *   7. Mutualism — Pierre-Joseph Proudhon (SEP Anarchism)
 *   8. Libertarian Socialism — Noam Chomsky / Peter Kropotkin (SEP Socialism & Anarchism)
 *   9. Degrowth Eco-Communism — Kohei Saito (Marx in the Anthropocene)
 *  10. Anarcho-Capitalism — Murray Rothbard (SEP Libertarianism)
 */
import { describe, expect, it } from 'vitest';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import bodhiNodes from '@/data/nodes/bodhi.json';
import irminsulNodes from '@/data/nodes/irminsul.json';
import yggdrasilNodes from '@/data/nodes/yggdrasil.json';
import {
  AxisName,
  CORE_AXES_ORDER,
  QuestionNode,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import { createDoubtVector } from '@/engine/math/doubt';
import { rankTheoreticalAnchors } from '@/engine/math/projection';
import { computeEveryday12Axes } from '@/engine/math/projectionsExtended';
import { computeNormalizedPositionVector } from '@/engine/math/vector';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const MODES: Array<{ name: string; dag: QuestionNode[]; minTop3: number }> = [
  { name: 'Bodhi (30)', dag: bodhiNodes as QuestionNode[], minTop3: 8 },
  { name: 'Irminsul (72)', dag: irminsulNodes as QuestionNode[], minTop3: 9 },
  { name: 'Yggdrasil (135)', dag: yggdrasilNodes as QuestionNode[], minTop3: 9 },
];

interface BenchmarkPersona {
  id: string;
  label: string;
  source: string;
  target: Record<AxisName, number>;
  expectedTop3: string[];
  moderateAxes?: AxisName[];
}

const PERSONAS: BenchmarkPersona[] = [
  {
    id: 'SOC_DEM',
    label: 'Nordic Social Democracy',
    source: 'Bernstein / Esping-Andersen / Nordic Model',
    target: { Sovereignty: -20, Economy: -42, Culture: 60, Progress: 32, Ecology: 45, Justice: 48 },
    expectedTop3: ['SOC_DEM', 'BERNSTEIN_SOCDEM', 'RAWLS_SOC_LIB'],
    moderateAxes: ['Sovereignty', 'Economy'],
  },
  {
    id: 'CLASS_LIB',
    label: 'Classical Liberalism',
    source: 'Friedrich Hayek — Stanford Encyclopedia of Philosophy',
    target: { Sovereignty: 40, Economy: 82, Culture: 32, Progress: 42, Ecology: -15, Justice: -8 },
    expectedTop3: ['CLASS_LIB', 'FRIEDMAN_MON', 'SMITH_MORAL'],
  },
  {
    id: 'EINAUDI_LIBCON',
    label: 'Liberal Conservatism',
    source: 'Luigi Einaudi / Roger Scruton',
    target: { Sovereignty: 25, Economy: 72, Culture: -22, Progress: 15, Ecology: 5, Justice: -15 },
    expectedTop3: ['EINAUDI_LIBCON', 'ORDOLIB', 'SMITH_MORAL'],
    moderateAxes: ['Sovereignty', 'Culture', 'Ecology'],
  },
  {
    id: 'ORDOLIB',
    label: 'Ordoliberalism',
    source: 'Walter Eucken — Freiburg School',
    target: { Sovereignty: -35, Economy: 55, Culture: -20, Progress: -12, Ecology: 15, Justice: -32 },
    expectedTop3: ['ORDOLIB', 'EINAUDI_LIBCON', 'PARETO_ELITE'],
    moderateAxes: ['Sovereignty', 'Economy', 'Progress'],
  },
  {
    id: 'CHESTERTON_DIST',
    label: 'Distributism',
    source: 'G.K. Chesterton & Hilaire Belloc — Rerum Novarum',
    target: { Sovereignty: 52, Economy: -8, Culture: -68, Progress: -48, Ecology: 42, Justice: -15 },
    expectedTop3: ['CHESTERTON_DIST', 'BELLOC_DIST'],
    moderateAxes: ['Economy', 'Justice'],
  },
  {
    id: 'PRIMO_NATSYND',
    label: 'National-Syndicalism',
    source: 'José Antonio Primo de Rivera / Stanley Payne',
    target: { Sovereignty: -72, Economy: -30, Culture: -78, Progress: 10, Ecology: -10, Justice: -65 },
    expectedTop3: ['PRIMO_NATSYND', 'MAURRAS_INT', 'SCHMITT_DEC'],
  },
  {
    id: 'MUTUALISM',
    label: 'Mutualism',
    source: 'Pierre-Joseph Proudhon — SEP Anarchism',
    target: { Sovereignty: 85, Economy: -25, Culture: 45, Progress: 15, Ecology: 35, Justice: 65 },
    expectedTop3: ['MUTUALISM', 'OSTROM_COMMONS', 'TUCKER_INDANARCH', 'OLIVETTI_COM'],
  },
  {
    id: 'LIB_SOC',
    label: 'Libertarian Socialism',
    source: 'Noam Chomsky / Peter Kropotkin — SEP Socialism & Anarchism',
    target: { Sovereignty: 85, Economy: -80, Culture: 80, Progress: 25, Ecology: 55, Justice: 75 },
    expectedTop3: ['LIB_SOC', 'KROPOTKIN_ANCOM', 'SOC_ECO'],
  },
  {
    id: 'SAITO_ECOCOM',
    label: 'Degrowth Eco-Communism',
    source: 'Kohei Saito — Marx in the Anthropocene',
    target: { Sovereignty: 35, Economy: -85, Culture: 68, Progress: -45, Ecology: 95, Justice: 65 },
    expectedTop3: ['SAITO_ECOCOM', 'DEGROWTH', 'SOC_ECO'],
  },
  {
    id: 'ANARCHO_CAP',
    label: 'Anarcho-Capitalism',
    source: 'Murray Rothbard — SEP Libertarianism',
    target: { Sovereignty: 95, Economy: 95, Culture: 35, Progress: 65, Ecology: -45, Justice: -20 },
    expectedTop3: ['ANARCHO_CAP', 'FRIEDMAN_MON', 'NOZICK_MIN', 'RAND_OBJ'],
  },
];

/**
 * Simulates a realistic respondent selecting the choice whose relative stance
 * across the axes touched by a node best matches the persona's target vector.
 */
function pickChoiceForPersona(node: QuestionNode, target: Record<AxisName, number>) {
  const maxOnAxis: Partial<Record<AxisName, number>> = {};
  for (const ch of node.choices) {
    for (const imp of ch.vector_impacts) {
      maxOnAxis[imp.axis] = Math.max(maxOnAxis[imp.axis] ?? 0, Math.abs(imp.delta));
    }
  }

  let best = node.choices[0]!;
  let bestScore = -Infinity;

  for (const ch of node.choices) {
    const impMap: Partial<Record<AxisName, number>> = {};
    for (const imp of ch.vector_impacts) impMap[imp.axis] = imp.delta;

    let err = 0;
    let wSum = 0;
    for (const axis of Object.keys(maxOnAxis) as AxisName[]) {
      const m = maxOnAxis[axis];
      if (!m) continue;
      const axWeight = axis === node.category ? 2.0 : 1.0;
      const implied = ((impMap[axis] ?? 0) / m) * 100;
      err += axWeight * Math.pow(implied - target[axis], 2);
      wSum += axWeight;
    }

    const score = wSum > 0 ? -Math.sqrt(err / wSum) : 0;
    if (score > bestScore) {
      bestScore = score;
      best = ch;
    }
  }

  return best;
}

function evaluatePersona(dag: QuestionNode[], persona: BenchmarkPersona) {
  const nodeMap = new Map(dag.map((n) => [n.node_id, n]));
  const responses: ResponseRecord[] = dag.map((node, i) => {
    const ch = pickChoiceForPersona(node, persona.target);
    return {
      node_id: node.node_id,
      tier: node.tier,
      category: node.category,
      choice_id: ch.choice_id,
      choice_label: ch.label,
      timestamp: i,
    };
  });

  const positions = computeNormalizedPositionVector(responses, nodeMap);
  const doubt = createDoubtVector();
  doubt.fill(20);
  const ranked = rankTheoreticalAnchors(positions, doubt, ANCHORS);
  const everyday = computeEveryday12Axes(positions, doubt, responses);

  return { positions, doubt, ranked, everyday };
}

describe('Scientific Ideology Accuracy Benchmark', () => {
  it('ensures every theoretical anchor defines all 6 core axes', () => {
    expect(ANCHORS.length).toBeGreaterThanOrEqual(64);
    for (const anchor of ANCHORS) {
      for (const axis of CORE_AXES_ORDER) {
        expect(anchor.target_vector[axis], `${anchor.anchor_id}.${axis}`).toBeTypeOf('number');
      }
    }
  });

  for (const mode of MODES) {
    it(`achieves >= ${mode.minTop3}/10 top-3 accuracy on ${mode.name}`, () => {
      let top1Hits = 0;
      let top3Hits = 0;
      const report: string[] = [];

      for (const persona of PERSONAS) {
        const { positions, ranked } = evaluatePersona(mode.dag, persona);
        const top3Ids = ranked.slice(0, 3).map((m) => m.anchor.anchor_id);
        const hit1 = persona.expectedTop3.includes(top3Ids[0]!);
        const hit3 = top3Ids.some((id) => persona.expectedTop3.includes(id));
        if (hit1) top1Hits++;
        if (hit3) top3Hits++;
        const vec = Array.from(positions).map((v) => Math.round(v));
        report.push(
          `${persona.id.padEnd(16)} [${vec.join(',')}] -> ${top3Ids.join(', ')} (${hit1 ? '#1' : hit3 ? 'TOP3' : 'MISS'})`
        );
      }

      console.info(`\n[Benchmark ${mode.name}] top1=${top1Hits}/10 top3=${top3Hits}/10\n${report.join('\n')}`);
      expect(top3Hits).toBeGreaterThanOrEqual(mode.minTop3);
    });
  }

  it('prevents moderate ideologies from saturating to ±100 on Yggdrasil (135)', () => {
    const ygg = yggdrasilNodes as QuestionNode[];
    for (const persona of PERSONAS) {
      if (!persona.moderateAxes) continue;
      const { positions } = evaluatePersona(ygg, persona);
      for (const ax of persona.moderateAxes) {
        const idx = CORE_AXES_ORDER.indexOf(ax);
        expect(
          Math.abs(positions[idx]!),
          `${persona.id} axis ${ax} should not clip to ±100`
        ).toBeLessThan(90);
      }
    }
  });

  it('produces intuitive Everyday 12 Axes poles matching distinct ideologies', () => {
    const ygg = yggdrasilNodes as QuestionNode[];

    const ancap = evaluatePersona(ygg, PERSONAS.find((p) => p.id === 'ANARCHO_CAP')!);
    expect(ancap.everyday).toHaveLength(12);
    for (const item of ancap.everyday) {
      expect(item.pct).toBeGreaterThanOrEqual(50);
      expect(item.pct).toBeLessThanOrEqual(100);
    }
    expect(ancap.everyday.find((e) => e.id === 'private_public')?.dominant_it).toBe('Privato');
    expect(ancap.everyday.find((e) => e.id === 'market_planning')?.dominant_it).toBe('Mercato');
    expect(ancap.everyday.find((e) => e.id === 'liberty_order')?.dominant_it).toBe('Libertà');

    const ecocom = evaluatePersona(ygg, PERSONAS.find((p) => p.id === 'SAITO_ECOCOM')!);
    expect(ecocom.everyday.find((e) => e.id === 'ecology_growth')?.dominant_it).toBe('Ecologia');
    expect(ecocom.everyday.find((e) => e.id === 'private_public')?.dominant_it).toBe('Pubblico');
    expect(ecocom.everyday.find((e) => e.id === 'market_planning')?.dominant_it).toBe('Pianificazione');

    const natsynd = evaluatePersona(ygg, PERSONAS.find((p) => p.id === 'PRIMO_NATSYND')!);
    expect(natsynd.everyday.find((e) => e.id === 'federal_unitary')?.dominant_it).toBe('Unitario');
    expect(natsynd.everyday.find((e) => e.id === 'democracy_authority')?.dominant_it).toBe('Autorità');
    expect(natsynd.everyday.find((e) => e.id === 'liberty_order')?.dominant_it).toBe('Ordine');
    expect(natsynd.everyday.find((e) => e.id === 'multicultural_tradition')?.dominant_it).toBe('Tradizione');
  });

  it('produces intuitive strictly descending 0-100% thinker similarity scores', () => {
    const pos = new Float64Array([74, -68, 70, 18, 86, 72]);
    const doubt = new Float64Array([16, 18, 18, 24, 14, 16]);
    const ranked = rankTheoreticalAnchors(pos, doubt, ANCHORS);

    expect(ranked.length).toBe(ANCHORS.length);
    // Strict monotonic non-increasing order: #1 >= #2 >= #3 >= ... >= #64
    for (let i = 1; i < ranked.length; i++) {
      expect(
        ranked[i - 1]!.confidenceScore,
        `rank #${i} should be >= rank #${i + 1}`
      ).toBeGreaterThanOrEqual(ranked[i]!.confidenceScore);
    }

    // Closest match is intuitively high (>= 75%), farthest opposite is low (< 50%)
    expect(ranked[0]!.confidenceScore).toBeGreaterThanOrEqual(75);
    expect(ranked[ranked.length - 1]!.confidenceScore).toBeLessThan(50);
  });
});
