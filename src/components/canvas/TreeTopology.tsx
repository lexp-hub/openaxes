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
  wStart: number;
  wEnd: number;
  angleDeg: number;
  doubt: number;
  status: 'confirmed' | 'revised' | 'doubt';
  graftNote?: string;
  ghostX?: number;
  ghostFromX?: number;
  ghostFromY?: number;
}

const COLORS = {
  bark: '#2c3a33',
  barkLight: '#495951',
  graft: '#b85d3b',
  doubt: '#d69e36',
  ghost: '#8f9691',
  leaf: '#3b5748',
  label: '#2f322f',
};

/**
 * Generates a tapered organic limb path between (x1, y1) and (x2, y2)
 * with width tapering from w1 at the parent joint to w2 at the child node.
 */
function buildTaperedBranchPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // Normal perpendicular vector
  const nx = -dy / len;
  const ny = dx / len;

  // Control points for natural S-curve growth
  const cx1 = x1 + dx * 0.12;
  const cy1 = y1 + dy * 0.55;
  const cx2 = x2 - dx * 0.12;
  const cy2 = y1 + dy * 0.55;

  const r1 = w1 / 2;
  const r2 = w2 / 2;
  const rm = (r1 + r2) / 2;

  const p1Lx = x1 + nx * r1;
  const p1Ly = y1 + ny * r1;
  const p2Lx = x2 + nx * r2;
  const p2Ly = y2 + ny * r2;

  const p2Rx = x2 - nx * r2;
  const p2Ry = y2 - ny * r2;
  const p1Rx = x1 - nx * r1;
  const p1Ry = y1 - ny * r1;

  return [
    `M ${p1Lx.toFixed(1)} ${p1Ly.toFixed(1)}`,
    `C ${(cx1 + nx * rm).toFixed(1)} ${(cy1 + ny * rm).toFixed(1)}, ${(cx2 + nx * r2).toFixed(1)} ${(cy2 + ny * r2).toFixed(1)}, ${p2Lx.toFixed(1)} ${p2Ly.toFixed(1)}`,
    `L ${p2Rx.toFixed(1)} ${p2Ry.toFixed(1)}`,
    `C ${(cx2 - nx * r2).toFixed(1)} ${(cy2 - ny * r2).toFixed(1)}, ${(cx1 - nx * rm).toFixed(1)} ${(cy1 - ny * rm).toFixed(1)}, ${p1Rx.toFixed(1)} ${p1Ry.toFixed(1)}`,
    'Z',
  ].join(' ');
}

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

  const trunkBase = { x: 360, y: 356 };
  const crownBase = { x: 360, y: 266 };
  const trunkBottomW = Math.max(14, Math.min(26, 12 + coherence * 0.14));
  const trunkTopW = Math.max(9, trunkBottomW * 0.62);

  const tier1 = responses.filter((r) => r.tier === 1);
  const tier2 = responses.filter((r) => r.tier === 2);
  const tier3 = responses.filter((r) => r.tier === 3);

  // Tapered organic roots
  const rootItems = (tier1.length > 0 ? tier1 : responses).slice(0, 6);
  const roots = rootItems.map((r, idx) => {
    const idxAxis = AXIS_INDEX_MAP[r.category];
    const axisDoubt = idxAxis !== undefined ? doubt[idxAxis] ?? 40 : 40;
    const spread = (idx - (rootItems.length - 1) / 2) * 58;
    const endX = trunkBase.x + spread;
    const endY = 424 + (idx % 2) * 14;
    const startW = Math.max(4, (100 - axisDoubt) / 14);
    return {
      id: r.node_id,
      endX,
      endY,
      path: buildTaperedBranchPath(
        trunkBase.x + spread * 0.08,
        trunkBase.y - 4,
        endX,
        endY,
        startW,
        1.5
      ),
    };
  });

  const positioned: PositionedTreeNode[] = [];

  const layoutRow = (
    items: readonly ResponseRecord[],
    y: number,
    spreadWidth: number,
    wStart: number,
    wEnd: number,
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

      const angleDeg = (Math.atan2(y - parent.y, x - parent.x) * 180) / Math.PI + 90;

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
        wStart,
        wEnd,
        angleDeg,
        doubt: axisDoubt,
        status,
        graftNote: graft?.description,
        ghostX: graft ? x + (x >= 360 ? -36 : 36) : undefined,
        ghostFromX: graft ? parent.x : undefined,
        ghostFromY: graft ? parent.y : undefined,
      };
    });
  };

  const t1Nodes = layoutRow(tier1, 212, 310, 7.5, 4.2, () => crownBase);
  const t2Nodes = layoutRow(tier2, 138, 370, 4.2, 2.4, (i) => {
    const p = t1Nodes[i % Math.max(1, t1Nodes.length)];
    return p ? { x: p.x, y: p.y } : crownBase;
  });
  const t3Nodes = layoutRow(tier3, 76, 310, 2.4, 1.4, (i) => {
    const p = t2Nodes[i % Math.max(1, t2Nodes.length)] ?? t1Nodes[i % Math.max(1, t1Nodes.length)];
    return p ? { x: p.x, y: p.y } : crownBase;
  });

  positioned.push(...t1Nodes, ...t2Nodes, ...t3Nodes);
  const selected = positioned.find((n) => n.id === selectedId) ?? null;

  const tiers = [
    { y: 388, label: 'ROOTS · AXIOMS' },
    { y: 222, label: 'TIER 1 · PREMISES' },
    { y: 148, label: 'TIER 2 · BRANCHES' },
    { y: 84, label: 'TIER 3 · SYNTHESIS' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <svg
        id="epistemic-tree-svg"
        viewBox="0 0 720 460"
        style={{ width: '100%', height: 'auto', minHeight: '380px', display: 'block' }}
        role="img"
        aria-label="Organic modular epistemic tree built from joined tapered branches and roots"
      >
        {/* Depth tier guide lines */}
        {tiers.map((t) => (
          <g key={t.label}>
            <line
              x1={24}
              y1={t.y}
              x2={696}
              y2={t.y}
              stroke="rgba(47, 50, 47, 0.07)"
              strokeDasharray="3 4"
            />
            <text
              x={28}
              y={t.y - 6}
              fill="#6e726d"
              fontSize="9"
              fontFamily="ui-monospace, monospace"
              letterSpacing="0.08em"
            >
              {t.label}
            </text>
          </g>
        ))}

        {/* Tapered organic roots */}
        {roots.map((r) => (
          <path key={`root-${r.id}`} d={r.path} fill={COLORS.barkLight} opacity="0.82" />
        ))}

        {/* Tapered central trunk */}
        <path
          d={buildTaperedBranchPath(
            trunkBase.x,
            trunkBase.y,
            crownBase.x,
            crownBase.y,
            trunkBottomW,
            trunkTopW
          )}
          fill={COLORS.bark}
        />

        {/* Joined tapered branch segments + leaf/graft/node motifs */}
        {positioned.map((node) => {
          const isGraft = node.status === 'revised';
          const branchFill = isGraft ? COLORS.graft : COLORS.bark;
          const nodeFill =
            node.status === 'revised'
              ? COLORS.graft
              : node.doubt > 45
              ? COLORS.doubt
              : COLORS.bark;
          const isSelected = node.id === selectedId;

          return (
            <g key={node.id}>
              {/* Abandoned pruned twig for retroactive revisions */}
              {node.ghostFromX !== undefined &&
                node.ghostFromY !== undefined &&
                node.ghostX !== undefined && (
                  <>
                    <path
                      d={`M ${node.ghostFromX} ${node.ghostFromY} Q ${(node.ghostFromX + node.ghostX) / 2} ${node.y + 18}, ${node.ghostX} ${node.y}`}
                      fill="none"
                      stroke={COLORS.ghost}
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx={node.ghostX}
                      cy={node.y}
                      r="3"
                      fill="none"
                      stroke={COLORS.ghost}
                      strokeWidth="1.4"
                    />
                  </>
                )}

              {/* Tapered organic branch limb joined from parent */}
              <path
                d={buildTaperedBranchPath(
                  node.parentX,
                  node.parentY,
                  node.x,
                  node.y,
                  node.wStart,
                  node.wEnd
                )}
                fill={branchFill}
                opacity="0.92"
              />

              {/* Interactive node + small botanical leaf motif */}
              <g
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedId(isSelected ? null : node.id)}
              >
                {/* Leaf accent on confirmed nodes */}
                {node.status === 'confirmed' && (
                  <path
                    d="M 0,-4 C 5,-10 9,-16 0,-22 C -9,-16 -5,-10 0,-4 Z"
                    fill={COLORS.leaf}
                    opacity="0.35"
                    transform={`translate(${node.x}, ${node.y}) rotate(${node.angleDeg})`}
                  />
                )}

                {node.doubt > 35 && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={8 + node.doubt / 13}
                    fill={nodeFill}
                    opacity="0.16"
                  />
                )}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 7.5 : 5}
                  fill={nodeFill}
                  stroke="#f3f3ef"
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />

                <text
                  x={node.x}
                  y={node.y - 12}
                  textAnchor="middle"
                  fill={COLORS.label}
                  fontSize="9.5"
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
            Complete an evaluation to grow your reasoning tree.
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
