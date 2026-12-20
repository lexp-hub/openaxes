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

  const q1: CatalogQuestionDef = {
    id: `${test.id}_ygg_1`,
    prompt_en: `Deep tradeoff: when ${a0.name_en} collides with ${a1.name_en} in a severe crisis, which yields first?`,
    prompt_it: `Scelta profonda: in una crisi acuta, se ${a0.name_it} entra in conflitto con ${a1.name_it}, cosa cede per primo?`,
    context_en: 'Yggdrasil stress-test forcing a priority ranking between two core axes under pressure.',
    context_it: 'Domanda Yggdrasil che mette alla prova la tua priorità tra due assi chiave sotto pressione.',
    choices: [
      {
        id: 'A',
        label_en: `Protect ${a0.pos_en} above ${a1.name_en}`,
        label_it: `Tutelare ${a0.pos_it} prima di ${a1.name_it}`,
        reasoning_en: `Core commitment to ${a0.pos_en.toLowerCase()} defines your baseline.`,
        reasoning_it: `La priorità va a ${a0.pos_it.toLowerCase()}.`,
        impacts: { [a0.id]: 28, [a1.id]: -18 },
      },
      {
        id: 'B',
        label_en: `Protect ${a1.pos_en} above ${a0.name_en}`,
        label_it: `Tutelare ${a1.pos_it} prima di ${a0.name_it}`,
        reasoning_en: `When forced to choose, ${a1.pos_en.toLowerCase()} carries higher weight.`,
        reasoning_it: `Nel dubbio, ${a1.pos_it.toLowerCase()} pesa di più.`,
        impacts: { [a1.id]: 28, [a0.id]: -18 },
      },
      {
        id: 'C',
        label_en: `Hold ${a0.neg_en} & ${a1.neg_en} steady`,
        label_it: `Mantenere fermi ${a0.neg_it} e ${a1.neg_it}`,
        reasoning_en: `Favor restraint and protective stability during high uncertainty.`,
        reasoning_it: `Privilegia prudenza e tenuta complessiva.`,
        impacts: { [a0.id]: -22, [a1.id]: -22 },
      },
    ],
  };

  const q2: CatalogQuestionDef = {
    id: `${test.id}_ygg_2`,
    prompt_en: `Long-horizon priority: over the next 25 years, which outcome matters most between ${a2.name_en} and ${a3.name_en}?`,
    prompt_it: `Orizzonte 25 anni: cosa conta di più tra ${a2.name_it} e ${a3.name_it}?`,
    context_en: 'Yggdrasil synthesis testing long-term structural direction beyond immediate headlines.',
    context_it: 'Verifica Yggdrasil della direzione strutturale di lungo periodo.',
    choices: [
      {
        id: 'A',
        label_en: `Push decisively toward ${a2.pos_en}`,
        label_it: `Spingere con decisione verso ${a2.pos_it}`,
        reasoning_en: `Accept short-term friction to lock in ${a2.pos_en.toLowerCase()}.`,
        reasoning_it: `Accetta attriti iniziali per consolidare ${a2.pos_it.toLowerCase()}.`,
        impacts: { [a2.id]: 30, [a3.id]: 10 },
      },
      {
        id: 'B',
        label_en: `Anchor strongly in ${a2.neg_en}`,
        label_it: `Ancorarsi saldamente a ${a2.neg_it}`,
        reasoning_en: `Preserve ${a2.neg_en.toLowerCase()} before chasing rapid shifts.`,
        reasoning_it: `Protegge ${a2.neg_it.toLowerCase()} da svolte troppo rapide.`,
        impacts: { [a2.id]: -30, [a3.id]: -10 },
      },
      {
        id: 'C',
        label_en: `Prioritize ${a3.pos_en} above all`,
        label_it: `Mettere al centro ${a3.pos_it}`,
        reasoning_en: `Treats ${a3.pos_en.toLowerCase()} as the decisive lever for future generations.`,
        reasoning_it: `Considera ${a3.pos_it.toLowerCase()} la leva decisiva.`,
        impacts: { [a3.id]: 32 },
      },
    ],
  };

  const negAll: Record<string, number> = {};
  const posAll: Record<string, number> = {};
  const splitAll: Record<string, number> = {};
  axes.forEach((ax, idx) => {
    negAll[ax.id] = -20;
    posAll[ax.id] = 20;
    splitAll[ax.id] = idx % 2 === 0 ? 18 : -18;
  });

  const q3: CatalogQuestionDef = {
    id: `${test.id}_ygg_3`,
    prompt_en: 'Final synthesis: if a constitutional charter could only lock in one overall posture, which fits you best?',
    prompt_it: 'Sintesi finale: quale impostazione complessiva sceglieresti per una carta di principi?',
    context_en: 'Yggdrasil tie-breaker checking overall coherence across every axis in this test.',
    context_it: 'Domanda conclusiva Yggdrasil che verifica la coerenza su tutti gli assi del test.',
    choices: [
      {
        id: 'A',
        label_en: `Boldly pursue ${a0.pos_en} & ${a2.pos_en}`,
        label_it: `Scegliere con forza ${a0.pos_it} e ${a2.pos_it}`,
        reasoning_en: 'Prioritizes forward commitment across the positive poles.',
        reasoning_it: 'Esprime una linea coerente e decisa.',
        impacts: posAll,
      },
      {
        id: 'B',
        label_en: `Firmly guard ${a0.neg_en} & ${a2.neg_en}`,
        label_it: `Difendere con fermezza ${a0.neg_it} e ${a2.neg_it}`,
        reasoning_en: 'Prioritizes protective limits and established foundations.',
        reasoning_it: 'Privilegia limiti chiari e fondamenti stabili.',
        impacts: negAll,
      },
      {
        id: 'C',
        label_en: 'Deliberate balance mixing both sides',
        label_it: 'Equilibrio deliberato che combina le due spinte',
        reasoning_en: 'Avoids one-sided extremes by pairing counterweights.',
        reasoning_it: 'Evita estremi monolitici unendo contrappesi diversi.',
        impacts: splitAll,
      },
    ],
  };

  return [q1, q2, q3];
}

/**
 * Returns the exact question sequence for a given Archive test and length mode.
 * Guarantees Bodhi < Irminsul < Yggdrasil whenever a test has >= 5 base questions.
 */
export function getQuestionsForLengthMode(
  test: CatalogTestDef,
  mode: CatalogLengthMode
): CatalogQuestionDef[] {
  if (mode === 'bodhi') {
    const shortCount = Math.max(3, Math.min(4, test.questions.length - 1));
    return test.questions.slice(0, shortCount);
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
