import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Expand, Layers, Minimize2, X } from 'lucide-react';
import { AXIS_COLORS, AxisBadge, AxisIcon } from '@/components/icons/AxisIcon';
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
import { AXIS_IT, RECAL_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

type NodeTranslation = {
  prompt: string;
  epistemic_context: string;
  choices: Record<string, { label: string; reasoning: string }>;
};

const NODES_IT = nodesItRaw as Record<string, NodeTranslation>;
const NODES_EN = new Map<string, QuestionNode>(
  (yggdrasilNodesRaw as unknown as QuestionNode[]).map((n) => [n.node_id, n])
);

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
    for (const axis of CORE_AXES_ORDER) {
      map.set(axis, []);
    }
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
      const arr = byAxis.get(ax) ?? [];
      counts.set(
        ax,
        arr.filter((r) => graftByNode.has(r.node_id)).length
      );
    }
    return counts;
  }, [byAxis, graftByNode]);

  const visibleAxes = showAllAxes ? populatedAxes : [focusedAxis].filter((ax) => populatedAxes.includes(ax));

  const selectedRecord = activeResponses.find((r) => r.node_id === selectedId) ?? null;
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

  const getPromptText = (r: ResponseRecord) =>
    isIt
      ? NODES_IT[r.node_id]?.prompt ?? NODES_EN.get(r.node_id)?.prompt ?? ''
      : NODES_EN.get(r.node_id)?.prompt ?? '';

  const nodeFillGraft = isDark ? 'rgba(217, 119, 87, 0.14)' : '#FDF1EC';
  const nodeTextGraft = isDark ? '#FDBA9C' : '#9A3412';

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
    const axisRows = byAxis.get(ax) ?? [];
    const target =
      (onlyRevisions ? axisRows.find((r) => graftByNode.has(r.node_id)) : undefined) ??
      axisRows.find((r) => graftByNode.has(r.node_id)) ??
      axisRows[0];
    if (target) setSelectedId(target.node_id);
  };

  const renderTierGroup = (
    axis: AxisName,
    accent: string,
    tier: 1 | 2 | 3,
    label: string,
    items: ResponseRecord[]
  ) => {
    if (items.length === 0) return null;
    return (
      <div
        key={`${axis}-t${tier}`}
        style={{
          position: 'relative',
          paddingLeft: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {/* Horizontal branch connector tick */}
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-2px',
            top: '11px',
            width: '16px',
            height: '2px',
            borderRadius: '2px',
            background: `${accent}88`,
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.76rem',
            fontWeight: 700,
            color: 'var(--quiet)',
          }}
        >
          <span>{label}</span>
          <span className="oa-mono" style={{ fontSize: '0.72rem', opacity: 0.72 }}>
            {items.length}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
            gap: '8px',
          }}
        >
          {items.map((r) => {
            const active = selectedId === r.node_id;
            const isGraft = graftByNode.has(r.node_id);
            const borderCol = active
              ? 'var(--ink-strong)'
              : isGraft
              ? '#D97757'
              : 'var(--card-border)';

            return (
              <button
                key={r.node_id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(active ? null : r.node_id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: isGraft ? nodeFillGraft : 'var(--card-soft)',
                  border: active ? `1.5px solid ${borderCol}` : `1px solid ${borderCol}`,
                  borderLeft: `3px solid ${isGraft ? '#D97757' : accent}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  cursor: 'pointer',
                  minWidth: 0,
                  transition: 'border-color 0.14s ease, background-color 0.14s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: isGraft ? nodeTextGraft : 'var(--ink-strong)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {getSubdomainLabel(r)}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                    {isGraft && (
                      <span
                        className="oa-mono"
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: nodeTextGraft,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          background: isDark ? 'rgba(217, 119, 87, 0.22)' : 'rgba(217, 119, 87, 0.16)',
                        }}
                      >
                        {isIt ? 'Rev' : 'Rev'}
                      </span>
                    )}
                    <span
                      className="oa-mono"
                      style={{
                        fontSize: '0.68rem',
                        color: 'var(--quiet)',
                        fontWeight: 600,
                      }}
                    >
                      T{r.tier}
                    </span>
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.82rem',
                    color: 'var(--quiet)',
                    lineHeight: 1.35,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {getChoiceText(r)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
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
          gap: '10px',
          padding: '12px 16px',
          borderBottom: '1px solid var(--hair)',
          background: 'var(--card-soft)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 12px',
            borderRadius: '999px',
            background: '#234739',
            color: '#FFFFFF',
            fontSize: '0.82rem',
            fontWeight: 700,
          }}
        >
          <span>{isIt ? 'Inizio' : 'Start'}</span>
          <span className="oa-mono" style={{ fontSize: '0.74rem', fontWeight: 500, color: '#C6D8CE' }}>
            {Math.round(coherence)}% · {activeResponses.length} {isIt ? 'domande' : 'questions'}
          </span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {activeGrafts.length > 0 && (
            <>
              <button
                type="button"
                style={pillBtnStyle(!onlyRevisions)}
                onClick={() => setOnlyRevisions(false)}
              >
                {isIt ? 'Tutte' : 'All'}
              </button>
              <button
                type="button"
                style={pillBtnStyle(onlyRevisions)}
                onClick={() => setOnlyRevisions((prev) => !prev)}
              >
                {isIt ? `Revisioni (${activeGrafts.length})` : `Revisions (${activeGrafts.length})`}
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
                ? isIt ? 'Un asse' : 'Single axis'
                : isIt ? 'Tutti i 6 assi' : 'All 6 axes'}
            </span>
          </button>
          <button
            type="button"
            style={pillBtnStyle(fullscreen)}
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? (isIt ? 'Chiudi schermo intero' : 'Exit fullscreen') : (isIt ? 'Schermo intero' : 'Fullscreen')}
          >
            {fullscreen ? <X size={14} aria-hidden="true" /> : <Expand size={13} aria-hidden="true" />}
            <span>{fullscreen ? (isIt ? 'Chiudi' : 'Close') : (isIt ? 'Espandi' : 'Fullscreen')}</span>
          </button>
        </div>
      </div>

      {/* Scrollable clean vertical body */}
      <div
        style={{
          padding: fullscreen ? '16px' : '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          flex: fullscreen ? 1 : undefined,
          minHeight: 0,
          overflowY: fullscreen ? 'auto' : undefined,
          WebkitOverflowScrolling: 'touch',
          overscrollBehavior: fullscreen ? 'contain' : undefined,
        }}
      >
        {/* 6 Axis Root Cards */}
        <div className="oa-tree-axes-grid">
          {populatedAxes.map((ax) => {
            const arr = byAxis.get(ax) ?? [];
            const grafts = graftCountByAxis.get(ax) ?? 0;
            const accent = AXIS_COLORS[ax] ?? '#234739';
            const isSelected = showAllAxes || focusedAxis === ax;
            const firstT1 = arr.find((r) => r.tier === 1) ?? arr[0];

            return (
              <button
                key={ax}
                type="button"
                onClick={() => handleSelectAxis(ax)}
                style={{
                  textAlign: 'left',
                  padding: '10px 11px',
                  borderRadius: '10px',
                  background: isSelected ? 'var(--brand-soft)' : 'var(--card-soft)',
                  border: isSelected ? `1.5px solid ${accent}` : '1px solid var(--card-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  cursor: 'pointer',
                  minWidth: 0,
                  transition: 'border-color 0.14s ease, background-color 0.14s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                    <AxisBadge axis={ax} size={24} iconSize={12} />
                    <strong style={{ fontSize: '0.84rem', color: 'var(--ink-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {getAxisLabel(ax)}
                    </strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                    {grafts > 0 && (
                      <span
                        className="oa-mono"
                        title={isIt ? `${grafts} revisioni` : `${grafts} revisions`}
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: '#D97757',
                          display: 'inline-block',
                        }}
                      />
                    )}
                    <span className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', fontWeight: 600 }}>
                      {arr.length}
                    </span>
                  </span>
                </div>
                {firstT1 && (
                  <span
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--quiet)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {getChoiceText(firstT1)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Expanded Vertical Axis Branches */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {visibleAxes.map((ax) => {
            const raw = byAxis.get(ax) ?? [];
            const rows = onlyRevisions ? raw.filter((r) => graftByNode.has(r.node_id)) : raw;
            const accent = AXIS_COLORS[ax] ?? '#234739';
            const t1 = rows.filter((r) => r.tier === 1);
            const t2 = rows.filter((r) => r.tier === 2);
            const t3 = rows.filter((r) => r.tier === 3);

            return (
              <div
                key={ax}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  paddingTop: showAllAxes ? '14px' : '4px',
                  borderTop: showAllAxes ? '1px solid var(--hair)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <AxisIcon axis={ax} size={16} color={accent} />
                    <strong style={{ fontSize: '0.96rem', color: 'var(--ink-strong)' }}>
                      {getAxisLabel(ax)}
                    </strong>
                    <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                      {rows.length} {isIt ? (rows.length === 1 ? 'risposta' : 'risposte') : (rows.length === 1 ? 'answer' : 'answers')}
                    </span>
                  </div>
                  {showAllAxes && (
                    <button
                      type="button"
                      className="oa-ghost-btn"
                      style={{ fontSize: '0.76rem', padding: '2px 8px' }}
                      onClick={() => {
                        setFocusedAxis(ax);
                        setShowAllAxes(false);
                      }}
                    >
                      <Minimize2 size={12} aria-hidden="true" />
                      <span>{isIt ? 'Focus' : 'Focus'}</span>
                    </button>
                  )}
                </div>

                {rows.length === 0 ? (
                  <p className="oa-muted" style={{ margin: '0 0 0 4px', fontSize: '0.84rem' }}>
                    {isIt ? 'Nessuna revisione in questo asse.' : 'No revisions on this axis.'}
                  </p>
                ) : (
                  <div
                    style={{
                      marginLeft: '7px',
                      borderLeft: `2px solid ${accent}66`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                      paddingBottom: '4px',
                    }}
                  >
                    {renderTierGroup(ax, accent, 1, isIt ? 'Base' : 'Core', t1)}
                    {renderTierGroup(ax, accent, 2, isIt ? 'Approfondimenti' : 'Follow-ups', t2)}
                    {renderTierGroup(ax, accent, 3, isIt ? 'Casi limite' : 'Deep trade-offs', t3)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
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
                {isIt ? RECAL_IT[selectedGraft.rule_id] ?? selectedGraft.description : selectedGraft.description}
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
          {isIt ? 'Albero aperto a schermo intero.' : 'Reasoning tree open in fullscreen.'}
        </div>
      ) : (
        treeViewport
      )}

      {fullscreenOverlay}
    </div>
  );
}
