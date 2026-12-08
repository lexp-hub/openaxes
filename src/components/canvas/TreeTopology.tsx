import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AXIS_INDEX_MAP } from '@/engine/math/vector';
import { CORE_AXES_ORDER, RecalibrationEvent, ResponseRecord } from '@/engine/dag/types';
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

const PREVIEW_RESPONSES: ResponseRecord[] = [
  { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 0 },
  { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker & community cooperatives', timestamp: 0 },
  { node_id: 'CUL_ROOT_003', tier: 1, category: 'Culture', choice_id: 'C', choice_label: 'Active structural pluralism', timestamp: 0 },
  { node_id: 'PRG_ROOT_004', tier: 1, category: 'Progress', choice_id: 'B', choice_label: 'Open public-interest oversight', timestamp: 0 },
  { node_id: 'ECL_ROOT_005', tier: 1, category: 'Ecology', choice_id: 'D', choice_label: 'Bioregional commons', timestamp: 0 },
  { node_id: 'JUS_ROOT_006', tier: 1, category: 'Justice', choice_id: 'D', choice_label: 'Restorative community repair', timestamp: 0 },
  { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Enforce binding state quotas', timestamp: 0 },
  { node_id: 'PRG_SYN_017', tier: 2, category: 'Progress', choice_id: 'B', choice_label: 'Default to open weights & peer review', timestamp: 0 },
  { node_id: 'JUS_SYN_018', tier: 2, category: 'Justice', choice_id: 'B', choice_label: 'Restitution + social support', timestamp: 0 },
  { node_id: 'SOV_CONF_032', tier: 3, category: 'Sovereignty', choice_id: 'B', choice_label: 'Federated mutual-aid compacts', timestamp: 0 },
  { node_id: 'ECL_SEA_036', tier: 3, category: 'Ecology', choice_id: 'B', choice_label: 'Moratorium on deep-sea extraction', timestamp: 0 },
];

const PREVIEW_GRAFTS: RecalibrationEvent[] = [
  {
    rule_id: 'GRAFT_PLAN_SOV_02',
    description: 'Grafts Sovereignty toward Centralized Authority when egalitarian distribution relies on binding national quotas.',
    triggered_by_node: 'ECO_PLAN_015',
    triggered_by_choice: 'Enforce binding state quotas',
    applied_updates: [{ axis: 'Sovereignty', recalibration_factor: -0.25, uncertainty_penalty: 12 }],
  },
];

function sanitizeLabel(text: string, maxLen = 28): string {
  const clean = text.replace(/["`<>[\](){}|;]/g, '').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

function safeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_]/g, '_');
}

export function TreeTopology({
  responses,
  recalibrationEvents,
  doubt,
}: TreeTopologyProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawUid = useId();
  const chartId = `oa_tree_${rawUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const locale = useLocaleStore((s) => s.locale);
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

  // Deduplicate Tier 1 to the 6 core axes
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

  const mermaidDefinition = useMemo(() => {
    const getAxisLabel = (cat: ResponseRecord['category']) =>
      locale === 'it' ? AXIS_IT[cat].name : cat;
    const getChoiceText = (r: ResponseRecord) =>
      locale === 'it'
        ? NODES_IT[r.node_id]?.choices?.[r.choice_id]?.label ?? r.choice_label
        : r.choice_label;

    const rootText =
      locale === 'it'
        ? `Radice Epistemica · ${Math.round(coherence)}% Coerenza`
        : `Epistemic Root · ${Math.round(coherence)}% Coherence`;

    const lines: string[] = [
      'flowchart TD',
      `  ROOT(["${rootText}"])`,
      '  classDef rootNode fill:#26342e,stroke:#26342e,color:#eef1ec,stroke-width:2px;',
      '  classDef confirmed fill:#e8ece6,stroke:#26342e,color:#2f322f,stroke-width:1.5px;',
      '  classDef revised fill:#f5e4dc,stroke:#b85d3b,color:#2f322f,stroke-width:2px;',
      '  classDef doubtNode fill:#f5edd6,stroke:#b8860b,color:#2f322f,stroke-width:1.5px;',
      '  class ROOT rootNode;',
    ];

    const t1IdByAxis = new Map<string, string>();
    for (const r of tier1) {
      const nid = safeId(r.node_id);
      t1IdByAxis.set(r.category, nid);
      const label = `${getAxisLabel(r.category)}\\n${sanitizeLabel(getChoiceText(r), 24)}`;
      lines.push(`  ${nid}["${label}"]`);
      lines.push(`  ROOT --> ${nid}`);

      const isGraft = graftByNode.has(r.node_id);
      const idxAxis = AXIS_INDEX_MAP[r.category];
      const axisDoubt = isPreview ? 22 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
      const cls = isGraft ? 'revised' : axisDoubt > 45 ? 'doubtNode' : 'confirmed';
      lines.push(`  class ${nid} ${cls};`);
    }

    const graftEdgeLabel = locale === 'it' ? 'Innesto' : 'Revised Graft';
    const t2IdByAxis = new Map<string, string>();
    for (const r of tier2) {
      const nid = safeId(r.node_id);
      if (!t2IdByAxis.has(r.category)) {
        t2IdByAxis.set(r.category, nid);
      }
      const parentId = t1IdByAxis.get(r.category) ?? 'ROOT';
      const isGraft = graftByNode.has(r.node_id);
      const label = `${getAxisLabel(r.category)} · T2\\n${sanitizeLabel(getChoiceText(r), 24)}`;
      lines.push(`  ${nid}["${label}"]`);
      if (isGraft) {
        lines.push(`  ${parentId} -.->|${graftEdgeLabel}| ${nid}`);
      } else {
        lines.push(`  ${parentId} --> ${nid}`);
      }

      const idxAxis = AXIS_INDEX_MAP[r.category];
      const axisDoubt = isPreview ? 24 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
      const cls = isGraft ? 'revised' : axisDoubt > 45 ? 'doubtNode' : 'confirmed';
      lines.push(`  class ${nid} ${cls};`);
    }

    for (const r of tier3) {
      const nid = safeId(r.node_id);
      const parentId =
        t2IdByAxis.get(r.category) ?? t1IdByAxis.get(r.category) ?? 'ROOT';
      const isGraft = graftByNode.has(r.node_id);
      const label = `${getAxisLabel(r.category)} · T3\\n${sanitizeLabel(getChoiceText(r), 24)}`;
      lines.push(`  ${nid}["${label}"]`);
      if (isGraft) {
        lines.push(`  ${parentId} -.->|${graftEdgeLabel}| ${nid}`);
      } else {
        lines.push(`  ${parentId} --> ${nid}`);
      }

      const idxAxis = AXIS_INDEX_MAP[r.category];
      const axisDoubt = isPreview ? 24 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
      const cls = isGraft ? 'revised' : axisDoubt > 45 ? 'doubtNode' : 'confirmed';
      lines.push(`  class ${nid} ${cls};`);
    }

    return lines.join('\n');
  }, [coherence, tier1, tier2, tier3, graftByNode, isPreview, doubt, locale]);

  useEffect(() => {
    let cancelled = false;

    const renderMermaid = async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'base',
          flowchart: {
            curve: 'basis',
            nodeSpacing: 28,
            rankSpacing: 46,
            htmlLabels: false,
          },
          themeVariables: {
            background: 'transparent',
            primaryColor: '#e8ece6',
            primaryTextColor: '#2f322f',
            primaryBorderColor: '#26342e',
            lineColor: '#495951',
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
            fontSize: '12px',
          },
        });

        const { svg } = await mermaid.render(chartId, mermaidDefinition);
        if (cancelled || !containerRef.current) return;
        containerRef.current.innerHTML = svg;

        const svgEl = containerRef.current.querySelector('svg');
        if (svgEl) {
          svgEl.style.width = allDisplayNodes.length > 20 ? '1100px' : '100%';
          svgEl.style.height = 'auto';
          svgEl.style.display = 'block';
        }
        setRenderError(null);
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Unable to render Mermaid tree');
        }
      }
    };

    void renderMermaid();
    return () => {
      cancelled = true;
    };
  }, [chartId, mermaidDefinition]);

  const selected = allDisplayNodes.find((n) => n.node_id === selectedId) ?? null;
  const selectedGraft = selected ? graftByNode.get(selected.node_id) : undefined;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {isPreview && (
        <div className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
          {t.sampleNotice}
        </div>
      )}

      {renderError ? (
        <div className="oa-mono" style={{ fontSize: '12px', color: '#b85d3b' }}>
          {renderError}
        </div>
      ) : (
        <div
          ref={containerRef}
          style={{
            width: '100%',
            overflowX: 'auto',
            padding: '8px 0',
          }}
        />
      )}

      {/* Quick node selector pills for inspection */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {allDisplayNodes.map((n) => {
          const isGraft = graftByNode.has(n.node_id);
          const active = n.node_id === selectedId;
          return (
            <button
              key={n.node_id}
              type="button"
              onClick={() => setSelectedId(active ? null : n.node_id)}
              className="oa-pill"
              style={{
                cursor: 'pointer',
                borderColor: active
                  ? 'var(--ink)'
                  : isGraft
                  ? '#b85d3b'
                  : 'var(--hair)',
                color: isGraft ? '#b85d3b' : 'var(--ink)',
                background: active ? 'rgba(47, 50, 47, 0.1)' : 'var(--surface)',
              }}
            >
              {locale === 'it' ? AXIS_IT[n.category].name : n.category} (T{n.tier})
            </button>
          );
        })}
      </div>

      {/* Node Inspector Bar */}
      <div
        id="node-inspector-bar"
        style={{
          padding: '0.9rem 1.1rem',
          background: 'rgba(47, 50, 47, 0.05)',
          borderRadius: '12px',
          fontSize: '0.88rem',
          lineHeight: 1.45,
        }}
      >
        {selected ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <strong>
                {locale === 'it' ? AXIS_IT[selected.category].name : selected.category} · Tier{' '}
                {selected.tier} {selectedGraft ? `(${t.revisedGraft})` : ''}
              </strong>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '0.78rem',
                  color: 'var(--quiet)',
                }}
              >
                {t.clear}
              </button>
            </div>
            <div>
              {t.chosenPremise}{' '}
              {locale === 'it'
                ? NODES_IT[selected.node_id]?.choices?.[selected.choice_id]?.label ??
                  selected.choice_label
                : selected.choice_label}
            </div>
            {selectedGraft && (
              <div style={{ marginTop: '4px', color: '#b85d3b' }}>
                {t.retroactive}{' '}
                {locale === 'it'
                  ? RECAL_IT[selectedGraft.rule_id] ?? selectedGraft.description
                  : selectedGraft.description}
              </div>
            )}
          </div>
        ) : (
          <span>{t.selectBadge}</span>
        )}
      </div>
    </div>
  );
}
