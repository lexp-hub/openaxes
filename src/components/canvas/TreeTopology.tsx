import { useEffect, useMemo, useState } from 'react';
import { Expand, Maximize2, Minimize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AXIS_COLORS, AxisIcon, AxisSvgGlyph } from '@/components/icons/AxisIcon';
import { AXIS_INDEX_MAP } from '@/engine/math/vector';
import {
  AxisName,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { useThemeStore } from '@/engine/state/useTheme';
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

function branchCurve(x1: number, y1: number, x2: number, y2: number): string {
  const midY = y1 + (y2 - y1) * 0.5;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}

/**
 * Guarantees zero horizontal overlap between cards on the same tier row while
 * respecting the reserved left gutter for tier labels.
 */
function resolveRowOverlaps<T extends { x: number }>(
  items: T[],
  minCenterGap: number,
  minX: number
): T[] {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  for (let i = 0; i < sorted.length; i += 1) {
    const cur = sorted[i]!;
    if (i === 0) {
      if (cur.x < minX) cur.x = minX;
    } else {
      const prev = sorted[i - 1]!;
      if (cur.x - prev.x < minCenterGap) {
        cur.x = prev.x + minCenterGap;
      }
    }
  }
  return sorted;
}

const LEFT_GUTTER = 122;
const T1_W = 156;
const T1_H = 66;
const T1_GAP = 172;
const T2_W = 148;
const T2_H = 60;
const T2_GAP = 166;
const T3_W = 140;
const T3_H = 54;
const T3_GAP = 158;

export function TreeTopology({
  responses,
  recalibrationEvents,
  doubt,
}: TreeTopologyProps) {
  const isPreview = responses.length === 0;
  const activeResponses = isPreview ? PREVIEW_RESPONSES : responses;
  const activeGrafts = isPreview ? PREVIEW_GRAFTS : recalibrationEvents;

  const graftByNode = useMemo(() => {
    const map = new Map<string, RecalibrationEvent>();
    for (const ev of activeGrafts) {
      map.set(ev.triggered_by_node, ev);
    }
    return map;
  }, [activeGrafts]);

  const { tier1, tier2, tier3, childrenCountByAxis, expandableAxes, allDisplayNodes } = useMemo(() => {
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

    const counts = new Map<AxisName, number>();
    for (const r of [...t2, ...t3]) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    const exp = CORE_AXES_ORDER.filter((ax) => (counts.get(ax) ?? 0) > 0);
    return {
      tier1: t1,
      tier2: t2,
      tier3: t3,
      childrenCountByAxis: counts,
      expandableAxes: exp,
      allDisplayNodes: [...t1, ...t2, ...t3],
    };
  }, [activeResponses]);

  // Initially expand axes that have a revision graft (or first expandable axis) for clarity
  const initialExpanded = useMemo(() => {
    const set = new Set<AxisName>();
    for (const r of [...tier2, ...tier3]) {
      if (graftByNode.has(r.node_id)) set.add(r.category);
    }
    if (set.size === 0 && expandableAxes[0]) set.add(expandableAxes[0]);
    return set;
  }, [tier2, tier3, graftByNode, expandableAxes]);

  const [expandedAxes, setExpandedAxes] = useState<Set<AxisName>>(initialExpanded);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;

  useEffect(() => {
    if (!fullscreen || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreen]);

  // Theme-aware canvas & node palette (zero white-on-white in dark mode)
  const canvasBg = isDark ? '#101915' : '#EEF2EC';
  const gutterBg = isDark ? '#15221C' : '#E3E9DF';
  const gutterStroke = isDark ? 'rgba(205, 224, 212, 0.14)' : '#CBD4C7';
  const nodeFillNormal = isDark ? '#1A2B23' : '#FFFFFF';
  const nodeFillGraft = isDark ? '#3B1E15' : '#FCEAE3';
  const nodeFillDoubt = isDark ? '#382B11' : '#FEF3C7';
  const nodeTextMain = isDark ? '#F1F5F2' : '#111827';
  const nodeTextGraft = isDark ? '#FDBA9C' : '#9A3412';
  const nodeTextSub = isDark ? '#9EB0A4' : '#4B5563';
  const activeStroke = isDark ? '#F1F5F2' : '#111827';
  const branchLine1 = isDark ? '#66947D' : '#4C6B5C';
  const branchLine2 = isDark ? '#5A8570' : '#5F7F6E';
  const branchLine3 = isDark ? '#4E7763' : '#7E9C8B';
  const badgeBgOff = isDark ? '#253A30' : '#E5E7EB';
  const badgeFgOff = isDark ? '#E2EBE5' : '#111827';

  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = isPreview ? 82 : Math.max(0, Math.min(100, 100 - meanDoubt));

  const allExpanded =
    expandableAxes.length > 0 && expandableAxes.every((ax) => expandedAxes.has(ax));

  const toggleAxis = (axis: AxisName) => {
    setExpandedAxes((prev) => {
      const next = new Set(prev);
      if (next.has(axis)) next.delete(axis);
      else next.add(axis);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setExpandedAxes(new Set());
    } else {
      setExpandedAxes(new Set(expandableAxes));
    }
  };

  const laidOut = useMemo(() => {
    const t1StartX = LEFT_GUTTER + 16 + T1_W / 2;
    const t1Nodes = tier1.map((r, i) => ({
      r,
      x: t1StartX + i * T1_GAP,
      y: 190,
      tier: 1 as const,
    }));
    const t1ByAxis = new Map(t1Nodes.map((n) => [n.r.category, n]));

    const visibleT2Raw = tier2.filter((r) => expandedAxes.has(r.category));
    const visibleT2Grouped = new Map<AxisName, ResponseRecord[]>();
    for (const r of visibleT2Raw) {
      const arr = visibleT2Grouped.get(r.category) ?? [];
      arr.push(r);
      visibleT2Grouped.set(r.category, arr);
    }

    const t2Draft: { r: ResponseRecord; x: number; y: number; tier: 2 }[] = [];
    visibleT2Grouped.forEach((arr, axis) => {
      const px = t1ByAxis.get(axis)?.x ?? t1StartX;
      arr.forEach((r, idx) => {
        const offset = (idx - (arr.length - 1) / 2) * T2_GAP;
        t2Draft.push({ r, x: px + offset, y: 314, tier: 2 });
      });
    });

    const t2Nodes = resolveRowOverlaps(t2Draft, T2_GAP, LEFT_GUTTER + 16 + T2_W / 2);
    const t2ByAxis = new Map<AxisName, { x: number; y: number }>();
    for (const n of t2Nodes) {
      if (!t2ByAxis.has(n.r.category)) {
        t2ByAxis.set(n.r.category, { x: n.x, y: n.y });
      }
    }

    const visibleT3Raw = tier3.filter((r) => expandedAxes.has(r.category));
    const t3Draft: { r: ResponseRecord; x: number; y: number; tier: 3 }[] = [];
    visibleT3Raw.forEach((r, idx) => {
      const parent = t2ByAxis.get(r.category) ?? t1ByAxis.get(r.category);
      const px = parent?.x ?? t1StartX + idx * T3_GAP;
      t3Draft.push({ r, x: px, y: t2Nodes.length > 0 ? 430 : 314, tier: 3 });
    });

    const t3Nodes = resolveRowOverlaps(t3Draft, T3_GAP, LEFT_GUTTER + 16 + T3_W / 2);

    const maxT1 = t1Nodes.length > 0 ? t1Nodes[t1Nodes.length - 1]!.x + T1_W / 2 : 900;
    const maxT2 = t2Nodes.length > 0 ? t2Nodes[t2Nodes.length - 1]!.x + T2_W / 2 : 0;
    const maxT3 = t3Nodes.length > 0 ? t3Nodes[t3Nodes.length - 1]!.x + T3_W / 2 : 0;
    const W = Math.max(LEFT_GUTTER + 6 * T1_GAP + 36, Math.max(maxT1, maxT2, maxT3) + 36);

    const t1Mid =
      t1Nodes.length > 0
        ? (t1Nodes[0]!.x + t1Nodes[t1Nodes.length - 1]!.x) / 2
        : W / 2;

    const hasT2 = t2Nodes.length > 0;
    const hasT3 = t3Nodes.length > 0;
    const H = hasT3 ? (hasT2 ? 492 : 378) : hasT2 ? 378 : 264;

    return { t1Nodes, t2Nodes, t3Nodes, t1ByAxis, t2ByAxis, W, H, rootX: t1Mid, hasT2, hasT3 };
  }, [tier1, tier2, tier3, expandedAxes]);

  const selectedRecord = allDisplayNodes.find((r) => r.node_id === selectedId);
  const selectedGraft = selectedRecord ? graftByNode.get(selectedRecord.node_id) : undefined;

  const getAxisLabel = (cat: AxisName) => (isIt ? AXIS_IT[cat].name : cat);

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

  const btnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    height: '32px',
    minWidth: '32px',
    padding: '0 8px',
    borderRadius: '8px',
    border: '1px solid var(--card-border)',
    background: 'var(--card-bg)',
    color: 'var(--ink-strong)',
    fontSize: '0.74rem',
    fontWeight: 600,
    cursor: 'pointer',
  } as const;

  const treeViewport = (
    <div
      className={fullscreen ? 'oa-tree-fullscreen' : undefined}
      style={
        fullscreen
          ? {
              display: 'flex',
              flexDirection: 'column',
              background: canvasBg,
              border: '1px solid var(--card-border)',
              overflow: 'hidden',
            }
          : {
              position: 'relative',
              borderRadius: '14px',
              background: canvasBg,
              border: '1px solid var(--card-border)',
              overflow: 'hidden',
            }
      }
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          borderBottom: `1px solid ${gutterStroke}`,
          background: 'var(--card-soft)',
        }}
      >
        <span className="oa-mono" style={{ fontSize: '0.73rem', color: 'var(--quiet)' }}>
          {isIt
            ? 'Clicca su un nodo radice per espandere o nascondere i suoi rami.'
            : 'Click any root node to expand or hide its branches.'}
        </span>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
          <button
            type="button"
            style={btnStyle}
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label={isIt ? 'Riduci zoom' : 'Zoom out'}
            title={isIt ? 'Riduci zoom' : 'Zoom out'}
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            style={{ ...btnStyle, fontVariantNumeric: 'tabular-nums', minWidth: '50px' }}
            onClick={() => setZoom(1)}
            aria-label={isIt ? 'Ripristina zoom 100%' : 'Reset zoom to 100%'}
            title={isIt ? 'Ripristina 100%' : 'Reset 100%'}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            style={btnStyle}
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
            aria-label={isIt ? 'Aumenta zoom' : 'Zoom in'}
            title={isIt ? 'Aumenta zoom' : 'Zoom in'}
          >
            <ZoomIn size={15} />
          </button>
          {expandableAxes.length > 0 && (
            <button
              type="button"
              style={{
                ...btnStyle,
                background: allExpanded ? '#1D4B3B' : 'var(--card-bg)',
                color: allExpanded ? '#FFFFFF' : 'var(--ink-strong)',
                borderColor: allExpanded ? '#1D4B3B' : 'var(--card-border)',
                padding: '0 10px',
              }}
              onClick={handleToggleExpandAll}
              title={
                allExpanded
                  ? isIt ? 'Comprimi tutti i rami' : 'Collapse all branches'
                  : isIt ? 'Espandi tutti i rami' : 'Expand all branches'
              }
            >
              {allExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>
                {allExpanded
                  ? isIt ? 'Comprimi' : 'Collapse'
                  : isIt ? 'Espandi tutto' : 'Expand all'}
              </span>
            </button>
          )}
          <button
            type="button"
            style={{
              ...btnStyle,
              background: fullscreen ? '#1D4B3B' : 'var(--card-bg)',
              color: fullscreen ? '#FFFFFF' : 'var(--ink-strong)',
              borderColor: fullscreen ? '#1D4B3B' : 'var(--card-border)',
              padding: '0 10px',
            }}
            onClick={() => setFullscreen((f) => !f)}
            aria-label={
              fullscreen
                ? isIt ? 'Esci da schermo intero' : 'Exit fullscreen'
                : isIt ? 'Apri a schermo intero' : 'Open fullscreen'
            }
            title={
              fullscreen
                ? isIt ? 'Chiudi (Esc)' : 'Close (Esc)'
                : isIt ? 'Schermo intero' : 'Fullscreen'
            }
          >
            {fullscreen ? <X size={14} /> : <Expand size={14} />}
            <span>
              {fullscreen
                ? isIt ? 'Chiudi' : 'Close'
                : isIt ? 'Schermo intero' : 'Fullscreen'}
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable zoomed SVG canvas */}
      <div style={{ width: '100%', flex: fullscreen ? 1 : undefined, overflow: 'auto', padding: fullscreen ? '20px' : '16px 14px' }}>
        <svg
          viewBox={`0 0 ${laidOut.W} ${laidOut.H}`}
          style={{
            width: `${Math.round(zoom * 100)}%`,
            minWidth: `${Math.round(Math.max(880, laidOut.W * 0.85) * zoom)}px`,
            height: 'auto',
            display: 'block',
          }}
          role="img"
          aria-label={isIt ? 'Albero del ragionamento' : 'Reasoning tree'}
        >
          {/* Dedicated left label gutter — guaranteed never covered by any card */}
          <rect x="0" y="0" width={LEFT_GUTTER - 6} height={laidOut.H} fill={gutterBg} />
          <line
            x1={LEFT_GUTTER - 6}
            y1="0"
            x2={LEFT_GUTTER - 6}
            y2={laidOut.H}
            stroke={gutterStroke}
            strokeWidth="1.5"
          />
          <text x="16" y="64" fill={nodeTextSub} fontSize="10.5" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif' fontWeight="700">
            {isIt ? 'ORIGINE' : 'ORIGIN'}
          </text>
          <text x="16" y="194" fill={isDark ? '#6EE7B7' : '#1D4B3B'} fontSize="10.5" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif' fontWeight="700">
            {isIt ? 'RADICI · T1' : 'ROOTS · T1'}
          </text>
          {laidOut.hasT2 && (
            <text x="16" y="318" fill={nodeTextSub} fontSize="10.5" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif' fontWeight="700">
              {isIt ? 'RAMI · T2' : 'BRANCHES · T2'}
            </text>
          )}
          {laidOut.hasT3 && (
            <text
              x="16"
              y={laidOut.hasT2 ? 434 : 318}
              fill={nodeTextSub}
              fontSize="10.5"
              fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'
              fontWeight="700"
            >
              {isIt ? 'CHIOMA · T3' : 'CANOPY · T3'}
            </text>
          )}

          {/* Connectors: Root -> Tier 1 */}
          {laidOut.t1Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b1-${n.r.node_id}`}
                d={branchCurve(laidOut.rootX, 88, n.x, n.y - T1_H / 2)}
                fill="none"
                stroke={isGraft ? '#D97757' : branchLine1}
                strokeWidth="2.8"
                strokeDasharray={isGraft ? '6 4' : undefined}
              />
            );
          })}

          {/* Connectors: Tier 1 -> visible Tier 2 */}
          {laidOut.t2Nodes.map((n) => {
            const parent = laidOut.t1ByAxis.get(n.r.category);
            const px = parent?.x ?? laidOut.rootX;
            const py = parent ? parent.y + T1_H / 2 : 88;
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b2-${n.r.node_id}`}
                d={branchCurve(px, py, n.x, n.y - T2_H / 2)}
                fill="none"
                stroke={isGraft ? '#D97757' : branchLine2}
                strokeWidth={isGraft ? 2.6 : 2.2}
                strokeDasharray={isGraft ? '5 4' : undefined}
              />
            );
          })}

          {/* Connectors: Tier 2 (or Tier 1) -> visible Tier 3 */}
          {laidOut.t3Nodes.map((n) => {
            const parentT2 = laidOut.t2ByAxis.get(n.r.category);
            const parentT1 = laidOut.t1ByAxis.get(n.r.category);
            const px = parentT2?.x ?? parentT1?.x ?? laidOut.rootX;
            const py = parentT2
              ? parentT2.y + T2_H / 2
              : parentT1
              ? parentT1.y + T1_H / 2
              : 88;
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b3-${n.r.node_id}`}
                d={branchCurve(px, py, n.x, n.y - T3_H / 2)}
                fill="none"
                stroke={isGraft ? '#D97757' : branchLine3}
                strokeWidth="2"
                strokeDasharray={isGraft ? '4 4' : undefined}
              />
            );
          })}

          {/* Root Rounded Rectangle */}
          <g transform={`translate(${laidOut.rootX}, 60)`}>
            <rect
              x="-142"
              y="-28"
              width="284"
              height="56"
              rx="14"
              fill="#1D4B3B"
              stroke={isDark ? '#34D399' : '#14372B'}
              strokeWidth={isDark ? 1.5 : 2}
            />
            <text y="-4" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
              {isIt ? 'Radice Epistemica' : 'Epistemic Root'}
            </text>
            <text y="14" textAnchor="middle" fill="#A7F3D0" fontSize="10.5" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
              {Math.round(coherence)}% {isIt ? 'Coerenza' : 'Coherence'} · {activeResponses.length} {isIt ? 'nodi' : 'nodes'}
            </text>
          </g>

          {/* Tier 1: Clean Rounded Rectangles with expand/collapse badge */}
          {laidOut.t1Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const idxAxis = AXIS_INDEX_MAP[n.r.category];
            const axisDoubt = isPreview ? 20 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
            const accent = AXIS_COLORS[n.r.category] ?? '#1D4B3B';
            const fill = isGraft ? nodeFillGraft : axisDoubt > 45 ? nodeFillDoubt : nodeFillNormal;
            const stroke = isGraft ? '#D97757' : active ? activeStroke : accent;
            const childCount = childrenCountByAxis.get(n.r.category) ?? 0;
            const isExpanded = expandedAxes.has(n.r.category);

            return (
              <g
                key={n.r.node_id}
                transform={`translate(${n.x}, ${n.y})`}
                onClick={() => {
                  setSelectedId(active ? null : n.r.node_id);
                  if (childCount > 0) toggleAxis(n.r.category);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSelectedId(active ? null : n.r.node_id);
                    if (childCount > 0) toggleAxis(n.r.category);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={-T1_W / 2}
                  y={-T1_H / 2}
                  width={T1_W}
                  height={T1_H}
                  rx="12"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.6 : 1.9}
                />
                <rect x={-T1_W / 2 + 10} y={-22} width="24" height="24" rx="7" fill={isGraft ? '#B85D3B' : accent} />
                <AxisSvgGlyph axis={n.r.category} x={-T1_W / 2 + 22} y={-10} size={14} color="#FFFFFF" />
                <text x={-T1_W / 2 + 40} y={-11} textAnchor="start" fill={isGraft ? nodeTextGraft : nodeTextMain} fontSize="11.5" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {getAxisLabel(n.r.category)}
                </text>
                <text x={-T1_W / 2 + 40} y={1} textAnchor="start" fill={nodeTextSub} fontSize="8.5" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {trunc(getSubdomainLabel(n.r), 16)}
                </text>
                <text x={-T1_W / 2 + 10} y={20} textAnchor="start" fill={nodeTextSub} fontSize="9" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {trunc(getChoiceText(n.r), 19)}
                </text>
                {childCount > 0 && (
                  <g transform={`translate(${T1_W / 2 - 20}, ${T1_H / 2 - 11})`}>
                    <rect
                      x="-14"
                      y="-9"
                      width="28"
                      height="18"
                      rx="9"
                      fill={isExpanded ? '#1D4B3B' : badgeBgOff}
                    />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fill={isExpanded ? '#FFFFFF' : badgeFgOff}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'
                    >
                      {isExpanded ? '−' : `+${childCount}`}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Tier 2: Non-overlapping Rounded Rectangles */}
          {laidOut.t2Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const accent = isGraft ? '#D97757' : AXIS_COLORS[n.r.category] ?? '#1D4B3B';
            const fill = isGraft ? nodeFillGraft : nodeFillNormal;
            const stroke = active ? activeStroke : accent;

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
                <rect
                  x={-T2_W / 2}
                  y={-T2_H / 2}
                  width={T2_W}
                  height={T2_H}
                  rx="11"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.5 : 1.8}
                />
                <rect x={-T2_W / 2 + 10} y={-20} width="20" height="20" rx="6" fill={isGraft ? '#B85D3B' : accent} />
                <AxisSvgGlyph axis={n.r.category} x={-T2_W / 2 + 20} y={-10} size={12} color="#FFFFFF" />
                <text x={-T2_W / 2 + 36} y={-11} textAnchor="start" fill={isGraft ? nodeTextGraft : nodeTextMain} fontSize="9.8" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {trunc(getSubdomainLabel(n.r), 16)}
                </text>
                <text x={-T2_W / 2 + 36} y={0} textAnchor="start" fill={nodeTextSub} fontSize="8" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {getAxisLabel(n.r.category)} · T2
                </text>
                <text x={-T2_W / 2 + 10} y={18} textAnchor="start" fill={nodeTextSub} fontSize="8.8" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {trunc(getChoiceText(n.r), 20)}
                </text>
              </g>
            );
          })}

          {/* Tier 3: Non-overlapping Rounded Rectangles */}
          {laidOut.t3Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const accent = isGraft ? '#D97757' : AXIS_COLORS[n.r.category] ?? '#16A34A';
            const fill = isGraft ? nodeFillGraft : nodeFillNormal;
            const stroke = active ? activeStroke : accent;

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
                <rect
                  x={-T3_W / 2}
                  y={-T3_H / 2}
                  width={T3_W}
                  height={T3_H}
                  rx="10"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.4 : 1.75}
                />
                <AxisSvgGlyph axis={n.r.category} x={-T3_W / 2 + 18} y={-8} size={13} color={accent} />
                <text x={-T3_W / 2 + 30} y={-4} textAnchor="start" fill={isGraft ? nodeTextGraft : nodeTextMain} fontSize="9.2" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {trunc(getSubdomainLabel(n.r), 14)}
                </text>
                <text x={-T3_W / 2 + 10} y={14} textAnchor="start" fill={nodeTextSub} fontSize="8.2" fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'>
                  {trunc(getChoiceText(n.r), 19)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      {isPreview && (
        <div
          className="oa-mono"
          style={{
            fontSize: '0.74rem',
            color: 'var(--quiet)',
            textAlign: 'center',
            padding: '0.4rem 0.9rem',
            borderRadius: '999px',
            background: 'var(--card-soft)',
            border: '1px solid var(--card-border)',
            alignSelf: 'center',
          }}
        >
          {t.sampleNotice}
        </div>
      )}

      {fullscreen ? (
        <div
          className="oa-tree-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFullscreen(false);
          }}
        >
          {treeViewport}
        </div>
      ) : (
        treeViewport
      )}

      {/* Clickable node chips to quickly inspect or expand any axis */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {allDisplayNodes.map((r) => {
          const isGraft = graftByNode.has(r.node_id);
          const isSelected = selectedId === r.node_id;
          return (
            <button
              key={r.node_id}
              type="button"
              onClick={() => {
                setSelectedId(isSelected ? null : r.node_id);
                if (r.tier > 1) {
                  setExpandedAxes((prev) => new Set(prev).add(r.category));
                }
              }}
              className="oa-pill"
              style={{
                cursor: 'pointer',
                background: isSelected
                  ? '#1D4B3B'
                  : isGraft
                  ? nodeFillGraft
                  : 'var(--card-bg)',
                color: isSelected ? '#FFFFFF' : isGraft ? nodeTextGraft : 'var(--ink-strong)',
                borderColor: isSelected ? '#1D4B3B' : isGraft ? '#D97757' : 'var(--card-border)',
                fontWeight: isSelected || isGraft ? 700 : 500,
              }}
            >
              <AxisIcon
                axis={r.category}
                size={13}
                color={isSelected ? '#FFFFFF' : isGraft ? '#D97757' : AXIS_COLORS[r.category]}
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
            borderRadius: '12px',
            background: 'var(--card-bg)',
            border: selectedGraft ? '1.5px solid #D97757' : '1px solid var(--card-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem', color: 'var(--ink-strong)' }}>
              <AxisIcon axis={selectedRecord.category} size={16} />
              {getAxisLabel(selectedRecord.category)} · {getSubdomainLabel(selectedRecord)} (T{selectedRecord.tier})
              {selectedGraft ? ` · ${t.revisedGraft}` : ''}
            </strong>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="oa-mono"
              style={{ border: 'none', background: 'transparent', color: 'var(--quiet)', fontSize: '0.74rem', cursor: 'pointer' }}
            >
              {t.clear} ×
            </button>
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--quiet)' }}>
            <strong>{t.chosenPremise}</strong> {getChoiceText(selectedRecord)}
          </div>
          {selectedGraft && (
            <div style={{ fontSize: '0.86rem', color: nodeTextGraft, marginTop: '2px' }}>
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
