import { useMemo, useState } from 'react';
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

const AXIS_ACCENT: Record<string, string> = {
  Sovereignty: '#2563EB',
  Economy: '#DC2626',
  Culture: '#059669',
  Progress: '#7C3AED',
  Ecology: '#16A34A',
  Justice: '#D97706',
};

const PREVIEW_RESPONSES: ResponseRecord[] = [
  { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 0 },
  { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker & community cooperatives', timestamp: 0 },
  { node_id: 'CUL_ROOT_003', tier: 1, category: 'Culture', choice_id: 'C', choice_label: 'Active structural pluralism', timestamp: 0 },
  { node_id: 'PRG_ROOT_004', tier: 1, category: 'Progress', choice_id: 'B', choice_label: 'Open public-interest oversight', timestamp: 0 },
  { node_id: 'ECL_ROOT_005', tier: 1, category: 'Ecology', choice_id: 'D', choice_label: 'Bioregional commons', timestamp: 0 },
  { node_id: 'JUS_ROOT_006', tier: 1, category: 'Justice', choice_id: 'D', choice_label: 'Restorative community repair', timestamp: 0 },
  { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Enforce binding state quotas', timestamp: 0 },
  { node_id: 'PRG_SYN_017', tier: 2, category: 'Progress', choice_id: 'B', choice_label: 'Open weights & peer review', timestamp: 0 },
  { node_id: 'JUS_SYN_018', tier: 2, category: 'Justice', choice_id: 'B', choice_label: 'Restitution + social support', timestamp: 0 },
  { node_id: 'SOV_CONF_032', tier: 3, category: 'Sovereignty', choice_id: 'B', choice_label: 'Federated mutual-aid compacts', timestamp: 0 },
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

function trunc(text: string, maxLen = 20): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

/** Organic botanical leaf path centered at (0,0), pointed right-down or left-down. */
function leafPath(rx: number, ry: number): string {
  return `M ${-rx} 0 C ${-rx * 0.55} ${-ry * 1.15}, ${rx * 0.65} ${-ry * 1.1}, ${rx} 0 C ${rx * 0.65} ${ry * 1.1}, ${-rx * 0.55} ${ry * 1.15}, ${-rx} 0 Z`;
}

/** Soft organic seed-pod path for Tier 1 axioms. */
function podPath(w: number, h: number): string {
  const hw = w / 2;
  const hh = h / 2;
  return `M ${-hw + 14} ${-hh} Q 0 ${-hh - 8}, ${hw - 14} ${-hh} C ${hw + 10} ${-hh + 4}, ${hw + 10} ${hh - 4}, ${hw - 14} ${hh} Q 0 ${hh + 8}, ${-hw + 14} ${hh} C ${-hw - 10} ${hh - 4}, ${-hw - 10} ${-hh + 4}, ${-hw + 14} ${-hh} Z`;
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

  const W = 1040;
  const rootX = W / 2;
  const rootY = 66;

  // Dynamic viewBox height so sparse trees remain balanced and compact
  const hasT2 = tier2.length > 0;
  const hasT3 = tier3.length > 0;
  const H = hasT3 ? 520 : hasT2 ? 390 : 280;

  // Compute coordinates cleanly across the 6 axes (zero duplicates!)
  const laidOut = useMemo(() => {
    const minX = 108;
    const maxX = W - 108;
    const t1Nodes = tier1.map((r, i) => {
      const ratio = tier1.length > 1 ? i / (tier1.length - 1) : 0.5;
      const x = minX + ratio * (maxX - minX);
      const arch = Math.sin(ratio * Math.PI) * 24;
      return { r, x, y: 196 - arch, tier: 1 as const };
    });

    const t1ByAxis = new Map(t1Nodes.map((n) => [n.r.category, n]));

    // Spread Tier 2 nodes organically below their parent axes
    const t2Grouped = new Map<string, ResponseRecord[]>();
    for (const r of tier2) {
      const arr = t2Grouped.get(r.category) ?? [];
      arr.push(r);
      t2Grouped.set(r.category, arr);
    }

    const t2Nodes: { r: ResponseRecord; x: number; y: number; px: number; py: number; tier: 2 }[] = [];
    t2Grouped.forEach((arr, axis) => {
      const parent = t1ByAxis.get(axis as ResponseRecord['category']);
      const px = parent?.x ?? rootX;
      const py = parent?.y ?? rootY;
      arr.slice(0, 3).forEach((r, idx) => {
        const offset = (idx - (Math.min(arr.length, 3) - 1) / 2) * 58;
        const x = Math.max(82, Math.min(W - 82, px + offset));
        const y = 320 + (idx % 2) * 24;
        t2Nodes.push({ r, x, y, px, py, tier: 2 });
      });
    });

    // Spread Tier 3 canopy blossoms evenly across bottom arch
    const t2ByAxis = new Map<string, { x: number; y: number }>();
    for (const n of t2Nodes) {
      if (!t2ByAxis.has(n.r.category)) t2ByAxis.set(n.r.category, { x: n.x, y: n.y });
    }

    const t3Slice = tier3.slice(0, 12);
    const t3Nodes = t3Slice.map((r, i) => {
      const parent =
        t2ByAxis.get(r.category) ??
        t1ByAxis.get(r.category) ?? { x: rootX, y: 200 };
      const ratio = t3Slice.length > 1 ? i / (t3Slice.length - 1) : 0.5;
      const x = 92 + ratio * (W - 184);
      const y = 446 - Math.sin(ratio * Math.PI) * 22 + (i % 2) * 16;
      return { r, x, y, px: parent.x, py: parent.y, tier: 3 as const };
    });

    return { t1Nodes, t2Nodes, t3Nodes };
  }, [tier1, tier2, tier3, rootX, rootY]);

  const selectedRecord = allDisplayNodes.find((r) => r.node_id === selectedId);
  const selectedGraft = selectedRecord ? graftByNode.get(selectedRecord.node_id) : undefined;

  const getAxisLabel = (cat: ResponseRecord['category']) =>
    isIt ? AXIS_IT[cat].name : cat;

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
            color: '#6B7280',
            textAlign: 'center',
            padding: '0.45rem 0.75rem',
            borderRadius: '999px',
            background: '#F3F4F6',
            alignSelf: 'center',
          }}
        >
          {t.sampleNotice}
        </div>
      )}

      {/* Organic Botanical Tree Canvas */}
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          borderRadius: '18px',
          background: 'linear-gradient(180deg, #F7F9F6 0%, #EEF2EC 100%)',
          border: '1px solid #D8DFD5',
          padding: '10px 6px',
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: '100%', minWidth: '580px', height: 'auto', display: 'block' }}
          role="img"
          aria-label={isIt ? 'Albero organico del ragionamento' : 'Organic reasoning tree'}
        >
          <defs>
            <radialGradient id="oa-seed-grad" cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#2F6B54" />
              <stop offset="100%" stopColor="#1A3B2E" />
            </radialGradient>
            <filter id="oa-leaf-shadow" x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#1D2B24" floodOpacity="0.1" />
            </filter>
          </defs>

          {/* Faint tier guide arcs */}
          <path d={`M 55 196 Q ${W / 2} 148, ${W - 55} 196`} fill="none" stroke="rgba(29,75,59,0.08)" strokeDasharray="4 6" />
          {hasT2 && <path d={`M 55 332 Q ${W / 2} 298, ${W - 55} 332`} fill="none" stroke="rgba(29,75,59,0.08)" strokeDasharray="4 6" />}
          {hasT3 && <path d={`M 55 454 Q ${W / 2} 418, ${W - 55} 454`} fill="none" stroke="rgba(29,75,59,0.08)" strokeDasharray="4 6" />}

          {/* Tier labels along left edge */}
          <text x="20" y="180" fill="#849087" fontSize="9.5" fontFamily="ui-monospace, monospace" fontWeight="700">
            {isIt ? 'RADICI · T1' : 'ROOTS · T1'}
          </text>
          {hasT2 && (
            <text x="20" y="316" fill="#849087" fontSize="9.5" fontFamily="ui-monospace, monospace" fontWeight="700">
              {isIt ? 'RAMI · T2' : 'BRANCHES · T2'}
            </text>
          )}
          {hasT3 && (
            <text x="20" y="438" fill="#849087" fontSize="9.5" fontFamily="ui-monospace, monospace" fontWeight="700">
              {isIt ? 'CHIOMA · T3' : 'CANOPY · T3'}
            </text>
          )}

          {/* Tapered organic stems: Root -> Tier 1 */}
          {laidOut.t1Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b1-${n.r.node_id}`}
                d={branchCurve(rootX, rootY + 26, n.x, n.y - 26)}
                fill="none"
                stroke={isGraft ? '#B85D3B' : '#4C6B5C'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={isGraft ? '6 4' : undefined}
                opacity="0.72"
              />
            );
          })}

          {/* Organic stems: Tier 1 -> Tier 2 */}
          {laidOut.t2Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b2-${n.r.node_id}`}
                d={branchCurve(n.px, n.py + 26, n.x, n.y - 20)}
                fill="none"
                stroke={isGraft ? '#B85D3B' : '#6A8B7A'}
                strokeWidth={isGraft ? 3.2 : 2.6}
                strokeLinecap="round"
                strokeDasharray={isGraft ? '5 4' : undefined}
                opacity="0.82"
              />
            );
          })}

          {/* Organic stems: Tier 2 -> Tier 3 */}
          {laidOut.t3Nodes.map((n) => {
            const isGraft = graftByNode.has(n.r.node_id);
            return (
              <path
                key={`b3-${n.r.node_id}`}
                d={branchCurve(n.px, n.py + 18, n.x, n.y - 16)}
                fill="none"
                stroke={isGraft ? '#B85D3B' : '#8BA796'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={isGraft ? '4 4' : undefined}
                opacity="0.75"
              />
            );
          })}

          {/* Root Seed Medallion */}
          <g transform={`translate(${rootX}, ${rootY})`} filter="url(#oa-leaf-shadow)">
            <ellipse cx="0" cy="0" rx="134" ry="30" fill="url(#oa-seed-grad)" />
            <ellipse cx="0" cy="0" rx="128" ry="25" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <circle cx="-102" cy="0" r="5" fill="#86EFAC" />
            <circle cx="102" cy="0" r="5" fill="#86EFAC" />
            <text y="-3" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
              {isIt ? 'Radice Epistemica' : 'Epistemic Root'}
            </text>
            <text y="13" textAnchor="middle" fill="#D1FAE5" fontSize="10.5" fontFamily="ui-monospace, monospace">
              {Math.round(coherence)}% {isIt ? 'Coerenza' : 'Coherence'}
            </text>
          </g>

          {/* Tier 1 Nodes: Organic Seed Pods */}
          {laidOut.t1Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const idxAxis = AXIS_INDEX_MAP[n.r.category];
            const axisDoubt = isPreview ? 20 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
            const fill = isGraft ? '#FCEAE3' : axisDoubt > 45 ? '#FEF3C7' : '#FFFFFF';
            const stroke = isGraft ? '#B85D3B' : active ? '#111827' : AXIS_ACCENT[n.r.category] ?? '#2F5243';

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
                filter="url(#oa-leaf-shadow)"
              >
                <path
                  d={podPath(132, 50)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active ? 2.8 : 2}
                />
                <circle cx="-50" cy="-9" r="4" fill={AXIS_ACCENT[n.r.category] ?? '#1D4B3B'} />
                <text x="2" y="-5" textAnchor="middle" fill="#111827" fontSize="11.5" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {getAxisLabel(n.r.category)}
                </text>
                <text x="0" y="12" textAnchor="middle" fill="#4B5563" fontSize="9.5" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {trunc(getChoiceText(n.r), 18)}
                </text>
              </g>
            );
          })}

          {/* Tier 2 Nodes: Pointed Botanical Leaves */}
          {laidOut.t2Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const tilt = n.x < rootX ? -7 : n.x > rootX ? 7 : 0;
            const fill = isGraft ? '#FDE4DC' : '#FFFFFF';
            const stroke = isGraft ? '#B85D3B' : active ? '#111827' : '#2F6B54';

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
                filter="url(#oa-leaf-shadow)"
              >
                <path d={leafPath(72, 24)} fill={fill} stroke={stroke} strokeWidth={active ? 2.6 : 1.75} />
                <line x1="-60" y1="0" x2="60" y2="0" stroke={isGraft ? 'rgba(184,93,59,0.22)' : 'rgba(29,75,59,0.12)'} strokeWidth="1" />
                <text y="-3" textAnchor="middle" fill={isGraft ? '#9A3412' : '#1D4B3B'} fontSize="9.5" fontWeight="700" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {getAxisLabel(n.r.category)} · T2
                </text>
                <text y="10" textAnchor="middle" fill="#4B5563" fontSize="8.5" fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'>
                  {trunc(getChoiceText(n.r), 16)}
                </text>
              </g>
            );
          })}

          {/* Tier 3 Nodes: Canopy Blossoms */}
          {laidOut.t3Nodes.map((n) => {
            const active = selectedId === n.r.node_id;
            const isGraft = graftByNode.has(n.r.node_id);
            const accent = isGraft ? '#B85D3B' : AXIS_ACCENT[n.r.category] ?? '#16A34A';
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
                filter="url(#oa-leaf-shadow)"
              >
                <circle r="20" fill={isGraft ? '#FDE4DC' : '#FFFFFF'} stroke={active ? '#111827' : accent} strokeWidth={active ? 2.5 : 1.8} />
                <circle r="6" fill={accent} cy="-6" />
                <text y="8" textAnchor="middle" fill="#111827" fontSize="7.5" fontWeight="700" fontFamily="ui-monospace, monospace">
                  {getAxisLabel(n.r.category).slice(0, 3).toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Clickable node chips for quick mobile inspection */}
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
                borderColor: isSelected ? '#1D4B3B' : isGraft ? '#B85D3B' : '#D8DFD5',
                fontWeight: isSelected || isGraft ? 700 : 500,
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: isSelected ? '#86EFAC' : isGraft ? '#B85D3B' : AXIS_ACCENT[r.category] ?? '#1D4B3B',
                }}
              />
              {getAxisLabel(r.category)} · T{r.tier}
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
            border: selectedGraft ? '1.5px solid #B85D3B' : '1px solid #DCDFD9',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <strong style={{ fontSize: '0.95rem', color: '#111827' }}>
              {getAxisLabel(selectedRecord.category)} · Tier {selectedRecord.tier}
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
