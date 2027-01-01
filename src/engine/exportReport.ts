import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import conflictsData from '@/data/values/conflicts.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import {
  AnchorMatch,
  AxisDefinition,
  CORE_AXES_ORDER,
  CompassPoint,
  RecalibrationEvent,
  ResponseRecord,
  TestMode,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import {
  StructuralTrait,
  computeVectorMatchPct,
} from '@/engine/math/projection';
import {
  ConflictDef,
  ConflictSide,
  CoreValueDef,
  FormOfGovernment,
  PolicyIssueDef,
  SubAxisDef,
  SystemVectorRef,
  buildIdealCabinet,
  computeConflictStances,
  computeCoreValues,
  computeDimensionalStates,
  computeFarthestOpposites,
  computePolicyIssues,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import nodesIt from '@/i18n/nodes_it.json';
import nodesPl from '@/i18n/nodes_pl.json';
import type { Locale } from '@/i18n/useLocale';
import { AXIS_IT, AXIS_PL, L, RECAL_IT, RECAL_PL } from '@/i18n/translations';

const NODES_IT = nodesIt as Record<
  string,
  { choices?: Record<string, { label?: string }> }
>;
const NODES_PL = nodesPl as Record<
  string,
  { choices?: Record<string, { label?: string }> }
>;

const AXES = coreAxes as AxisDefinition[];

interface CountrySystem {
  id: string;
  name_en: string;
  name_it: string;
  system_en: string;
  system_it: string;
  vector: Record<string, number>;
  alignment_en: string;
  alignment_it: string;
  friction_en: string;
  friction_it: string;
}

interface MovementEntry {
  id: string;
  name_en: string;
  name_it: string;
  region: string;
  vector: Record<string, number>;
  summary_en: string;
  summary_it: string;
}

export interface FullReportInput {
  locale: Locale;
  mode: TestMode;
  positions: Float64Array;
  doubt: Float64Array;
  coherence: number;
  compass: CompassPoint;
  rankedAnchors: AnchorMatch[];
  traits: StructuralTrait[];
  responses: ResponseRecord[];
  recalibrationEvents: RecalibrationEvent[];
  conflictOverrides?: Record<string, ConflictSide>;
}

/**
 * Generates a complete, self-contained Markdown report of an OpenAxes session.
 * Includes Mermaid diagram markup for the reasoning tree, compass coordinates,
 * 6-axis breakdown, revision grafts, closest thinkers/systems/movements, and
 * the step-by-step premise log.
 */
export function buildFullMarkdownReport(input: FullReportInput): string {
  const {
    locale,
    mode,
    positions,
    doubt,
    coherence,
    compass,
    rankedAnchors,
    traits,
    responses,
    recalibrationEvents,
    conflictOverrides,
  } = input;

  const isIt = locale === 'it';
  const tr = (en: string, it: string, pl: string) => L(locale, en, it, pl);
  const axisName = (axis: keyof typeof AXIS_IT) => L(locale, axis, AXIS_IT[axis].name, AXIS_PL[axis].name);
  const dateStr = new Date().toISOString().slice(0, 10);
  const topAnchor = rankedAnchors[0];

  const systems = (systemsData as CountrySystem[])
    .map((sys) => ({
      sys,
      ...computeVectorMatchPct(positions, doubt, sys.vector),
    }))
    .sort((a, b) => b.fitPct - a.fitPct);
  const topSystem = systems[0];

  const movements = (movementsData as MovementEntry[])
    .map((mov) => ({
      mov,
      ...computeVectorMatchPct(positions, doubt, mov.vector),
    }))
    .sort((a, b) => b.fitPct - a.fitPct);
  const topMovement = movements[0];

  const lines: string[] = [];

  lines.push(
    tr(
      `# OpenAxes — Political Profile Report (${dateStr})`,
      `# OpenAxes — Report Profilo Politico (${dateStr})`,
      `# OpenAxes — Raport profilu politycznego (${dateStr})`
    )
  );
  lines.push('');
  lines.push(
    tr(
      `- **Evaluation Mode:** \`${mode}\` (${responses.length} nodes completed)`,
      `- **Modalità:** \`${mode}\` (${responses.length} nodi completati)`,
      `- **Tryb oceny:** \`${mode}\` (${responses.length} ukończonych pytań)`
    )
  );
  lines.push(
    tr(
      `- **Aggregate Coherence:** ${coherence.toFixed(1)}%`,
      `- **Coerenza Complessiva:** ${coherence.toFixed(1)}%`,
      `- **Łączna spójność:** ${coherence.toFixed(1)}%`
    )
  );
  lines.push(
    tr(
      `- **Revisions:** ${recalibrationEvents.length}`,
      `- **Revisioni:** ${recalibrationEvents.length}`,
      `- **Korekty:** ${recalibrationEvents.length}`
    )
  );
  lines.push(
    tr(
      `- **2D Compass Coordinates:** X = ${compass.x.toFixed(1)} (${compass.x < 0 ? 'Collective' : 'Market'}), Y = ${compass.y.toFixed(1)} (${compass.y < 0 ? 'Centralized' : 'Distributed'})`,
      `- **Coordinate Compasso 2D:** X = ${compass.x.toFixed(1)} (${compass.x < 0 ? 'Collettivo' : 'Mercato'}), Y = ${compass.y.toFixed(1)} (${compass.y < 0 ? 'Centralizzato' : 'Distribuito'})`,
      `- **Współrzędne kompasu 2D:** X = ${compass.x.toFixed(1)} (${compass.x < 0 ? 'Wspólnota' : 'Rynek'}), Y = ${compass.y.toFixed(1)} (${compass.y < 0 ? 'Centralizacja' : 'Decentralizacja'})`
    )
  );
  lines.push('');

  // Closest Thinkers & System & Movement
  lines.push(isIt ? '## 1. Affinità Principali' : '## 1. Primary Affinities');
  lines.push('');
  if (topAnchor) {
    lines.push(
      isIt
        ? `### Ideologia e Pensatore Più Compatibile: ${topAnchor.anchor.label} (${topAnchor.confidenceScore.toFixed(0)}%)`
        : `### Closest Ideology & Thinker: ${topAnchor.anchor.label} (${topAnchor.confidenceScore.toFixed(0)}%)`
    );
    lines.push(`- **${topAnchor.anchor.thinker_name}** — ${topAnchor.anchor.thinker_role}`);
    lines.push(`- **${isIt ? 'Scuola' : 'School'}:** ${topAnchor.anchor.school_of_thought}`);
    lines.push(
      `- **${isIt ? 'Testi principali' : 'Primary texts'}:** ${topAnchor.anchor.primary_texts.join('; ')}`
    );
    lines.push('');
  }

  if (rankedAnchors.length > 1) {
    lines.push(isIt ? '**Altre ancore affini:**' : '**Runner-up anchors:**');
    for (const m of rankedAnchors.slice(1, 4)) {
      lines.push(
        `- ${m.anchor.thinker_name} (${m.anchor.label}): **${m.confidenceScore.toFixed(0)}%**`
      );
    }
    lines.push('');
  }

  if (topSystem) {
    lines.push(
      isIt
        ? `### Sistema Politico / Paese Più Vicino: ${topSystem.sys.name_it} (${topSystem.fitPct.toFixed(0)}%)`
        : `### Closest Political System / Country: ${topSystem.sys.name_en} (${topSystem.fitPct.toFixed(0)}%)`
    );
    lines.push(
      `- **${isIt ? 'Modello' : 'Model'}:** ${isIt ? topSystem.sys.system_it : topSystem.sys.system_en}`
    );
    lines.push(
      `- **${isIt ? 'Allineamento' : 'Alignment'}:** ${isIt ? topSystem.sys.alignment_it : topSystem.sys.alignment_en}`
    );
    lines.push(
      `- **${isIt ? 'Frizione principale' : 'Key friction'}:** ${isIt ? topSystem.sys.friction_it : topSystem.sys.friction_en}`
    );
    lines.push('');
  }

  if (topMovement) {
    lines.push(
      isIt
        ? `### Movimento Politico Più Vicino: ${topMovement.mov.name_it} (${topMovement.fitPct.toFixed(0)}%)`
        : `### Closest Political Movement: ${topMovement.mov.name_en} (${topMovement.fitPct.toFixed(0)}%)`
    );
    lines.push(
      `- **${isIt ? 'Ambito' : 'Scope'}:** ${topMovement.mov.region}`
    );
    lines.push(
      `- ${isIt ? topMovement.mov.summary_it : topMovement.mov.summary_en}`
    );
    lines.push('');
  }

  // 6-Axis Table
  lines.push(tr('## 2. 6-Axis Profile (Position Pᵢ & Uncertainty Dᵢ)', '## 2. Profilo sui 6 Assi (Posizione Pᵢ & Incertezza Dᵢ)', '## 2. Profil 6 osi (Pozycja Pᵢ i niepewność Dᵢ)'));
  lines.push('');
  lines.push(
    tr(
      '| Axis | Negative Pole (-100) | Positive Pole (+100) | Position Pᵢ | Doubt Dᵢ |',
      '| Asse | Polo Negativo (-100) | Polo Positivo (+100) | Posizione Pᵢ | Dubbio Dᵢ |',
      '| Oś | Biegun ujemny (-100) | Biegun dodatni (+100) | Pozycja Pᵢ | Niepewność Dᵢ |'
    )
  );
  lines.push('| --- | --- | --- | ---: | ---: |');
  CORE_AXES_ORDER.forEach((axis, idx) => {
    const def = AXES.find((a) => a.name === axis);
    const name = axisName(axis);
    const negPole = L(locale, def?.negative_pole ?? '-100', AXIS_IT[axis].negative_pole, AXIS_PL[axis].negative_pole);
    const posPole = L(locale, def?.positive_pole ?? '+100', AXIS_IT[axis].positive_pole, AXIS_PL[axis].positive_pole);
    const p = positions[idx] ?? 0;
    const d = doubt[idx] ?? 100;
    lines.push(
      `| ${name} | ${negPole} | ${posPole} | ${p >= 0 ? '+' : ''}${p.toFixed(1)} | ${d.toFixed(1)}% |`
    );
  });
  lines.push('');

  // Structural Traits
  if (traits.length > 0) {
    lines.push(isIt ? '## 3. Tratti Strutturali' : '## 3. Structural Traits');
    lines.push('');
    for (const tr of traits) {
      const label = isIt ? tr.label_it : tr.label_en;
      const desc = isIt ? tr.desc_it : tr.desc_en;
      lines.push(`- **${label}**: ${desc}`);
    }
    lines.push('');
  }

  // Mermaid Reasoning Tree
  lines.push(
    isIt
      ? '## 4. Schema Albero del Ragionamento (Mermaid)'
      : '## 4. Reasoning Tree Schema (Mermaid)'
  );
  lines.push('');
  lines.push('```mermaid');
  lines.push('flowchart TD');
  lines.push('  ROOT(["OpenAxes"])');
  const graftedSet = new Set(recalibrationEvents.map((e) => e.triggered_by_node));
  responses.forEach((resp, idx) => {
    const axisLabel = isIt ? AXIS_IT[resp.category].name : resp.category;
    const nodeId = `N${idx}`;
    const safeLabel = `${axisLabel} T${resp.tier}`;
    lines.push(`  ${nodeId}["${safeLabel}"]`);
    if (idx === 0 || resp.tier === 1) {
      lines.push(`  ROOT --> ${nodeId}`);
    } else {
      lines.push(`  N${idx - 1} --> ${nodeId}`);
    }
    if (graftedSet.has(resp.node_id)) {
      lines.push(`  style ${nodeId} fill:#F5E6E1,stroke:#9E4B2F,color:#1D2420`);
    }
  });
  lines.push('```');
  lines.push('');

  // Revisions
  lines.push(isIt ? '## 5. Revisioni' : '## 5. Revisions');
  lines.push('');
  if (recalibrationEvents.length === 0) {
    lines.push(
      isIt
        ? 'Nessuna contraddizione rilevata in questa sessione.'
        : 'No contradictions detected in this session.'
    );
  } else {
    for (const ev of recalibrationEvents) {
      const desc = L(locale, ev.description, RECAL_IT[ev.rule_id] ?? ev.description, RECAL_PL[ev.rule_id] ?? ev.description);
      lines.push(`- **${ev.rule_id}** (${ev.triggered_by_node}): ${desc}`);
    }
  }
  lines.push('');

  // Step-by-step Log
  lines.push(
    isIt
      ? '## 6. Registro Cronologico delle Premesse'
      : '## 6. Step-by-Step Reasoning Log'
  );
  lines.push('');
  responses.forEach((resp, idx) => {
    const label = axisName(resp.category);
    const choiceText =
      locale === 'it'
        ? (NODES_IT[resp.node_id]?.choices?.[resp.choice_id]?.label ?? resp.choice_label)
        : locale === 'pl'
        ? (NODES_PL[resp.node_id]?.choices?.[resp.choice_id]?.label ?? resp.choice_label)
        : resp.choice_label;
    lines.push(
      `${idx + 1}. **[${label} · Tier ${resp.tier}]** \`${resp.node_id}\` → *${choiceText}*`
    );
  });
  lines.push('');

  // Extended Dossier Sections
  const rankedGovs = rankFormsOfGovernment(
    positions,
    doubt,
    governmentsData as FormOfGovernment[]
  );
  const topGov = rankedGovs[0];
  if (topGov) {
    lines.push(
      isIt ? '## 7. Forma di Governo Ideale' : '## 7. Ideal Form of Government'
    );
    lines.push('');
    lines.push(
      `- **${isIt ? topGov.government.name_it : topGov.government.name_en}** (${isIt ? topGov.government.category_it : topGov.government.category_en} — **${Math.round(topGov.fitPct)}%**)`
    );
    lines.push(
      `- **${isIt ? 'Istituzioni' : 'Institutions'}:** ${isIt ? topGov.government.institutions_it : topGov.government.institutions_en}`
    );
    lines.push(
      `- **${isIt ? 'Contrappesi' : 'Checks & Limits'}:** ${isIt ? topGov.government.checks_it : topGov.government.checks_en}`
    );
    lines.push(
      `- **${isIt ? 'Riferimenti' : 'Examples'}:** ${isIt ? topGov.government.examples_it : topGov.government.examples_en}`
    );
    lines.push('');
  }

  const coreValues = computeCoreValues(positions, doubt, coreValuesData as CoreValueDef[]);
  lines.push(isIt ? `## 8. ${coreValues.length} Valori Fondamentali` : `## 8. ${coreValues.length} Core Values`);
  lines.push('');
  lines.push(
    isIt
      ? '| Valore | Polo Dominante | Percentuale |'
      : '| Value | Dominant Pole | Share |'
  );
  lines.push('| --- | --- | ---: |');
  for (const cv of coreValues) {
    const pos = cv.score >= 0;
    const pct = pos ? cv.pct : 100 - cv.pct;
    const pole = pos
      ? isIt ? cv.def.pos_label_it : cv.def.pos_label_en
      : isIt ? cv.def.neg_label_it : cv.def.neg_label_en;
    lines.push(`| ${isIt ? cv.def.name_it : cv.def.name_en} | ${pole} | ${pct}% |`);
  }
  lines.push('');

  const subAxes = computeSubAxes(positions, doubt, responses, subAxesData as SubAxisDef[]);
  lines.push(isIt ? '## 9. 12 Sottocategorie Analitiche' : '## 9. 12 Analytical Sub-Axes');
  lines.push('');
  lines.push(
    isIt
      ? '| Dominio | Sottocategoria | Punteggio |'
      : '| Domain | Sub-Axis | Score |'
  );
  lines.push('| --- | --- | ---: |');
  for (const sa of subAxes) {
    lines.push(
      `| ${sa.def.domain} | ${isIt ? sa.def.name_it : sa.def.name_en} | ${sa.score >= 0 ? '+' : ''}${sa.score.toFixed(0)} |`
    );
  }
  lines.push('');

  const cabinet = buildIdealCabinet(positions, doubt, theoreticalAnchors as TheoreticalAnchor[]);
  lines.push(
    isIt ? '## 10. Governo Ideale (5 Ministeri)' : '## 10. Ideal Cabinet (5 Portfolios)'
  );
  lines.push('');
  for (const seat of cabinet) {
    lines.push(
      `- **${isIt ? seat.title_it : seat.title_en}:** ${seat.anchor.thinker_name} (${seat.anchor.label}) — **${Math.round(seat.confidenceScore)}%**`
    );
  }
  lines.push('');

  const opposites = computeFarthestOpposites(
    positions,
    doubt,
    theoreticalAnchors as TheoreticalAnchor[],
    systemsData as SystemVectorRef[]
  );
  lines.push(isIt ? '## 11. Poli Opposti' : '## 11. Farthest Opposites');
  lines.push('');
  if (opposites.anchor) {
    lines.push(
      `- **${isIt ? 'Ideologia più lontana' : 'Farthest Ideology'}:** ${opposites.anchor.anchor.label} (${opposites.anchor.anchor.thinker_name}) — **${opposites.anchorDivergencePct}%**`
    );
  }
  if (opposites.system) {
    lines.push(
      `- **${isIt ? 'Sistema più lontano' : 'Farthest System'}:** ${isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en} — **${opposites.systemDivergencePct}%**`
    );
  }
  lines.push('');

  const dimStates = computeDimensionalStates(
    positions,
    doubt,
    systemsData as SystemVectorRef[]
  );
  lines.push(
    isIt
      ? '## 12. Stati Moderni e Storici per Dimensione'
      : '## 12. Modern & Historical States by Dimension'
  );
  lines.push('');
  lines.push(isIt ? '**Stati moderni:**' : '**Modern states:**');
  for (const dm of dimStates.modern) {
    lines.push(`- ${dm.role.toUpperCase()}: **${isIt ? dm.item.name_it : dm.item.name_en}** (${Math.round(dm.fitPct)}%)`);
  }
  lines.push('');
  lines.push(isIt ? '**Stati storici:**' : '**Historical states:**');
  for (const dm of dimStates.historical) {
    lines.push(`- ${dm.role.toUpperCase()}: **${isIt ? dm.item.name_it : dm.item.name_en}** (${Math.round(dm.fitPct)}%)`);
  }
  lines.push('');

  const issues = computePolicyIssues(
    positions,
    doubt,
    policyIssuesData as PolicyIssueDef[]
  );
  lines.push(isIt ? '## 13. 8 Temi di Policy' : '## 13. 8 Policy Issues');
  lines.push('');
  for (const is of issues) {
    const stance = is.dominantPositive
      ? isIt ? is.def.pos_stance_it : is.def.pos_stance_en
      : isIt ? is.def.neg_stance_it : is.def.neg_stance_en;
    lines.push(`- **${isIt ? is.def.topic_it : is.def.topic_en}:** ${stance} (${is.dominantPct}%)`);
  }
  lines.push('');

  const conflicts = computeConflictStances(
    positions,
    doubt,
    conflictsData as ConflictDef[],
    conflictOverrides
  );
  lines.push(
    isIt
      ? '## 14. Conflitti e Posizioni Personali'
      : '## 14. Conflicts & Personal Stances'
  );
  lines.push('');
  for (const cr of conflicts) {
    const stance =
      cr.side === 'neutral'
        ? (isIt ? 'Neutrale' : 'Neutral')
        : cr.side === 'A'
        ? (isIt ? cr.def.side_a_it : cr.def.side_a_en)
        : (isIt ? cr.def.side_b_it : cr.def.side_b_en);
    lines.push(
      `- [${cr.def.category.toUpperCase()}] **${isIt ? cr.def.title_it : cr.def.title_en}:** ${stance} (${cr.pct}%)${cr.isUserOverride ? ' *(manual)*' : ''}`
    );
  }
  lines.push('');

  return lines.join('\n');
}
