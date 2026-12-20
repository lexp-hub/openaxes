import { useMemo, useState } from 'react';
import { AXIS_COLORS, AxisIcon, AxisSvgGlyph } from '@/components/icons/AxisIcon';
import { AXIS_INDEX_MAP } from '@/engine/math/vector';
import {
  AxisName,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import nodesItRaw from '@/i18n/nodes_it.json';
import { AXIS_IT, RECAL_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

type NodeTranslation = {
  prompt: string;
  epistemic_context: string;
  choices: Record<string, { label: string; reasoning: string }>;
};

const NODES_IT = nodesItRaw as Record<string, NodeTranslation>;

interface TreeTopologyProps {
  responses: readonly ResponseRecord[];
  recalibrationEvents: readonly RecalibrationEvent[];
  positions: Float64Array;
  doubt: Float64Array;
}

/**
 * Rich thematic sub-domain labels for individual DAG nodes so the Reasoning
 * Tree communicates concrete political/economic branches (e.g. Property Model,
 * Reform vs. Rupture, AI Governance, Land & Rent) rather than flat axis labels.
 */
const NODE_SUBDOMAIN: Record<string, { en: string; it: string }> = {
  SOV_ROOT_001: { en: 'Source of Rule', it: 'Fonte del Potere' },
  ECO_ROOT_002: { en: 'Economic Order', it: 'Ordine Economico' },
  CUL_ROOT_003: { en: 'Civic Identity', it: 'Identità Civica' },
  PRG_ROOT_004: { en: 'Tech Pace', it: 'Ritmo Tecnico' },
  ECL_ROOT_005: { en: 'Nature & Growth', it: 'Natura e Crescita' },
  JUS_ROOT_006: { en: 'Purpose of Law', it: 'Senso della Pena' },
  SOV_AX_007: { en: 'Local Autonomy', it: 'Autonomia Locale' },
  ECO_AX_008: { en: 'Market & Commons', it: 'Mercato e Comuni' },
  CUL_AX_009: { en: 'Social Cohesion', it: 'Coesione Sociale' },
  PRG_AX_010: { en: 'Risk & Innovation', it: 'Rischio e Sviluppo' },
  ECL_AX_011: { en: 'Energy & Limits', it: 'Energia e Limiti' },
  JUS_AX_012: { en: 'Rights & Order', it: 'Diritti e Ordine' },
  SOV_EXEC_013: { en: 'Executive Power', it: 'Potere Esecutivo' },
  ECO_PROP_014: { en: 'Property Model', it: 'Modello Proprietà' },
  ECO_PLAN_015: { en: 'Plan vs. Market', it: 'Piano vs. Mercato' },
  CUL_SYN_016: { en: 'Cultural Norms', it: 'Norme Culturali' },
  PRG_SYN_017: { en: 'AI Governance', it: 'Governance IA' },
  JUS_SYN_018: { en: 'Harm & Repair', it: 'Danno e Riparo' },
  SOV_FED_019: { en: 'Federalism', it: 'Federalismo' },
  ECO_LAND_020: { en: 'Land & Rent', it: 'Terra e Rendita' },
  CUL_SPEECH_021: { en: 'Free Expression', it: 'Libertà Espressione' },
  PRG_GEO_022: { en: 'Geoengineering', it: 'Geoingegneria' },
  ECL_REW_023: { en: 'Rewilding', it: 'Rinaturazione' },
  JUS_ABOL_024: { en: 'Carceral System', it: 'Sistema Carcerario' },
  SOV_SORT_025: { en: 'Direct Democracy', it: 'Democrazia Diretta' },
  ECO_PAT_026: { en: 'Commons & Patents', it: 'Brevetti e Comuni' },
  CUL_ASSIM_028: { en: 'Integration', it: 'Integrazione' },
  PRG_BIO_029: { en: 'Biotech Ethics', it: 'Bioetica' },
  ECL_WORK_030: { en: 'Work & Degrowth', it: 'Lavoro e Decrescita' },
  JUS_MED_031: { en: 'Mediation', it: 'Mediazione' },
  SOV_CONF_032: { en: 'Confederalism', it: 'Confederalismo' },
  ECO_CYB_033: { en: 'Cybernetic Plan', it: 'Piano Cibernetico' },
  CUL_KIN_034: { en: 'Kinship & Family', it: 'Famiglia e Legami' },
  PRG_SLOW_035: { en: 'Reform vs. Rupture', it: 'Riforma vs. Rottura' },
  ECL_SEA_036: { en: 'Ocean Commons', it: 'Comuni Marini' },
  JUS_PREV_038: { en: 'Root Prevention', it: 'Prevenzione' },
};

const AXIS_TIER_FALLBACK: Record<AxisName, { t2: { en: string; it: string }; t3: { en: string; it: string } }> = {
  Sovereignty: {
    t2: { en: 'Governance Form', it: 'Forma di Governo' },
    t3: { en: 'Direct vs. Indirect', it: 'Diretta vs. Indiretta' },
  },
  Economy: {
    t2: { en: 'Enterprise Type', it: 'Tipo di Impresa' },
    t3: { en: 'Mutual / Syndical', it: 'Mutua / Sindacale' },
  },
  Culture: {
    t2: { en: 'Pluralism & Law', it: 'Pluralismo Civico' },
    t3: { en: 'Civil Liberties', it: 'Libertà Civili' },
  },
  Progress: {
    t2: { en: 'Reform vs. Rupture', it: 'Riforma vs. Rottura' },
    t3: { en: 'Frontier Policy', it: 'Politica Frontiera' },
  },
  Ecology: {
    t2: { en: 'Climate Strategy', it: 'Strategia Clima' },
    t3: { en: 'Eco-Commons', it: 'Eco-Comuni' },
  },
  Justice: {
    t2: { en: 'Accountability', it: 'Responsabilità' },
    t3: { en: 'Civic Repair', it: 'Riparo Civico' },
  },
};

const PREVIEW_RESPONSES: ResponseRecord[] = [
  { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 0 },
  { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker & community cooperatives', timestamp: 0 },
  { node_id: 'CUL_ROOT_003', tier: 1, category: 'Culture', choice_id: 'C', choice_label: 'Active structural pluralism', timestamp: 0 },
  { node_id: 'PRG_ROOT_004', tier: 1, category: 'Progress', choice_id: 'B', choice_label: 'Open public-interest oversight', timestamp: 0 },
  { node_id: 'ECL_ROOT_005', tier: 1, category: 'Ecology', choice_id: 'D', choice_label: 'Bioregional commons', timestamp: 0 },
  { node_id: 'JUS_ROOT_006', tier: 1, category: 'Justice', choice_id: 'D', choice_label: 'Restorative community repair', timestamp: 0 },
  { node_id: 'SOV_SORT_025', tier: 2, category: 'Sovereignty', choice_id: 'B', choice_label: 'Citizen juries & referenda', timestamp: 0 },
  { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Enforce binding state quotas', timestamp: 0 },
  { node_id: 'ECO_LAND_020', tier: 2, category: 'Economy', choice_id: 'B', choice_label: 'Land-value public trust', timestamp: 0 },
  { node_id: 'PRG_SYN_017', tier: 2, category: 'Progress', choice_id: 'B', choice_label: 'Open weights & peer review', timestamp: 0 },
  { node_id: 'JUS_SYN_018', tier: 2, category: 'Justice', choice_id: 'B', choice_label: 'Restitution + social support', timestamp: 0 },
  { node_id: 'SOV_CONF_032', tier: 3, category: 'Sovereignty', choice_id: 'B', choice_label: 'Federated mutual-aid compacts', timestamp: 0 },
  { node_id: 'PRG_SLOW_035', tier: 3, category: 'Progress', choice_id: 'B', choice_label: 'Gradual civic reformism', timestamp: 0 },
  { node_id: 'ECL_SEA_036', tier: 3, category: 'Ecology', choice_id: 'B', choice_label: 'Deep-sea extraction moratorium', timestamp: 0 },
];

const PREVIEW_GRAFTS: RecalibrationEvent[] = [
  {
    rule_id: 'GRAFT_PLAN_SOV_02',
    description: 'Adjusts Sovereignty toward Centralized Authority when egalitarian distribution relies on binding national quotas.',
    triggered_by_node: 'ECO_PLAN_015',
    triggered_by_choice: 'Enforce binding state quotas',
    applied_updates: [{ axis: 'Sovereignty', recalibration_factor: -0.25, uncertainty_penalty: 12 }],
  },
];

function trunc(text: string, maxLen = 19): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

/** Deterministic subtle wobble helper so each rounded-square node feels organic and hand-crafted. */
function wobble(seed: number, step: number, amp: number): number {
  return Math.sin(seed * 2.13 + step * 1.77) * amp;
}

/**
 * Slightly wavy, subtly asymmetrical rounded-square SVG path centered at (0,0).
 * Replaces rigid rectangles and sharp leaves while staying crisp, solid, and flat.
 */
function organicWavySquarePath(w: number, h: number, seed: number, r = 14, amp = 2.8): string {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  const w1 = wobble(seed, 1, amp);
  const w2 = wobble(seed, 2, amp);
  const w3 = wobble(seed, 3, amp);
  const w4 = wobble(seed, 4, amp);
  const sx = wobble(seed, 5, amp * 0.55);
  const sy = wobble(seed, 6, amp * 0.55);

  return [
    `M ${(-hw + cr + sx).toFixed(1)} ${(-hh + sy).toFixed(1)}`,
    `Q ${sx.toFixed(1)} ${(-hh - w1).toFixed(1)}, ${(hw - cr - sx * 0.5).toFixed(1)} ${(-hh - sy * 0.5).toFixed(1)}`,
    `Q ${(hw + w2 * 0.35).toFixed(1)} ${(-hh - sy * 0.5).toFixed(1)}, ${(hw + w2 * 0.4).toFixed(1)} ${(-hh + cr).toFixed(1)}`,
    `Q ${(hw + w2).toFixed(1)} ${(sy * 0.7).toFixed(1)}, ${(hw - sx * 0.3).toFixed(1)} ${(hh - cr).toFixed(1)}`,
    `Q ${(hw - sx * 0.3).toFixed(1)} ${(hh + w3 * 0.4).toFixed(1)}, ${(hw - cr).toFixed(1)} ${(hh + sy * 0.5).toFixed(1)}`,
    `Q ${(-sx * 0.5).toFixed(1)} ${(hh + w3).toFixed(1)}, ${(-hw + cr).toFixed(1)} ${(hh - sy * 0.35).toFixed(1)}`,
    `Q ${(-hw - w4 * 0.4).toFixed(1)} ${(hh - sy * 0.35).toFixed(1)}, ${(-hw - w4 * 0.35).toFixed(1)} ${(hh - cr).toFixed(1)}`,
    `Q ${(-hw - w4).toFixed(1)} ${(-sy * 0.6).toFixed(1)}, ${(-hw + cr + sx).toFixed(1)} ${(-hh + cr * 0.05 + sy).toFixed(1)}`,
    'Z',
  ].join(' ');
}

function hashSeed(id: string): number {
  let acc = 0;
  for (let i = 0; i < id.length; i += 1) {
    acc = (acc * 31 + id.charCodeAt(i)) % 997;
  }
  return acc;
}

/** Smooth organic cubic Bézier branch curve between parent and child. */
function branchCurve(x1: number, y1: number, x2: number, y2: number): string {
  const dy = y2 - y1;
  return `M ${x1} ${y1} C ${x1} ${y1 + dy * 0.52}, ${x2} ${y2 - dy * 0.45}, ${x2} ${y2}`;
}

export function TreeTopology({
  responses,
  recalibrationEvents,
  doubt,
}: TreeTopologyProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;

  const isPreview = responses.length === 0;
  const activeResponses = isPreview ? PREVIEW_RESPONSES : responses;
  const activeGrafts = isPreview ? PREVIEW_GRAFTS : recalibrationEvents;

  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = isPreview ? 82 : Math.max(0, Math.min(100, 100 - meanDoubt));

  const graftByNode = useMemo(() => {
    const map = new Map<string, RecalibrationEvent>();
    for (const ev of activeGrafts) {
      map.set(ev.triggered_by_node, ev);
    }
    return map;
  }, [activeGrafts]);

  const { tier1, tier2, tier3, allDisplayNodes } = useMemo(() => {
    const t1ByAxis = new Map<string, ResponseRecord>();
    for (const r of activeResponses) {
      if (r.tier === 1 && !t1ByAxis.has(r.category)) {
        t1ByAxis.set(r.category, r);
      }
    }
    const t1 = CORE_AXES_ORDER.map((axis) => t1ByAxis.get(axis)).filter(
      (r): r is ResponseRecord => Boolean(r)
    );
    const t2 = activeResponses.filter((r) => r.tier === 2);
    const t3 = activeResponses.filter((r) => r.tier === 3);
    return {
      tier1: t1,
      tier2: t2,
      tier3: t3,
      allDisplayNodes: [...t1, ...t2, ...t3],
    };
  }, [activeResponses]);

  const W = 1120;
  const rootX = W / 2;
  const rootY = 64;

  const hasT2 = tier2.length > 0;
  const hasT3 = tier3.length > 0;
  const H = hasT3 ? 548 : hasT2 ? 404 : 290;

  const laidOut = useMemo(() => {
    const minX = 118;
    const maxX = W - 118;
    const t1Nodes = tier1.map((r, i) => {
      const ratio = tier1.length > 1 ? i / (tier1.length - 1) : 0.5;
      const x = minX + ratio * (maxX - minX);
      const arch = Math.sin(ratio * Math.PI) * 20;
      return { r, x, y: 196 - arch, tier: 1 as const };
    });

    const t1ByAxis = new Map(t1Nodes.map((n) => [n.r.category, n]));

    const t2Grouped = new Map<string, ResponseRecord[]>();
    for (const r of tier2) {
      const arr = t2Grouped.get(r.category) ?? [];
      arr.push(r);
      t2Grouped.set(r.category, arr);
    }

    const t2Nodes: { r: ResponseRecord; x: number; y: number; px: number; py: number; tier: 2 }[] = [];
    t2Grouped.forEach((arr, axis) => {
      const parent = t1ByAxis.get(axis as AxisName);
      const px = parent?.x ?? rootX;
      const py = parent?.y ?? rootY;
      const capped = arr.slice(0, 3);
      capped.forEach((r, idx) => {
        const offset = (idx - (capped.length - 1) / 2) * 86;
        const x = Math.max(92, Math.min(W - 92, px + offset));
        const y = 330 + (idx % 2) * 28;
        t2Nodes.push({ r, x, y, px, py, tier: 2 });
      });
    });

    const t2ByAxis = new Map<string, { x: number; y: number }>();
    for (const n of t2Nodes) {
      if (!t2ByAxis.has(n.r.category)) t2ByAxis.set(n.r.category, { x: n.x, y: n.y });
    }

    const t3Slice = tier3.slice(0, 10);
    const t3Nodes = t3Slice.map((r, i) => {
      const parent =
        t2ByAxis.get(r.category) ??
        t1ByAxis.get(r.category) ?? { x: rootX, y: 200 };
      const ratio = t3Slice.length > 1 ? i / (t3Slice.length - 1) : 0.5;
      const x = 104 + ratio * (W - 208);
      const y = 468 - Math.sin(ratio * Math.PI) * 18 + (i % 2) * 18;
      return { r, x, y, px: parent.x, py: parent.y, tier: 3 as const };
    });

    return { t1Nodes, t2Nodes, t3Nodes };
  }, [tier1, tier2, tier3, rootX, rootY]);

  const selectedRecord = allDisplayNodes.find((r) => r.node_id === selectedId);
  const selectedGraft = selectedRecord ? graftByNode.get(selectedRecord.node_id) : undefined;

  const getAxisLabel = (cat: AxisName) =>
    isIt ? AXIS_IT[cat].name : cat;

  const getSubdomainLabel = (r: ResponseRecord) => {
    const exact = NODE_SUBDOMAIN[r.node_id];
    if (exact) return isIt ? exact.it : exact.en;
    const fb = AXIS_TIER_FALLBACK[r.category];
    if (r.tier === 2) return isIt ? fb.t2.it : fb.t2.en;
    if (r.tier === 3) return isIt ? fb.t3.it : fb.t3.en;
    return getAxisLabel(r.category);
  };

  const getChoiceText = (r: ResponseRecord) =>
    isIt
      ? NODES_IT[r.node_id]?.choices?.[r.choice_id]?.label ?? r.choice_label
      : r.choice_label;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {isPreview && (
        <div
          className="oa-mono"
          style={{
            fontSize: '0.74rem',
            color: '#4B5563',
            textAlign: 'center',
            padding: '0.45rem 0.85rem',
            borderRadius: '999px',
            background: '#EFF2EC',
            alignSelf: 'center',
          }}
        >
          {t.sampleNotice}
        </div>
      )}

      {/* Solid flat organic reasoning tree — wavy rounded-square nodes, crisp SVG axis icons */}
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          borderRadius: '16px',
          background: '#ECEFE9',
          padding: '14px 8px',
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: '100%', minWidth: '640px', height: 'auto', display: 'block' }}
          role="img"
          aria-label={isIt ? 'Albero organico del ragionamento' : 'Organic reasoning tree'}
        >
          {/* Tier labels along left edge */}
          <text x="18" y="180" fill="#6F7C73" fontSize="9.5" fontFamily="ui-monospace, monospace" fontWeight="700">
            {isIt ? 'RADICI · T1' : 'ROOTS · T1'}
          </text>
          {hasT2 && (
            <text x="18" y="324" fill="#6F7C73" fontSize="9.5" fontFamily="ui-monospace, monospace" fontWeight="700">
              {isIt ? 'RAMI · T2' : 'BRANCHES · T2'}
            </text>
          )}
          {hasT3 && (
            <text x="18" y="458" fill="#6F7C73" fontSize="9.5" fontFamily="ui-monospace, monospace" fontWeight="700">
              {isIt ? 'CHIOMA · T3' : 'CANOPY · T3'}
            </text>
          )}

          {/* Tapered solid stems: Root -> Tier 1 */}
          {laidOut.t1Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b1-${n.r.node_id}`}
                d={branchCurve(rootX, rootY + 26, n.x, n.y - 30)}
                fill="none"
                stroke={isGraft ? '#B85D3B' : '#4C6B5C'}
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeDasharray={isGraft ? '6 4' : undefined}
              />
            );
          })}

          {/* Solid stems: Tier 1 -> Tier 2 */}
          {laidOut.t2Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b2-${n.r.node_id}`}
                d={branchCurve(n.px, n.py + 30, n.x, n.y - 26)}
                fill="none"
                stroke={isGraft ? '#B85D3B' : '#648574'}
                strokeWidth={isGraft ? 3 : 2.5}
                strokeLinecap="round"
                strokeDasharray={isGraft ? '5 4' : undefined}
              />
            );
          })}

          {/* Solid stems: Tier 2 -> Tier 3 */}
          {laidOut.t3Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b3-${n.r.node_id}`}
                d={branchCurve(n.px, n.py + 26, n.x, n.y - 24)}
                fill="none"
                stroke={isGraft ? '#B85D3B' : '#7E9C8B'}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeDasharray={isGraft ? '4 4' : undefined}
              />
            );
          })}

          {/* Root Medallion (solid flat organic wavy badge) */}
          <g transform={`translate(${rootX}, ${rootY})`}>
            <path
              d={organicWavySquarePath(286, 56, 42, 22, 2.6)}
              fill="#1D4B3B"
              stroke="#14372B"
              strokeWidth="2"
            />
            <text y="-4" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
              {isIt ? 'Radice Epistemica' : 'Epistemic Root'}
            </text>
            <text y="13" textAnchor="middle" fill="#D1FAE5" fontSize="10.5" fontFamily="ui-monospace, monospace">
              {Math.round(coherence)}% {isIt ? 'Coerenza' : 'Coherence'} · {activeResponses.length} {isIt ? 'nodi' : 'nodes'}
            </text>
          </g>

          {/* Tier 1 Nodes: Organic wavy rounded squares with crisp Axis SVG icon */}
          {laidOut.t1Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const idxAxis = AXIS_INDEX_MAP[n.r.category];
            const axisDoubt = isPreview ? 20 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
            const accent = AXIS_COLORS[n.r.category] ?? '#1D4B3B';
            const fill = isGraft ? '#FCEAE3' : axisDoubt > 45 ? '#FEF3C7' : '#FFFFFF';
            const stroke = isGraft ? '#B85D3B' : active ? '#111827' : accent;
            const seed = hashSeed(n.r.node_id);

            return (
              <g
                key={n.r.node_id}
                transform={`translate(${n.x}, ${n.y})`}
                onClick={() => setSelectedId(active ? null : n.r.node_id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedId(active ? null : n.r.node_id);
                }}
                style={{ cursor: 'pointer' }}
              >
                <path
                  d={organicWavySquarePath(152, 62, seed, 16, 2.8)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.8 : 2}
                />
                <rect x="-64" y="-20" width="24" height="24" rx="7" fill={isGraft ? '#B85D3B' : accent} />
                <AxisSvgGlyph axis={n.r.category} x={-52} y={-8} size={14} color="#FFFFFF" />
                <text x="-34" y="-10" textAnchor="start" fill="#111827" fontSize="11.5" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {getAxisLabel(n.r.category)}
                </text>
                <text x="-34" y="2" textAnchor="start" fill="#6B7280" fontSize="8.5" fontFamily="ui-monospace, monospace">
                  {trunc(getSubdomainLabel(n.r), 17)}
                </text>
                <text x="0" y="19" textAnchor="middle" fill="#374151" fontSize="9.2" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {trunc(getChoiceText(n.r), 21)}
                </text>
              </g>
            );
          })}

          {/* Tier 2 Nodes: Smaller organic wavy rounded squares with sub-domain titles */}
          {laidOut.t2Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const accent = isGraft ? '#B85D3B' : AXIS_COLORS[n.r.category] ?? '#1D4B3B';
            const fill = isGraft ? '#FCEAE3' : '#FFFFFF';
            const stroke = active ? '#111827' : accent;
            const seed = hashSeed(n.r.node_id);
            const tilt = n.x < rootX ? -1.8 : n.x > rootX ? 1.8 : 0;

            return (
              <g
                key={n.r.node_id}
                transform={`translate(${n.x}, ${n.y}) rotate(${tilt})`}
                onClick={() => setSelectedId(active ? null : n.r.node_id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedId(active ? null : n.r.node_id);
                }}
                style={{ cursor: 'pointer' }}
              >
                <path
                  d={organicWavySquarePath(136, 54, seed, 14, 2.5)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.6 : 1.9}
                />
                <rect x="-57" y="-17" width="20" height="20" rx="6" fill={accent} />
                <AxisSvgGlyph axis={n.r.category} x={-47} y={-7} size={12} color="#FFFFFF" />
                <text x="-31" y="-8" textAnchor="start" fill={isGraft ? '#9A3412' : '#111827'} fontSize="9.4" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {trunc(getSubdomainLabel(n.r), 15)}
                </text>
                <text x="-31" y="3" textAnchor="start" fill="#6B7280" fontSize="7.8" fontFamily="ui-monospace, monospace">
                  {getAxisLabel(n.r.category)} · T2
                </text>
                <text x="0" y="17" textAnchor="middle" fill="#4B5563" fontSize="8.4" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {trunc(getChoiceText(n.r), 19)}
                </text>
              </g>
            );
          })}

          {/* Tier 3 Nodes: Compact wavy square icon tiles */}
          {laidOut.t3Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const accent = isGraft ? '#B85D3B' : AXIS_COLORS[n.r.category] ?? '#16A34A';
            const fill = isGraft ? '#FCEAE3' : '#FFFFFF';
            const stroke = active ? '#111827' : accent;
            const seed = hashSeed(n.r.node_id);

            return (
              <g
                key={n.r.node_id}
                transform={`translate(${n.x}, ${n.y})`}
                onClick={() => setSelectedId(active ? null : n.r.node_id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedId(active ? null : n.r.node_id);
                }}
                style={{ cursor: 'pointer' }}
              >
                <path
                  d={organicWavySquarePath(96, 48, seed, 13, 2.2)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.5 : 1.9}
                />
                <AxisSvgGlyph axis={n.r.category} x={0} y={-8} size={14} color={accent} />
                <text y="12" textAnchor="middle" fill="#111827" fontSize="8" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {trunc(getSubdomainLabel(n.r), 14)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Clickable node chips with crisp Lucide axis SVG icons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {allDisplayNodes.map((r) => {
          const isGraft = graftByNode.has(r.node_id);
          const isSelected = selectedId === r.node_id;
          return (
            <button
              key={r.node_id}
              type="button"
              onClick={() => setSelectedId(isSelected ? null : r.node_id)}
              className="oa-pill"
              style={{
                cursor: 'pointer',
                background: isSelected
                  ? '#1D4B3B'
                  : isGraft
                  ? '#FCEAE3'
                  : '#FFFFFF',
                color: isSelected ? '#FFFFFF' : isGraft ? '#9A3412' : '#1F2937',
                borderColor: isSelected ? '#1D4B3B' : isGraft ? '#B85D3B' : '#CFD5CC',
                fontWeight: isSelected || isGraft ? 700 : 500,
              }}
            >
              <AxisIcon
                axis={r.category}
                size={13}
                color={isSelected ? '#FFFFFF' : isGraft ? '#B85D3B' : AXIS_COLORS[r.category]}
              />
              {getSubdomainLabel(r)} · T{r.tier}
            </button>
          );
        })}
      </div>

      {/* Inspector card */}
      {selectedRecord ? (
        <div
          style={{
            padding: '1rem 1.15rem',
            borderRadius: '14px',
            background: '#FFFFFF',
            border: selectedGraft ? '1.5px solid #B85D3B' : '1px solid #CFD5CC',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem', color: '#111827' }}>
              <AxisIcon axis={selectedRecord.category} size={16} />
              {getAxisLabel(selectedRecord.category)} · {getSubdomainLabel(selectedRecord)} (T{selectedRecord.tier})
              {selectedGraft ? ` · ${t.revisedGraft}` : ''}
            </strong>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="oa-mono"
              style={{ border: 'none', background: 'transparent', color: '#6B7280', fontSize: '0.74rem' }}
            >
              {t.clear} ×
            </button>
          </div>
          <div style={{ fontSize: '0.9rem', color: '#374151' }}>
            <strong>{t.chosenPremise}</strong> {getChoiceText(selectedRecord)}
          </div>
          {selectedGraft && (
            <div style={{ fontSize: '0.86rem', color: '#9A3412', marginTop: '2px' }}>
              <strong>{t.retroactive}</strong>{' '}
              {isIt ? RECAL_IT[selectedGraft.rule_id] ?? selectedGraft.description : selectedGraft.description}
            </div>
          )}
        </div>
      ) : (
        <p className="oa-muted" style={{ margin: 0, fontSize: '0.84rem', textAlign: 'center' }}>
          {t.selectBadge}
        </p>
      )}
    </div>
  );
}
