/**
 * @fileoverview Pure scoring & length-mode engine for OpenAxes Archive tests.
 *
 * Supports the universal three-tier length system across every test:
 *   - `bodhi`: concise core questions (fast overview)
 *   - `irminsul`: full standard question set
 *   - `yggdrasil`: full set + 3 deep tradeoff/edge-case synthesis dilemmas
 */
import { clamp } from '@/engine/math/vector';
import type {
  CatalogArchetypeMatch,
  CatalogAxisScore,
  CatalogLengthMode,
  CatalogQuestionDef,
  CatalogScoreResult,
  CatalogTestDef,
} from './types';

function buildDeepSynthesisQuestions(test: CatalogTestDef): CatalogQuestionDef[] {
  const axes = test.axes;
  if (axes.length === 0) return [];
  const a0 = axes[0]!;
  const a1 = axes[1] ?? a0;
  const a2 = axes[2] ?? a0;
  const a3 = axes[3] ?? a1;

  const pairQuestion = (
    num: number,
    axA: typeof a0,
    axB: typeof a0,
    enTitle: string,
    itTitle: string
  ): CatalogQuestionDef => ({
    id: `${test.id}_ygg_${num}`,
    prompt_en: `${enTitle}: when ${axA.name_en} collides with ${axB.name_en}, which takes priority?`,
    prompt_it: `${itTitle}: se ${axA.name_it} entra in conflitto con ${axB.name_it}, cosa ha la priorità?`,
    context_en: 'Yggdrasil synthesis testing explicit tradeoffs between two axes under real pressure.',
    context_it: 'Verifica Yggdrasil delle priorità tra due assi del test sotto pressione.',
    choices: [
      {
        id: 'A',
        label_en: `Protect ${axA.pos_en} ahead of ${axB.name_en}`,
        label_it: `Tutelare ${axA.pos_it} prima di ${axB.name_it}`,
        reasoning_en: `Places higher weight on ${axA.pos_en.toLowerCase()}.`,
        reasoning_it: `Assegna peso maggiore a ${axA.pos_it.toLowerCase()}.`,
        impacts: { [axA.id]: 26, [axB.id]: -16 },
      },
      {
        id: 'B',
        label_en: `Protect ${axB.pos_en} ahead of ${axA.name_en}`,
        label_it: `Tutelare ${axB.pos_it} prima di ${axA.name_it}`,
        reasoning_en: `Places higher weight on ${axB.pos_en.toLowerCase()}.`,
        reasoning_it: `Assegna peso maggiore a ${axB.pos_it.toLowerCase()}.`,
        impacts: { [axB.id]: 26, [axA.id]: -16 },
      },
      {
        id: 'C',
        label_en: `Hold ${axA.neg_en} & ${axB.neg_en} steady`,
        label_it: `Mantenere saldi ${axA.neg_it} e ${axB.neg_it}`,
        reasoning_en: 'Prioritizes defensive stability and restraint.',
        reasoning_it: 'Privilegia stabilità prudente e limiti chiari.',
        impacts: { [axA.id]: -20, [axB.id]: -20 },
      },
    ],
  });

  const negAll: Record<string, number> = {};
  const posAll: Record<string, number> = {};
  const splitAll: Record<string, number> = {};
  axes.forEach((ax, idx) => {
    negAll[ax.id] = -20;
    posAll[ax.id] = 20;
    splitAll[ax.id] = idx % 2 === 0 ? 18 : -18;
  });

  const q6: CatalogQuestionDef = {
    id: `${test.id}_ygg_6`,
    prompt_en: 'Final charter synthesis: if one enduring orientation defines this entire topic for you, which is it?',
    prompt_it: 'Sintesi finale: quale orientamento di fondo riassume meglio la tua scelta su questo tema?',
    context_en: 'Yggdrasil tie-breaker confirming cross-axis coherence.',
    context_it: 'Domanda conclusiva Yggdrasil sulla coerenza complessiva.',
    choices: [
      {
        id: 'A',
        label_en: `Commit firmly to ${a0.pos_en} & ${a2.pos_en}`,
        label_it: `Scegliere con decisione ${a0.pos_it} e ${a2.pos_it}`,
        reasoning_en: 'Consistent orientation toward the positive poles.',
        reasoning_it: 'Orientamento coerente verso i poli indicati.',
        impacts: posAll,
      },
      {
        id: 'B',
        label_en: `Guard ${a0.neg_en} & ${a2.neg_en} first`,
        label_it: `Proteggere prima ${a0.neg_it} e ${a2.neg_it}`,
        reasoning_en: 'Consistent orientation toward protective boundaries.',
        reasoning_it: 'Orientamento coerente verso stabilità e limiti.',
        impacts: negAll,
      },
      {
        id: 'C',
        label_en: 'Deliberate balance mixing both sides',
        label_it: 'Equilibrio deliberato tra le due spinte',
        reasoning_en: 'Combines counterweights instead of one pole.',
        reasoning_it: 'Combina contrappesi evitando soluzioni unilaterali.',
        impacts: splitAll,
      },
    ],
  };

  const pairSpecs: [typeof a0, typeof a0, string, string][] =
    axes.length >= 4
      ? [
          [a0, a1, 'Crisis tradeoff', 'Scelta di crisi'],
          [a2, a3, 'Long-horizon priority', 'Priorità a 25 anni'],
          [a0, a2, 'Institutional tension', 'Tensione istituzionale'],
          [a1, a3, 'Practical compromise', 'Compromesso pratico'],
          [a0, a3, 'Constitutional anchor', 'Principio cardine'],
        ]
      : axes.length === 3
      ? [
          [a0, a1, 'Crisis tradeoff', 'Scelta di crisi'],
          [a1, a2, 'Long-horizon priority', 'Priorità a 25 anni'],
          [a2, a0, 'Institutional tension', 'Tensione istituzionale'],
          [a0, a2, 'Practical compromise', 'Compromesso pratico'],
          [a1, a0, 'Constitutional anchor', 'Principio cardine'],
        ]
      : [
          [a0, a1, 'Crisis tradeoff', 'Scelta di crisi'],
          [a1, a0, 'Long-horizon priority', 'Priorità a 25 anni'],
          [a0, a1, 'Institutional tension', 'Tensione istituzionale'],
          [a1, a0, 'Practical compromise', 'Compromesso pratico'],
          [a0, a1, 'Constitutional anchor', 'Principio cardine'],
        ];

  return [
    ...pairSpecs.map(([axA, axB, enTitle, itTitle], idx) =>
      pairQuestion(idx + 1, axA, axB, enTitle, itTitle)
    ),
    q6,
  ];
}

/**
 * Deterministically selects `targetCount` questions from `test.questions` to
 * maximize axis coverage, multi-axis breadth, and balance between foundational
 * (first half) and discriminating heterodox (second half) items.
 * Returns the selected questions in their original chronological order.
 */
function selectOptimalShortQuestions(
  test: CatalogTestDef,
  targetCount: number
): CatalogQuestionDef[] {
  const questions = test.questions;
  if (targetCount >= questions.length) return [...questions];

  const halfSplit = Math.ceil(questions.length / 2);
  const axisIds = test.axes.map((a) => a.id);

  const meta = questions.map((q, index) => {
    const power: Record<string, number> = {};
    let axesTouched = 0;
    for (const axId of axisIds) {
      let maxAbs = 0;
      for (const ch of q.choices) {
        const val = Math.abs(ch.impacts[axId] ?? 0);
        if (val > maxAbs) maxAbs = val;
      }
      power[axId] = maxAbs;
      if (maxAbs > 0) axesTouched += 1;
    }
    return { q, index, power, axesTouched, isFirstHalf: index < halfSplit };
  });

  const selectedIndices: number[] = [];
  const chosenSet = new Set<number>();
  const coveredPower: Record<string, number> = {};
  const coveredCount: Record<string, number> = {};
  for (const axId of axisIds) {
    coveredPower[axId] = 0;
    coveredCount[axId] = 0;
  }
  let firstHalfCount = 0;
  let secondHalfCount = 0;

  while (selectedIndices.length < targetCount) {
    let bestIdx = -1;
    let bestScore = -Infinity;

    for (const item of meta) {
      if (chosenSet.has(item.index)) continue;

      let gain = 0;
      for (const axId of axisIds) {
        const p = item.power[axId] ?? 0;
        if (p <= 0) continue;
        const cCount = coveredCount[axId] ?? 0;
        const boost = cCount === 0 ? 1.8 : cCount === 1 ? 1.25 : 1.0;
        gain += (p / ((coveredPower[axId] ?? 0) + 18)) * boost;
      }

      gain += 0.12 * item.axesTouched;

      if (
        (item.isFirstHalf && firstHalfCount < secondHalfCount) ||
        (!item.isFirstHalf && secondHalfCount < firstHalfCount)
      ) {
        gain += 0.22;
      }

      if (gain > bestScore) {
        bestScore = gain;
        bestIdx = item.index;
      }
    }

    if (bestIdx === -1) break;
    const picked = meta[bestIdx]!;
    chosenSet.add(bestIdx);
    selectedIndices.push(bestIdx);
    if (picked.isFirstHalf) firstHalfCount += 1;
    else secondHalfCount += 1;
    for (const axId of axisIds) {
      const p = picked.power[axId] ?? 0;
      if (p > 0) {
        coveredPower[axId] = (coveredPower[axId] ?? 0) + p;
        coveredCount[axId] = (coveredCount[axId] ?? 0) + 1;
      }
    }
  }

  return selectedIndices
    .sort((a, b) => a - b)
    .map((idx) => questions[idx]!);
}

/**
 * Returns the question sequence for a given Archive test and length mode:
 *   - `bodhi`: 6 optimally selected questions maximizing axis & topic coverage
 *   - `irminsul`: full base handcrafted set (12 questions)
 *   - `yggdrasil`: full base set + 6 deep synthesis tradeoffs (18 questions)
 */
export function getQuestionsForLengthMode(
  test: CatalogTestDef,
  mode: CatalogLengthMode
): CatalogQuestionDef[] {
  if (mode === 'bodhi') {
    const shortCount = Math.max(3, Math.min(6, test.questions.length - 1));
    return selectOptimalShortQuestions(test, shortCount);
  }
  if (mode === 'yggdrasil') {
    return [...test.questions, ...buildDeepSynthesisQuestions(test)];
  }
  return test.questions;
}

export function scoreCatalogTest(
  test: CatalogTestDef,
  answers: Record<string, string>,
  activeQuestions?: readonly CatalogQuestionDef[]
): CatalogScoreResult {
  const questions = activeQuestions ?? test.questions;
  const rawSums: Record<string, number> = {};
  const maxPossible: Record<string, number> = {};

  for (const ax of test.axes) {
    rawSums[ax.id] = 0;
    maxPossible[ax.id] = 0;
  }

  for (const q of questions) {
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
