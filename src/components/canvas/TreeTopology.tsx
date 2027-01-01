import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Expand, Layers, X } from 'lucide-react';
import { AXIS_COLORS, AxisIcon, AxisSvgGlyph } from '@/components/icons/AxisIcon';
import yggdrasilNodesRaw from '@/data/nodes/yggdrasil.json';
import {
  AxisName,
  CORE_AXES_ORDER,
  QuestionNode,
  RecalibrationEvent,
  ResponseRecord,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { useThemeStore } from '@/engine/state/useTheme';
import nodesItRaw from '@/i18n/nodes_it.json';
import nodesPlRaw from '@/i18n/nodes_pl.json';
import { AXIS_IT, AXIS_PL, L, RECAL_IT, RECAL_PL, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

type NodeTranslation = {
  prompt: string;
  epistemic_context: string;
  choices: Record<string, { label: string; reasoning: string }>;
};

const NODES_IT = nodesItRaw as Record<string, NodeTranslation>;
const NODES_PL = nodesPlRaw as Record<string, NodeTranslation>;
const NODES_EN = new Map<string, QuestionNode>(
  (yggdrasilNodesRaw as unknown as QuestionNode[]).map((n) => [n.node_id, n])
);

const SANS =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, sans-serif';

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

function trunc(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

function vCurve(x1: number, y1: number, x2: number, y2: number): string {
  const midY = y1 + (y2 - y1) * 0.5;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}

function branchCurveSide(spineX: number, startY: number, edgeX: number, nodeY: number): string {
  const cpY = startY + (nodeY - startY) * 0.65;
  return `M ${spineX} ${startY} C ${spineX} ${cpY}, ${spineX + (edgeX - spineX) * 0.45} ${nodeY}, ${edgeX} ${nodeY}`;
}

// Mind-map SVG geometry constants
const SVG_W = 760;
const SPINE_X = SVG_W / 2; // 380
const ROOT_Y = 38;
const ROOT_H = 48;
const AXIS_Y = 132;
const AXIS_W = 114;
const AXIS_H = 54;
const AXIS_GAP = 8;
const PAIR_W = 324;
const SINGLE_W = 420;
const NODE_H = 66;
const LEFT_CX = 180; // edge right = 342
const RIGHT_CX = 580; // edge left = 418
const ROW_STEP = 82;

interface PlacedNode {
  r: ResponseRecord;
  x: number; // center x
  y: number; // center y
  w: number;
  side: 'left' | 'right' | 'center';
  branchFromY: number;
  accent: string;
}

interface PlacedPill {
  key: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  kind: 'axis' | 'tier';
  axis?: AxisName;
  count?: number;
}

interface SpineSeg {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  opacity?: number;
  width?: number;
}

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

  const byAxis = useMemo(() => {
    const map = new Map<AxisName, ResponseRecord[]>();
    for (const axis of CORE_AXES_ORDER) map.set(axis, []);
    for (const r of activeResponses) {
      const arr = map.get(r.category);
      if (arr) arr.push(r);
    }
    return map;
  }, [activeResponses]);

  const populatedAxes = useMemo(
    () => CORE_AXES_ORDER.filter((ax) => (byAxis.get(ax)?.length ?? 0) > 0),
    [byAxis]
  );

  const defaultAxis = useMemo<AxisName>(() => {
    for (const ax of populatedAxes) {
      const arr = byAxis.get(ax) ?? [];
      if (arr.some((r) => graftByNode.has(r.node_id))) return ax;
    }
    return populatedAxes[0] ?? 'Sovereignty';
  }, [populatedAxes, byAxis, graftByNode]);

  const [focusedAxis, setFocusedAxis] = useState<AxisName>(defaultAxis);
  const [showAllAxes, setShowAllAxes] = useState<boolean>(false);
  const [onlyRevisions, setOnlyRevisions] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const grafted = activeResponses.find((r) => graftByNode.has(r.node_id));
    return grafted?.node_id ?? activeResponses[0]?.node_id ?? null;
  });
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [isCompactMobile, setIsCompactMobile] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 600px)');
    const sync = () => setIsCompactMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;

  useEffect(() => {
    if (!populatedAxes.includes(focusedAxis) && populatedAxes[0]) {
      setFocusedAxis(populatedAxes[0]);
    }
  }, [populatedAxes, focusedAxis]);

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

  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = isPreview ? 82 : Math.max(0, Math.min(100, 100 - meanDoubt));

  const graftCountByAxis = useMemo(() => {
    const counts = new Map<AxisName, number>();
    for (const ax of CORE_AXES_ORDER) {
      counts.set(ax, (byAxis.get(ax) ?? []).filter((r) => graftByNode.has(r.node_id)).length);
    }
    return counts;
  }, [byAxis, graftByNode]);

  const getAxisLabel = (cat: AxisName) => (isIt ? AXIS_IT[cat].name : locale === 'pl' ? AXIS_PL[cat].name : cat);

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
      : locale === 'pl'
      ? NODES_PL[r.node_id]?.choices?.[r.choice_id]?.label ?? r.choice_label
      : r.choice_label;

  const getPromptText = (r: ResponseRecord) =>
    isIt
      ? NODES_IT[r.node_id]?.prompt ?? NODES_EN.get(r.node_id)?.prompt ?? ''
      : locale === 'pl'
      ? NODES_PL[r.node_id]?.prompt ?? NODES_EN.get(r.node_id)?.prompt ?? ''
      : NODES_EN.get(r.node_id)?.prompt ?? '';

  // Compute vertical SVG mind-map layout (desktop 760px symmetric, mobile 360px single-column flowchart)
  const mapLayout = useMemo(() => {
    const W = isCompactMobile ? 360 : SVG_W;
    const rootCx = W / 2;
    const rootW = isCompactMobile ? 236 : 250;
    const rootH = isCompactMobile ? 46 : ROOT_H;
    const axW = isCompactMobile ? 108 : AXIS_W;
    const axH = isCompactMobile ? 48 : AXIS_H;
    const spineX = isCompactMobile ? 20 : SPINE_X;

    const axisBoxes = populatedAxes.map((ax, i) => {
      if (isCompactMobile) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const totalRowW = 3 * axW + 2 * 8;
        const startX = (W - totalRowW) / 2 + axW / 2;
        return {
          axis: ax,
          x: startX + col * (axW + 8),
          y: row === 0 ? 114 : 172,
          w: axW,
          h: axH,
          accent: AXIS_COLORS[ax] ?? '#234739',
          count: byAxis.get(ax)?.length ?? 0,
          grafts: graftCountByAxis.get(ax) ?? 0,
        };
      }
      const count = populatedAxes.length;
      const totalAxesW = count * AXIS_W + Math.max(0, count - 1) * AXIS_GAP;
      const firstAxisCx = SPINE_X - totalAxesW / 2 + AXIS_W / 2;
      return {
        axis: ax,
        x: firstAxisCx + i * (AXIS_W + AXIS_GAP),
        y: AXIS_Y,
        w: AXIS_W,
        h: AXIS_H,
        accent: AXIS_COLORS[ax] ?? '#234739',
        count: byAxis.get(ax)?.length ?? 0,
        grafts: graftCountByAxis.get(ax) ?? 0,
      };
    });

    const visibleAxes = showAllAxes
      ? populatedAxes
      : [focusedAxis].filter((ax) => populatedAxes.includes(ax));

    const nodes: PlacedNode[] = [];
    const pills: PlacedPill[] = [];
    const spines: SpineSeg[] = [];
    const emptyMsgs: { key: string; y: number; text: string }[] = [];

    let curY = isCompactMobile ? 228 : AXIS_Y + AXIS_H / 2 + 44;
    let prevAnchorY = 0;

    // Curve from focused axis down to vertical spine (single-axis view)
    if (!showAllAxes && visibleAxes[0]) {
      const box = axisBoxes.find((b) => b.axis === visibleAxes[0]);
      if (box) {
        spines.push({
          key: `focus-drop-${box.axis}`,
          x1: isCompactMobile ? rootCx : box.x,
          y1: isCompactMobile ? 196 : box.y + box.h / 2,
          x2: spineX,
          y2: curY,
          stroke: box.accent,
          width: 2.2,
          opacity: 0.9,
        });
        prevAnchorY = curY;
      }
    } else if (showAllAxes) {
      spines.push({
        key: 'all-drop',
        x1: rootCx,
        y1: isCompactMobile ? 196 : AXIS_Y + AXIS_H / 2,
        x2: spineX,
        y2: curY,
        stroke: isDark ? '#5E8372' : '#4C6B5C',
        width: 2,
        opacity: 0.65,
      });
      prevAnchorY = curY;
    }

    visibleAxes.forEach((ax, axIdx) => {
      const accent = AXIS_COLORS[ax] ?? '#234739';
      const raw = byAxis.get(ax) ?? [];
      const rows = onlyRevisions ? raw.filter((r) => graftByNode.has(r.node_id)) : raw;

      if (showAllAxes) {
        if (axIdx > 0) {
          const nextY = curY + 24;
          spines.push({
            key: `spine-gap-${ax}`,
            x1: spineX,
            y1: prevAnchorY,
            x2: spineX,
            y2: nextY,
            stroke: isDark ? '#5E8372' : '#7E9C8B',
            width: 1.8,
            opacity: 0.45,
          });
          curY = nextY;
        }
        const headerH = 38;
        const headerCy = curY + headerH / 2;
        const hdrW = isCompactMobile ? 312 : 244;
        pills.push({
          key: `axis-hdr-${ax}`,
          label: getAxisLabel(ax),
          x: isCompactMobile ? 192 : SPINE_X,
          y: headerCy,
          w: hdrW,
          h: headerH,
          accent,
          kind: 'axis',
          axis: ax,
          count: rows.length,
        });
        if (isCompactMobile) {
          spines.push({
            key: `mob-ax-in-${ax}`,
            x1: spineX,
            y1: prevAnchorY,
            x2: spineX,
            y2: headerCy + 10,
            stroke: accent,
            width: 2,
            opacity: 0.72,
          });
        }
        prevAnchorY = headerCy + (isCompactMobile ? 10 : headerH / 2);
        curY = headerCy + headerH / 2 + 18;
      }

      if (rows.length === 0) {
        const msgY = curY + 22;
        spines.push({
          key: `empty-${ax}`,
          x1: spineX,
          y1: prevAnchorY,
          x2: spineX,
          y2: msgY - 12,
          stroke: accent,
          width: 1.8,
          opacity: 0.45,
        });
        emptyMsgs.push({
          key: `empty-msg-${ax}`,
          y: msgY,
          text: L(locale, 'No revisions on this axis.', 'Nessuna revisione in questo asse.', 'Brak rewizji na tej osi.'),
        });
        prevAnchorY = msgY + 10;
        curY = msgY + 26;
        return;
      }

      const tiers: { tier: 1 | 2 | 3; label: string; items: ResponseRecord[] }[] = [
        { tier: 1 as const, label: L(locale, 'Core · T1', 'Base · T1', 'Bazowe · T1'), items: rows.filter((r) => r.tier === 1) },
        { tier: 2 as const, label: L(locale, 'Follow-ups · T2', 'Approfondimenti · T2', 'Uzupełniające · T2'), items: rows.filter((r) => r.tier === 2) },
        { tier: 3 as const, label: L(locale, 'Deep trade-offs · T3', 'Casi limite · T3', 'Kompromisy · T3'), items: rows.filter((r) => r.tier === 3) },
      ].filter((tg) => tg.items.length > 0);

      tiers.forEach((tg) => {
        const pillH = 24;
        const pillCy = curY + pillH / 2;
        const pillW = isCompactMobile ? 160 : 168;
        spines.push({
          key: `to-pill-${ax}-t${tg.tier}`,
          x1: spineX,
          y1: prevAnchorY,
          x2: spineX,
          y2: isCompactMobile ? pillCy : pillCy - pillH / 2,
          stroke: accent,
          width: 2,
          opacity: 0.72,
        });
        pills.push({
          key: `pill-${ax}-t${tg.tier}`,
          label: `${tg.label} (${tg.items.length})`,
          x: isCompactMobile ? 36 + pillW / 2 : SPINE_X,
          y: pillCy,
          w: pillW,
          h: pillH,
          accent,
          kind: 'tier',
        });
        prevAnchorY = isCompactMobile ? pillCy : pillCy + pillH / 2;
        curY = pillCy + pillH / 2 + 14;

        if (isCompactMobile) {
          tg.items.forEach((rec) => {
            const rowCy = curY + NODE_H / 2;
            const branchY = Math.max(prevAnchorY, rowCy - 24);
            spines.push({
              key: `mob-spine-${rec.node_id}`,
              x1: spineX,
              y1: prevAnchorY,
              x2: spineX,
              y2: rowCy + 2,
              stroke: accent,
              width: 2,
              opacity: 0.65,
            });
            nodes.push({
              r: rec,
              x: 192,
              y: rowCy,
              w: 312,
              side: 'right',
              branchFromY: branchY,
              accent,
            });
            prevAnchorY = rowCy + 2;
            curY += ROW_STEP - 4;
          });
        } else {
          // Pair nodes symmetrically left/right around the vertical spine; odd single node centers cleanly on spine
          for (let i = 0; i < tg.items.length; i += 2) {
            const leftRec = tg.items[i]!;
            const rightRec = tg.items[i + 1];
            const rowCy = curY + NODE_H / 2;

            if (!rightRec) {
              spines.push({
                key: `center-in-${leftRec.node_id}`,
                x1: SPINE_X,
                y1: prevAnchorY,
                x2: SPINE_X,
                y2: rowCy - NODE_H / 2,
                stroke: accent,
                width: 2,
                opacity: 0.7,
              });
              nodes.push({
                r: leftRec,
                x: SPINE_X,
                y: rowCy,
                w: SINGLE_W,
                side: 'center',
                branchFromY: prevAnchorY,
                accent,
              });
              prevAnchorY = rowCy + NODE_H / 2;
            } else {
              const branchY = Math.max(prevAnchorY, rowCy - 30);
              spines.push({
                key: `spine-row-${leftRec.node_id}`,
                x1: SPINE_X,
                y1: prevAnchorY,
                x2: SPINE_X,
                y2: rowCy + 6,
                stroke: accent,
                width: 2,
                opacity: 0.65,
              });
              nodes.push({
                r: leftRec,
                x: LEFT_CX,
                y: rowCy,
                w: PAIR_W,
                side: 'left',
                branchFromY: branchY,
                accent,
              });
              nodes.push({
                r: rightRec,
                x: RIGHT_CX,
                y: rowCy,
                w: PAIR_W,
                side: 'right',
                branchFromY: branchY,
                accent,
              });
              prevAnchorY = rowCy + 6;
            }
            curY += ROW_STEP;
          }
        }
        curY += 6;
      });
    });

    const totalH = Math.max(280, Math.max(curY, prevAnchorY) + 22);
    return { W, rootCx, rootW, rootH, spineX, axisBoxes, nodes, pills, spines, emptyMsgs, totalH };
  }, [isCompactMobile, populatedAxes, showAllAxes, focusedAxis, byAxis, graftCountByAxis, onlyRevisions, graftByNode, isDark, isIt]);

  const selectedRecord = activeResponses.find((r) => r.node_id === selectedId) ?? null;
  const selectedGraft = selectedRecord ? graftByNode.get(selectedRecord.node_id) : undefined;

  // Theme-aware SVG palette
  const nodeFillNormal = isDark ? '#1A2B23' : '#FFFFFF';
  const nodeFillGraft = isDark ? '#3B1E15' : '#FCEAE3';
  const nodeTextMain = isDark ? '#F1F5F2' : '#15211C';
  const nodeTextGraft = isDark ? '#FDBA9C' : '#9A3412';
  const nodeTextSub = isDark ? '#A3B5AA' : '#4B5563';
  const activeStroke = isDark ? '#F1F5F2' : '#15211C';
  const pillFill = isDark ? '#1D2923' : '#EEF2ED';
  const pillStroke = isDark ? 'rgba(205, 224, 212, 0.22)' : '#CBD4C7';
  const canvasFill = isDark ? '#141C19' : '#FAFBF9';

  const pillBtnStyle = (active: boolean) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    height: '32px',
    padding: '0 11px',
    borderRadius: '999px',
    border: active ? '1px solid var(--btn-primary-bg)' : '1px solid var(--card-border)',
    background: active ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
    color: active ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
    fontSize: '0.76rem',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  });

  const handleSelectAxis = (ax: AxisName) => {
    setFocusedAxis(ax);
    setShowAllAxes(false);
    const axisRows = byAxis.get(ax) ?? [];
    const target =
      (onlyRevisions ? axisRows.find((r) => graftByNode.has(r.node_id)) : undefined) ??
      axisRows.find((r) => graftByNode.has(r.node_id)) ??
      axisRows[0];
    if (target) setSelectedId(target.node_id);
  };

  const treeViewport = (
    <div
      className={fullscreen ? 'oa-tree-fullscreen' : undefined}
      style={
        fullscreen
          ? {
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              overflow: 'hidden',
            }
          : {
              borderRadius: '16px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }
      }
    >
      {/* Clean top toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '11px 14px',
          borderBottom: '1px solid var(--hair)',
          background: 'var(--card-soft)',
          flexShrink: 0,
        }}
      >
        <span className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--quiet)', fontWeight: 600 }}>
          {Math.round(coherence)}% {L(locale, 'coherence', 'coerenza', 'spójność')} · {activeResponses.length} {L(locale, 'questions', 'domande', 'pytań')}
        </span>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {activeGrafts.length > 0 && (
            <>
              <button
                type="button"
                style={pillBtnStyle(!onlyRevisions)}
                onClick={() => setOnlyRevisions(false)}
              >
                {L(locale, 'All', 'Tutte', 'Wszystkie')}
              </button>
              <button
                type="button"
                style={pillBtnStyle(onlyRevisions)}
                onClick={() => setOnlyRevisions((prev) => !prev)}
              >
                {L(
                  locale,
                  `Revisions (${activeGrafts.length})`,
                  `Revisioni (${activeGrafts.length})`,
                  `Rewizje (${activeGrafts.length})`
                )}
              </button>
            </>
          )}
          <button
            type="button"
            style={pillBtnStyle(showAllAxes)}
            onClick={() => setShowAllAxes((prev) => !prev)}
          >
            <Layers size={13} aria-hidden="true" />
            <span>
              {showAllAxes
                ? L(locale, 'Single axis', 'Un asse', 'Jedna oś')
                : L(locale, 'All 6 axes', 'Tutti i 6 assi', 'Wszystkie 6 osi')}
            </span>
          </button>
          <button
            type="button"
            style={pillBtnStyle(fullscreen)}
            onClick={() => setFullscreen((f) => !f)}
            aria-label={
              fullscreen
                ? L(locale, 'Exit fullscreen', 'Chiudi schermo intero', 'Wyjdź z pełnego ekranu')
                : L(locale, 'Fullscreen', 'Schermo intero', 'Pełny ekran')
            }
          >
            {fullscreen ? <X size={14} aria-hidden="true" /> : <Expand size={13} aria-hidden="true" />}
            <span>{fullscreen ? L(locale, 'Close', 'Chiudi', 'Zamknij') : L(locale, 'Fullscreen', 'Espandi', 'Pełny ekran')}</span>
          </button>
        </div>
      </div>

      {/* Vertical SVG Mind-Map Scrollable Body */}
      <div
        style={{
          flex: fullscreen ? 1 : undefined,
          minHeight: 0,
          overflowX: 'hidden',
          overflowY: fullscreen ? 'auto' : undefined,
          WebkitOverflowScrolling: 'touch',
          overscrollBehavior: fullscreen ? 'contain' : undefined,
          background: canvasFill,
          padding: isCompactMobile ? '10px 6px' : '12px 10px',
        }}
      >
        <svg
          viewBox={`0 0 ${mapLayout.W} ${mapLayout.totalH}`}
          style={{
            width: '100%',
            maxWidth: isCompactMobile ? '100%' : '880px',
            height: 'auto',
            display: 'block',
            margin: '0 auto',
          }}
          role="img"
          aria-label={isIt ? 'Mappa mentale verticale delle risposte' : 'Vertical mind-map reasoning tree'}
        >
          {/* Root -> 6 Axis Bezier Curves */}
          {mapLayout.axisBoxes.map((b) => {
            const active = showAllAxes || focusedAxis === b.axis;
            if (isCompactMobile && b.y > 140) return null;
            return (
              <path
                key={`root-to-${b.axis}`}
                d={vCurve(mapLayout.rootCx, ROOT_Y + mapLayout.rootH / 2, b.x, b.y - b.h / 2)}
                fill="none"
                stroke={b.accent}
                strokeWidth={active ? 2 : 1.3}
                strokeOpacity={active ? 0.9 : 0.34}
              />
            );
          })}

          {/* Central / Left-Edge Vertical Spine Segments */}
          {mapLayout.spines.map((seg) => (
            <path
              key={seg.key}
              d={seg.x1 === seg.x2 ? `M ${seg.x1} ${seg.y1} L ${seg.x2} ${seg.y2}` : vCurve(seg.x1, seg.y1, seg.x2, seg.y2)}
              fill="none"
              stroke={seg.stroke}
              strokeWidth={seg.width ?? 2}
              strokeOpacity={seg.opacity ?? 0.72}
              strokeLinecap="round"
            />
          ))}

          {/* Mind-Map Curved Branches into Nodes */}
          {mapLayout.nodes.map((n) => {
            if (n.side === 'center') return null;
            const isGraft = graftByNode.has(n.r.node_id);
            const edgeX = n.side === 'left' ? n.x + n.w / 2 : n.x - n.w / 2;
            const stroke = isGraft ? '#D97757' : n.accent;
            return (
              <path
                key={`br-${n.r.node_id}`}
                d={branchCurveSide(mapLayout.spineX, n.branchFromY, edgeX, n.y)}
                fill="none"
                stroke={stroke}
                strokeWidth={isGraft ? 2.2 : 1.8}
                strokeOpacity={isGraft ? 0.95 : 0.7}
                strokeDasharray={isGraft ? '4 4' : undefined}
                strokeLinecap="round"
              />
            );
          })}

          {/* Root Node */}
          <g transform={`translate(${mapLayout.rootCx}, ${ROOT_Y})`}>
            <rect
              x={-mapLayout.rootW / 2}
              y={-mapLayout.rootH / 2}
              width={mapLayout.rootW}
              height={mapLayout.rootH}
              rx="14"
              fill="#234739"
              stroke={isDark ? '#5E8372' : '#19352A'}
              strokeWidth={isDark ? 1.4 : 1.8}
            />
            <text y="-3" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily={SANS}>
              {L(locale, 'Start', 'Inizio', 'Start')}
            </text>
            <text y="13" textAnchor="middle" fill="#C6D8CE" fontSize="10.2" fontFamily={SANS}>
              {Math.round(coherence)}% {L(locale, 'Coherence', 'Coerenza', 'Spójność')} · {activeResponses.length} {L(locale, 'questions', 'domande', 'pytań')}
            </text>
          </g>

          {/* 6 Axis Root Selector Nodes */}
          {mapLayout.axisBoxes.map((b) => {
            const active = showAllAxes || focusedAxis === b.axis;
            return (
              <g
                key={`ax-${b.axis}`}
                transform={`translate(${b.x}, ${b.y})`}
                onClick={() => handleSelectAxis(b.axis)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleSelectAxis(b.axis);
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={-b.w / 2}
                  y={-b.h / 2}
                  width={b.w}
                  height={b.h}
                  rx="11"
                  fill={active ? (isDark ? '#1D2E27' : '#EFF4F0') : nodeFillNormal}
                  stroke={active ? b.accent : pillStroke}
                  strokeWidth={active ? 2.2 : 1.2}
                />
                <rect x={-b.w / 2 + 9} y={-14} width={20} height={20} rx="6" fill={b.accent} />
                <AxisSvgGlyph axis={b.axis} x={-b.w / 2 + 19} y={-4} size={12} color="#FFFFFF" />
                <text
                  x={-b.w / 2 + 34}
                  y={-1}
                  textAnchor="start"
                  fill={nodeTextMain}
                  fontSize={isCompactMobile ? '9.6' : '10.2'}
                  fontWeight="700"
                  fontFamily={SANS}
                >
                  {trunc(getAxisLabel(b.axis), isCompactMobile ? 10 : 10)}
                </text>
                <text
                  x={0}
                  y={isCompactMobile ? 16 : 18}
                  textAnchor="middle"
                  fill={nodeTextSub}
                  fontSize="9"
                  fontWeight="600"
                  fontFamily={SANS}
                >
                  {b.count} {isIt ? 'risp.' : 'ans.'}
                </text>
                {b.grafts > 0 && (
                  <circle cx={b.w / 2 - 9} cy={-b.h / 2 + 9} r="4" fill="#D97757" />
                )}
              </g>
            );
          })}

          {/* Axis Headers & Tier Pills on the Vertical Spine */}
          {mapLayout.pills.map((p) => {
            if (p.kind === 'axis' && p.axis) {
              return (
                <g key={p.key} transform={`translate(${p.x}, ${p.y})`}>
                  <rect
                    x={-p.w / 2}
                    y={-p.h / 2}
                    width={p.w}
                    height={p.h}
                    rx="12"
                    fill={nodeFillNormal}
                    stroke={p.accent}
                    strokeWidth="1.8"
                  />
                  <rect x={-p.w / 2 + 10} y={-11} width={22} height={22} rx="6" fill={p.accent} />
                  <AxisSvgGlyph axis={p.axis} x={-p.w / 2 + 21} y={0} size={13} color="#FFFFFF" />
                  <text
                    x={-p.w / 2 + 40}
                    y={4}
                    textAnchor="start"
                    fill={nodeTextMain}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily={SANS}
                  >
                    {p.label}
                  </text>
                  <text
                    x={p.w / 2 - 14}
                    y={4}
                    textAnchor="end"
                    fill={nodeTextSub}
                    fontSize="10"
                    fontWeight="600"
                    fontFamily={SANS}
                  >
                    {p.count}
                  </text>
                </g>
              );
            }
            return (
              <g key={p.key} transform={`translate(${p.x}, ${p.y})`}>
                <rect
                  x={-p.w / 2}
                  y={-p.h / 2}
                  width={p.w}
                  height={p.h}
                  rx="12"
                  fill={pillFill}
                  stroke={pillStroke}
                  strokeWidth="1"
                />
                <text
                  y={4}
                  textAnchor="middle"
                  fill={nodeTextSub}
                  fontSize="9.8"
                  fontWeight="700"
                  fontFamily={SANS}
                >
                  {p.label}
                </text>
              </g>
            );
          })}

          {/* Empty filtered axis hint */}
          {mapLayout.emptyMsgs.map((em) => (
            <text
              key={em.key}
              x={mapLayout.W / 2}
              y={em.y}
              textAnchor="middle"
              fill={nodeTextSub}
              fontSize="11.5"
              fontFamily={SANS}
            >
              {em.text}
            </text>
          ))}

          {/* Mind-Map Flowchart Node Boxes */}
          {mapLayout.nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const stroke = active ? activeStroke : isGraft ? '#D97757' : n.accent;
            const fill = isGraft ? nodeFillGraft : nodeFillNormal;
            const maxTitle = n.side === 'center' ? 38 : 26;
            const maxChoice = n.side === 'center' ? 56 : 42;
            const leftX = -n.w / 2;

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
                  x={leftX}
                  y={-NODE_H / 2}
                  width={n.w}
                  height={NODE_H}
                  rx="12"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.6 : 1.5}
                />
                {/* Accent icon badge */}
                <rect x={leftX + 11} y={-21} width={22} height={22} rx="6" fill={isGraft ? '#B85D3B' : n.accent} />
                <AxisSvgGlyph axis={n.r.category} x={leftX + 22} y={-10} size={13} color="#FFFFFF" />

                {/* Subdomain title */}
                <text
                  x={leftX + 41}
                  y={-7}
                  textAnchor="start"
                  fill={isGraft ? nodeTextGraft : nodeTextMain}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily={SANS}
                >
                  {trunc(getSubdomainLabel(n.r), maxTitle)}
                </text>

                {/* Right-side Tier / Revision badges */}
                {isGraft && (
                  <g transform={`translate(${n.w / 2 - 46}, -10)`}>
                    <rect x={-16} y={-9} width={32} height={17} rx="8.5" fill={isDark ? 'rgba(217,119,87,0.28)' : 'rgba(217,119,87,0.18)'} />
                    <text y={3} textAnchor="middle" fill={nodeTextGraft} fontSize="8.5" fontWeight="700" fontFamily={SANS}>
                      Rev
                    </text>
                  </g>
                )}
                <text
                  x={n.w / 2 - 12}
                  y={-7}
                  textAnchor="end"
                  fill={nodeTextSub}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily={SANS}
                >
                  T{n.r.tier}
                </text>

                {/* Choice label */}
                <text
                  x={leftX + 12}
                  y={16}
                  textAnchor="start"
                  fill={nodeTextSub}
                  fontSize="10.5"
                  fontFamily={SANS}
                >
                  {trunc(getChoiceText(n.r), maxChoice)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Docked Inspector bar (works identically inline and in mobile fullscreen) */}
      <div
        style={{
          flexShrink: 0,
          padding: '12px 16px',
          borderTop: '1px solid var(--hair)',
          background: selectedGraft ? nodeFillGraft : 'var(--card-soft)',
          display: 'flex',
          flexDirection: 'column',
          gap: '5px',
        }}
      >
        {selectedRecord ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: 'var(--ink-strong)', flexWrap: 'wrap' }}>
                <AxisIcon axis={selectedRecord.category} size={15} />
                <span>
                  {getAxisLabel(selectedRecord.category)} · {getSubdomainLabel(selectedRecord)} (T{selectedRecord.tier})
                  {selectedGraft ? ` · ${t.revisedGraft}` : ''}
                </span>
              </strong>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="oa-mono"
                style={{ border: 'none', background: 'transparent', color: 'var(--quiet)', fontSize: '0.74rem', cursor: 'pointer', flexShrink: 0 }}
              >
                {t.clear} ×
              </button>
            </div>
            {getPromptText(selectedRecord) && (
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-strong)', lineHeight: 1.4 }}>
                {getPromptText(selectedRecord)}
              </div>
            )}
            <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
              <strong>{t.chosenPremise}</strong> {getChoiceText(selectedRecord)}
            </div>
            {selectedGraft && (
              <div style={{ fontSize: '0.82rem', color: nodeTextGraft, marginTop: '1px' }}>
                <strong>{t.retroactive}</strong>{' '}
                {isIt
                  ? RECAL_IT[selectedGraft.rule_id] ?? selectedGraft.description
                  : locale === 'pl'
                  ? RECAL_PL[selectedGraft.rule_id] ?? selectedGraft.description
                  : selectedGraft.description}
              </div>
            )}
          </>
        ) : (
          <p className="oa-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
            {t.selectBadge}
          </p>
        )}
      </div>
    </div>
  );

  const fullscreenOverlay =
    fullscreen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="oa-tree-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFullscreen(false);
            }}
          >
            {treeViewport}
          </div>,
          document.body
        )
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', minWidth: 0, maxWidth: '100%' }}>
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
          style={{
            padding: '28px 16px',
            borderRadius: '16px',
            background: 'var(--card-soft)',
            border: '1px dashed var(--card-border)',
            textAlign: 'center',
            fontSize: '0.85rem',
            color: 'var(--quiet)',
          }}
        >
          {L(locale, 'Reasoning tree open in fullscreen.', 'Albero aperto a schermo intero.', 'Drzewo otwarte na pełnym ekranie.')}
        </div>
      ) : (
        treeViewport
      )}

      {fullscreenOverlay}
    </div>
  );
}
