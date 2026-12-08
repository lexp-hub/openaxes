import { useState } from 'react';
import { AXIS_INDEX_MAP } from '@/engine/math/vector';
import type { RecalibrationEvent, ResponseRecord } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';

interface TreeTopologyProps {
  responses: readonly ResponseRecord[];
  recalibrationEvents: readonly RecalibrationEvent[];
  positions: Float64Array;
  doubt: Float64Array;
}

interface PositionedTreeNode {
  id: string;
  tier: 1 | 2 | 3;
  category: string;
  shortLabel: string;
  choiceLabel: string;
  x: number;
  y: number;
  parentX: number;
  parentY: number;
  doubt: number;
  status: 'confirmed' | 'revised' | 'doubt';
  graftNote?: string;
  ghostX?: number;
  ghostFromX?: number;
  ghostFromY?: number;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const COLORS = {
  trunk: '#26342e',
  branchActive: '#26342e',
  branchRevisedGhost: '#8f9691',
  branchGraft: '#b85d3b',
  nodeConfirmed: '#26342e',
  nodeRevised: '#b85d3b',
  nodeDoubt: '#d69e36',
  label: '#2f322f',
};

export function TreeTopology({
  responses,
  recalibrationEvents,
  doubt,
}: TreeTopologyProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, Math.min(100, 100 - meanDoubt));

  const graftByNode = new Map<string, RecalibrationEvent>();
  for (const ev of recalibrationEvents) {
    graftByNode.set(ev.triggered_by_node, ev);
  }

  const trunkBase = { x: 360, y: 342 };
  const crownBase = { x: 360, y: 268 };

  const tier1 = responses.filter((r) => r.tier === 1);
  const tier2 = responses.filter((r) => r.tier === 2);
  const tier3 = responses.filter((r) => r.tier === 3);

  const rootItems = (tier1.length > 0 ? tier1 : responses).slice(0, 6);
  const roots = rootItems.map((r, idx) => {
    const idxAxis = AXIS_INDEX_MAP[r.category];
    const axisDoubt = idxAxis !== undefined ? doubt[idxAxis] ?? 40 : 40;
    const spread = (idx - (rootItems.length - 1) / 2) * 56;
    const endX = trunkBase.x + spread;
    const endY = 422 + (idx % 2) * 12;
    return {
      id: r.node_id,
      category: r.category,
      spread,
      endX,
      endY,
      strokeW: Math.max(1.5, (100 - axisDoubt) / 24),
    };
  });

  const positioned: PositionedTreeNode[] = [];

  const layoutRow = (
    items: readonly ResponseRecord[],
    y: number,
    spreadWidth: number,
    getParent: (idx: number) => { x: number; y: number }
  ): PositionedTreeNode[] => {
    if (items.length === 0) return [];
    const visible = items.slice(0, 12);
    return visible.map((r, i) => {
      const ratio = visible.length === 1 ? 0.5 : i / (visible.length - 1);
      const x = 360 - spreadWidth / 2 + ratio * spreadWidth;
      const parent = getParent(i);
      const graft = graftByNode.get(r.node_id);
      const idxAxis = AXIS_INDEX_MAP[r.category];
      const axisDoubt = idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
      const status: 'confirmed' | 'revised' | 'doubt' = graft
        ? 'revised'
        : axisDoubt > 45
        ? 'doubt'
        : 'confirmed';

      return {
        id: r.node_id,
        tier: r.tier,
        category: r.category,
        shortLabel: r.category,
        choiceLabel: r.choice_label,
        x,
        y,
        parentX: parent.x,
        parentY: parent.y,
        doubt: axisDoubt,
        status,
        graftNote: graft?.description,
        ghostX: graft ? x + (x >= 360 ? -34 : 34) : undefined,
        ghostFromX: graft ? parent.x : undefined,
        ghostFromY: graft ? parent.y : undefined,
      };
    });
  };

  const t1Nodes = layoutRow(tier1, 240, 320, () => crownBase);
  const t2Nodes = layoutRow(tier2, 162, 360, (i) => {
    const p = t1Nodes[i % Math.max(1, t1Nodes.length)];
    return p ? { x: p.x, y: p.y } : crownBase;
  });
  const t3Nodes = layoutRow(tier3, 92, 300, (i) => {
    const p = t2Nodes[i % Math.max(1, t2Nodes.length)] ?? t1Nodes[i % Math.max(1, t1Nodes.length)];
    return p ? { x: p.x, y: p.y } : crownBase;
  });

  positioned.push(...t1Nodes, ...t2Nodes, ...t3Nodes);
  const selected = positioned.find((n) => n.id === selectedId) ?? null;

  const tiers = [
    { y: 378, label: 'ROOTS · AXIOMS' },
    { y: 248, label: 'TIER 1 · PREMISES' },
    { y: 170, label: 'TIER 2 · BRANCHES' },
    { y: 98, label: 'TIER 3 · SYNTHESIS' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <svg
        id="epistemic-tree-svg"
        viewBox="0 0 720 460"
        style={{ width: '100%', height: 'auto', minHeight: '380px', display: 'block' }}
        role="img"
        aria-label="Navigable epistemic tree over botanical silhouette"
      >
        {/* Depth tier guide lines */}
        {tiers.map((t) => (
          <g key={t.label}>
            <line
              x1={24}
              y1={t.y}
              x2={696}
              y2={t.y}
              stroke="rgba(47, 50, 47, 0.08)"
              strokeDasharray="3 4"
            />
            <text
              x={28}
              y={t.y - 6}
              fill="#6e726d"
              fontSize="9.5"
              fontFamily="ui-monospace, monospace"
              letterSpacing="0.08em"
            >
              {t.label}
            </text>
          </g>
        ))}

        {/* Botanical CC0 tree silhouette asset from Wikimedia Commons */}
        <image
          href={`${BASE_PATH}/assets/tree-silhouette.svg`}
          x={182}
          y={24}
          width={356}
          height={426}
          opacity="0.16"
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Roots */}
        {roots.map((r) => (
          <g key={`root-${r.id}`}>
            <path
              d={`M ${trunkBase.x} ${trunkBase.y} C ${trunkBase.x + r.spread * 0.3} 376, ${r.endX} 388, ${r.endX} ${r.endY}`}
              fill="none"
              stroke={COLORS.trunk}
              strokeWidth={r.strokeW}
              strokeLinecap="round"
              opacity="0.55"
            />
            <circle cx={r.endX} cy={r.endY} r="3" fill={COLORS.trunk} opacity="0.65" />
          </g>
        ))}

        {/* Coherence trunk */}
        <path
          d={`M ${trunkBase.x} ${trunkBase.y} L ${crownBase.x} ${crownBase.y}`}
          stroke={COLORS.trunk}
          strokeWidth={Math.max(4, coherence / 12)}
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Reasoning branches, ghost paths, and interactive nodes */}
        {positioned.map((node) => {
          const isGraft = node.status === 'revised';
          const fill =
            node.status === 'revised'
              ? COLORS.nodeRevised
              : node.doubt > 45
              ? COLORS.nodeDoubt
              : COLORS.nodeConfirmed;
          const isSelected = node.id === selectedId;

          return (
            <g key={node.id}>
              {node.ghostFromX !== undefined &&
                node.ghostFromY !== undefined &&
                node.ghostX !== undefined && (
                  <>
                    <path
                      d={`M ${node.ghostFromX} ${node.ghostFromY} Q ${(node.ghostFromX + node.ghostX) / 2} ${node.y + 18}, ${node.ghostX} ${node.y}`}
                      fill="none"
                      stroke={COLORS.branchRevisedGhost}
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx={node.ghostX}
                      cy={node.y}
                      r="3.5"
                      fill="none"
                      stroke={COLORS.branchRevisedGhost}
                      strokeWidth="1.5"
                    />
                  </>
                )}

              <path
                d={`M ${node.parentX} ${node.parentY} C ${node.parentX} ${(node.parentY + node.y) / 2}, ${node.x} ${(node.parentY + node.y) / 2}, ${node.x} ${node.y}`}
                fill="none"
                stroke={isGraft ? COLORS.branchGraft : COLORS.branchActive}
                strokeWidth={isGraft ? '2.2' : '1.8'}
                strokeLinecap="round"
                opacity="0.85"
              />

              <g
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedId(isSelected ? null : node.id)}
              >
                {node.doubt > 35 && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={8 + node.doubt / 13}
                    fill={fill}
                    opacity="0.18"
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 8 : 5.5}
                  fill={fill}
                  stroke="#f3f3ef"
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                <text
                  x={node.x}
                  y={node.y - 12}
                  textAnchor="middle"
                  fill={COLORS.label}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="ui-monospace, monospace"
                >
                  {node.shortLabel}
                </text>
              </g>
            </g>
          );
        })}

        {positioned.length === 0 && (
          <text
            x={360}
            y={210}
            textAnchor="middle"
            fill="#6e726d"
            fontSize="14"
            fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
          >
            Complete an evaluation to map your reasoning path onto the tree.
          </text>
        )}
      </svg>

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
                {selected.category} · Tier {selected.tier} (
                {selected.status === 'revised'
                  ? 'Revised Graft'
                  : selected.status === 'doubt'
                  ? 'Open Tension'
                  : 'Confirmed Premise'}
                )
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
                Clear
              </button>
            </div>
            <div>Chosen premise: {selected.choiceLabel}</div>
            {selected.graftNote && (
              <div style={{ marginTop: '4px', color: '#b85d3b' }}>
                Retroactive adjustment: {selected.graftNote}
              </div>
            )}
          </div>
        ) : (
          <span>
            <strong>Select any node on the tree</strong> to inspect the reasoning step, chosen
            premise, and any retroactive graft.
          </span>
        )}
      </div>
    </div>
  );
}
