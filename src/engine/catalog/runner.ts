/**
 * @fileoverview Pure scoring & length-mode engine for OpenAxes Archive tests.
 *
 * Supports the universal three-tier length system across every test:
 *   - `bodhi`: concise core questions (fast overview)
 *   - `irminsul`: full standard question set
 *   - `yggdrasil`: full set + 3 deep tradeoff/edge-case synthesis dilemmas
 */
import { clamp } from '@/engine/math/vector';
import type { Locale } from '@/i18n/useLocale';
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
    enLead: string,
    itLead: string,
    enCtx: string,
    itCtx: string
  ): CatalogQuestionDef => ({
    id: `${test.id}_ygg_${num}`,
    prompt_en: `${enLead} — if you can only protect one side, do you choose ${axA.pos_en} or ${axB.pos_en}?`,
    prompt_it: `${itLead} — se puoi proteggere solo un lato, scegli ${axA.pos_it} o ${axB.pos_it}?`,
    context_en: enCtx,
    context_it: itCtx,
    choices: [
      {
        id: 'A',
        label_en: `Choose ${axA.pos_en}`,
        label_it: `Scegliere ${axA.pos_it}`,
        reasoning_en: `In a tight spot, you put ${axA.pos_en.toLowerCase()} first, even if ${axB.name_en.toLowerCase()} takes a hit.`,
        reasoning_it: `Nei momenti difficili metti al primo posto ${axA.pos_it.toLowerCase()}, accettando un compromesso su ${axB.name_it.toLowerCase()}.`,
        impacts: { [axA.id]: 26, [axB.id]: -16 },
      },
      {
        id: 'B',
        label_en: `Choose ${axB.pos_en}`,
        label_it: `Scegliere ${axB.pos_it}`,
        reasoning_en: `You put ${axB.pos_en.toLowerCase()} first, even when it limits ${axA.name_en.toLowerCase()}.`,
        reasoning_it: `Dai la precedenza a ${axB.pos_it.toLowerCase()}, anche se questo limita ${axA.name_it.toLowerCase()}.`,
        impacts: { [axB.id]: 26, [axA.id]: -16 },
      },
      {
        id: 'C',
        label_en: `Protect ${axA.neg_en} & ${axB.neg_en}`,
        label_it: `Difendere ${axA.neg_it} e ${axB.neg_it}`,
        reasoning_en: 'You prefer caution, clear limits, and avoiding big sudden swings.',
        reasoning_it: 'Preferisci prudenza, limiti chiari ed evitare scossoni bruschi.',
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
    prompt_en: 'Big-picture check: if you had to write one rule for the next 20 years on this topic, which feels most honest?',
    prompt_it: 'Sguardo d’insieme: se dovessi scrivere una sola regola per i prossimi 20 anni su questo tema, quale sceglieresti?',
    context_en: 'Final check to confirm whether your overall leaning stays steady across the whole topic.',
    context_it: 'Domanda finale per verificare se il tuo orientamento resta coerente su tutto il tema.',
    choices: [
      {
        id: 'A',
        label_en: `Lean clearly toward ${a0.pos_en} & ${a2.pos_en}`,
        label_it: `Puntare chiaramente su ${a0.pos_it} e ${a2.pos_it}`,
        reasoning_en: 'You stay committed to bold, consistent direction across the board.',
        reasoning_it: 'Mantieni una direzione netta e coerente su tutti gli aspetti principali.',
        impacts: posAll,
      },
      {
        id: 'B',
        label_en: `Anchor on ${a0.neg_en} & ${a2.neg_en}`,
        label_it: `Ancorarti a ${a0.neg_it} e ${a2.neg_it}`,
        reasoning_en: 'You consistently favor stability, protection, and clear guardrails.',
        reasoning_it: 'Privilegi con costanza stabilità, tutele e confini sicuri.',
        impacts: negAll,
      },
      {
        id: 'C',
        label_en: 'Keep both sides in check',
        label_it: 'Tenere entrambi i lati in equilibrio',
        reasoning_en: 'You intentionally mix strengths from both sides to avoid blind spots.',
        reasoning_it: 'Unire contrappesi dei due lati per ridurre i punti ciechi.',
        impacts: splitAll,
      },
    ],
  };

  const pairSpecs: [typeof a0, typeof a0, string, string, string, string][] =
    axes.length >= 4
      ? [
          [a0, a1, 'During an unexpected crisis', 'Durante una crisi improvvisa', 'Urgent moments force real priorities rather than ideal wishes.', 'Le emergenze mostrano le priorità reali più delle intenzioni ideali.'],
          [a2, a3, 'Looking 25 years ahead', 'Guardando a 25 anni da oggi', 'Weighs what matters most for the next generation.', 'Chiede cosa conta di più per la prossima generazione.'],
          [a0, a2, 'When rules and budgets collide', 'Quando regole e budget si scontrano', 'Everyday public choices rarely let you maximize everything at once.', 'Nella realtà raramente si può ottenere tutto insieme.'],
          [a1, a3, 'In a practical compromise', 'In un compromesso concreto', 'Tests which principle you hold onto when others push back.', 'Verifica quale principio mantieni quando gli altri spingono in senso opposto.'],
          [a0, a3, 'As a founding principle', 'Come principio fondativo', 'Checks which value belongs at the very top of the charter.', 'Controlla quale valore metteresti in cima alle regole comuni.'],
        ]
      : axes.length === 3
      ? [
          [a0, a1, 'During an unexpected crisis', 'Durante una crisi improvvisa', 'Urgent moments force real priorities.', 'Le emergenze mostrano le priorità reali.'],
          [a1, a2, 'Looking 25 years ahead', 'Guardando a 25 anni da oggi', 'Weighs what matters most for the future.', 'Chiede cosa conta di più per il futuro.'],
          [a2, a0, 'When rules and budgets collide', 'Quando regole e budget si scontrano', 'Tests hard everyday trade-offs.', 'Verifica i compromessi quotidiani più difficili.'],
          [a0, a2, 'In a practical compromise', 'In un compromesso concreto', 'Shows what you defend first.', 'Mostra cosa difendi per primo.'],
          [a1, a0, 'As a founding principle', 'Come principio fondativo', 'Checks your top-priority value.', 'Controlla il valore che metti al primo posto.'],
        ]
      : [
          [a0, a1, 'During an unexpected crisis', 'Durante una crisi improvvisa', 'Urgent moments force real priorities.', 'Le emergenze mostrano le priorità reali.'],
          [a1, a0, 'Looking 25 years ahead', 'Guardando a 25 anni da oggi', 'Weighs what matters most for the future.', 'Chiede cosa conta di più per il futuro.'],
          [a0, a1, 'When rules and budgets collide', 'Quando regole e budget si scontrano', 'Tests hard everyday trade-offs.', 'Verifica i compromessi quotidiani.'],
          [a1, a0, 'In a practical compromise', 'In un compromesso concreto', 'Shows what you defend first.', 'Mostra cosa difendi per primo.'],
          [a0, a1, 'As a founding principle', 'Come principio fondativo', 'Checks your top-priority value.', 'Controlla il valore che metti al primo posto.'],
        ];

  return [
    ...pairSpecs.map(([axA, axB, enLead, itLead, enCtx, itCtx], idx) =>
      pairQuestion(idx + 1, axA, axB, enLead, itLead, enCtx, itCtx)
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

/** Returns a short, everyday-language interpretation of one axis score. */
export function getAxisPlainInsight(
  axisScore: CatalogAxisScore,
  locale: Locale
): string {
  const isIt = locale === 'it';
  const isPl = locale === 'pl';
  const mag = Math.abs(axisScore.score);
  const pos = axisScore.score >= 0;
  const dom = pos
    ? (isIt ? axisScore.axis.pos_it : axisScore.axis.pos_en)
    : (isIt ? axisScore.axis.neg_it : axisScore.axis.neg_en);
  const other = pos
    ? (isIt ? axisScore.axis.neg_it : axisScore.axis.neg_en)
    : (isIt ? axisScore.axis.pos_it : axisScore.axis.pos_en);

  if (mag < 16) {
    if (isPl) {
      return `Bardzo zrównoważone stanowisko na osi ${axisScore.axis.name_en}: łączysz ${axisScore.axis.neg_en} i ${axisScore.axis.pos_en} zależnie od sytuacji.`;
    }
    return isIt
      ? `Posizione molto equilibrata su ${axisScore.axis.name_it}: combini elementi di ${axisScore.axis.neg_it} e ${axisScore.axis.pos_it} secondo il caso.`
      : `Very balanced on ${axisScore.axis.name_en}: you mix ${axisScore.axis.neg_en} and ${axisScore.axis.pos_en} depending on the situation.`;
  }
  if (mag < 45) {
    if (isPl) {
      return `Umiarkowany przechył w stronę ${dom}, z zachowaniem miejsca na ${other}.`;
    }
    return isIt
      ? `Tendenza moderata verso ${dom}, ma mantieni spazio per elementi di ${other}.`
      : `Moderate lean toward ${dom}, while still leaving room for ${other}.`;
  }
  if (mag < 72) {
    if (isPl) {
      return `Wyraźna preferencja dla ${dom}: to stały punkt odniesienia w Twoich odpowiedziach.`;
    }
    return isIt
      ? `Orientamento chiaro verso ${dom}: è un punto fermo nelle tue scelte su questo tema.`
      : `Clear preference for ${dom}: this is a steady anchor across your answers.`;
  }
  if (isPl) {
    return `Bardzo silne przekonanie co do ${dom}: prawie zawsze stawiasz je przed ${other}.`;
  }
  return isIt
    ? `Convizione molto forte per ${dom}: lo metti quasi sempre davanti a ${other}.`
    : `Very strong conviction for ${dom}: you almost always place it ahead of ${other}.`;
}
