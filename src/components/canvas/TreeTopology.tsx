import { useState } from 'react';
import { AXIS_INDEX_MAP } from '@/engine/math/vector';
import { CORE_AXES_ORDER, RecalibrationEvent, ResponseRecord } from '@/engine/dag/types';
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
  const nx = -dy / len;
  const ny = dx / len;

  const cx1 = x1 + dx * 0.12;
  const cy1 = y1 + dy * 0.55;
  const cx2 = x2 - dx * 0.12;
  const cy2 = y1 + dy * 0.55;

  const r1 = w1 / 2;
  const r2 = w2 / 2;
  const rm = (r1 + r2) / 2;

  return [
    `M ${(x1 + nx * r1).toFixed(1)} ${(y1 + ny * r1).toFixed(1)}`,
    `C ${(cx1 + nx * rm).toFixed(1)} ${(cy1 + ny * rm).toFixed(1)}, ${(cx2 + nx * r2).toFixed(1)} ${(cy2 + ny * r2).toFixed(1)}, ${(x2 + nx * r2).toFixed(1)} ${(y2 + ny * r2).toFixed(1)}`,
    `L ${(x2 - nx * r2).toFixed(1)} ${(y2 - ny * r2).toFixed(1)}`,
    `C ${(cx2 - nx * r2).toFixed(1)} ${(cy2 - ny * r2).toFixed(1)}, ${(cx1 - nx * rm).toFixed(1)} ${(cy1 - ny * rm).toFixed(1)}, ${(x1 - nx * r1).toFixed(1)} ${(y1 - ny * r1).toFixed(1)}`,
    'Z',
  ].join(' ');
}

export function TreeTopology({
  responses,
  recalibrationEvents,
  doubt,
}: TreeTopologyProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const isPreview = responses.length === 0;
  const activeResponses = isPreview ? PREVIEW_RESPONSES : responses;
  const activeGrafts = isPreview ? PREVIEW_GRAFTS : recalibrationEvents;

  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = isPreview ? 82 : Math.max(0, Math.min(100, 100 - meanDoubt));

  const graftByNode = new Map<string, RecalibrationEvent>();
  for (const ev of activeGrafts) {
    graftByNode.set(ev.triggered_by_node, ev);
  }

  // Deduplicate Tier 1 to exactly the 6 core axes (no duplicate Sovereignty!)
  const tier1ByAxis = new Map<string, ResponseRecord>();
  for (const r of activeResponses) {
    if (r.tier === 1 && !tier1ByAxis.has(r.category)) {
      tier1ByAxis.set(r.category, r);
    }
  }
  const tier1 = CORE_AXES_ORDER.map((axis) => tier1ByAxis.get(axis)).filter(
    (r): r is ResponseRecord => Boolean(r)
  );
  const tier2 = activeResponses.filter((r) => r.tier === 2);
  const tier3 = activeResponses.filter((r) => r.tier === 3);

  const hasTier2 = tier2.length > 0;
  const hasTier3 = tier3.length > 0;

  // Dynamic vertical scaling when Tier 3 (or Tier 2) is absent so there is never an empty top half
  const vbHeight = hasTier3 ? 460 : hasTier2 ? 380 : 310;
  const yShift = hasTier3 ? 0 : hasTier2 ? -80 : -150;

  const trunkBase = { x: 360, y: 356 + yShift };
  const crownBase = { x: 360, y: 274 + yShift };
  const trunkBottomW = Math.max(14, Math.min(26, 12 + coherence * 0.14));
  const trunkTopW = Math.max(9, trunkBottomW * 0.62);

  // 6 organic roots matching the 6 axes
  const rootSource = tier1.length > 0 ? tier1 : CORE_AXES_ORDER.map((axis, i) => ({
    node_id: `ROOT_${i}`,
    tier: 1 as const,
    category: axis,
    choice_id: 'A',
    choice_label: axis,
    timestamp: 0,
  }));

  const roots = rootSource.map((r, idx) => {
    const idxAxis = AXIS_INDEX_MAP[r.category];
    const axisDoubt = idxAxis !== undefined ? doubt[idxAxis] ?? 40 : 40;
    const ratio = rootSource.length === 1 ? 0.5 : idx / (rootSource.length - 1);
    const endX = 180 + ratio * 360;
    const spread = endX - trunkBase.x;
    const endY = 422 + yShift + (idx % 2) * 14;
    const startW = Math.max(4, (100 - axisDoubt) / 14);
    return {
      id: r.node_id,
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

  // Tier 1: clean 6-axis distribution with organic arch curve
  const minX = 140;
  const maxX = 580;
  const t1Nodes: PositionedTreeNode[] = tier1.map((r, idx) => {
    const ratio = tier1.length === 1 ? 0.5 : idx / (tier1.length - 1);
    const x = minX + ratio * (maxX - minX);
    const archOffset = Math.sin(ratio * Math.PI) * 18;
    const y = 224 + yShift - archOffset;
    const graft = graftByNode.get(r.node_id);
    const idxAxis = AXIS_INDEX_MAP[r.category];
    const axisDoubt = isPreview ? 22 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
    const status: 'confirmed' | 'revised' | 'doubt' = graft
      ? 'revised'
      : axisDoubt > 45
      ? 'doubt'
      : 'confirmed';

    return {
      id: r.node_id,
      tier: 1,
      category: r.category,
      shortLabel: r.category,
      choiceLabel: r.choice_label,
      x,
      y,
      parentX: crownBase.x,
      parentY: crownBase.y,
      wStart: 7.5,
      wEnd: 4.2,
      angleDeg: (Math.atan2(y - crownBase.y, x - crownBase.x) * 180) / Math.PI + 90,
      doubt: axisDoubt,
      status,
      graftNote: graft?.description,
    };
  });

  const t1ByAxis = new Map(t1Nodes.map((n) => [n.category, n]));

  const layoutUpperRow = (
    items: readonly ResponseRecord[],
    baseY: number,
    spreadWidth: number,
    wStart: number,
    wEnd: number,
    getParent: (r: ResponseRecord, i: number) => { x: number; y: number }
  ): PositionedTreeNode[] => {
    if (items.length === 0) return [];
    const visible = items.slice(0, 10);
    return visible.map((r, i) => {
      const ratio = visible.length === 1 ? 0.5 : i / (visible.length - 1);
      const x =
        visible.length === 1
          ? 360
          : 360 - spreadWidth / 2 + ratio * spreadWidth;
      const arch = visible.length > 2 ? Math.sin(ratio * Math.PI) * 12 : 0;
      const y = baseY + yShift - arch;
      const parent = getParent(r, i);
      const graft = graftByNode.get(r.node_id);
      const idxAxis = AXIS_INDEX_MAP[r.category];
      const axisDoubt = isPreview ? 24 : idxAxis !== undefined ? doubt[idxAxis] ?? 30 : 30;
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
        wStart,
        wEnd,
        angleDeg: (Math.atan2(y - parent.y, x - parent.x) * 180) / Math.PI + 90,
        doubt: axisDoubt,
        status,
        graftNote: graft?.description,
        ghostX: graft ? x + (x >= 360 ? -42 : 42) : undefined,
        ghostFromX: graft ? parent.x : undefined,
        ghostFromY: graft ? parent.y : undefined,
      };
    });
  };

  const t2Nodes = layoutUpperRow(tier2, 146, 360, 4.2, 2.4, (r, i) => {
    const byAxis = t1ByAxis.get(r.category);
    const fallback = t1Nodes[i % Math.max(1, t1Nodes.length)];
    return byAxis ?? fallback ?? crownBase;
  });

  const t3Nodes = layoutUpperRow(tier3, 76, 280, 2.4, 1.4, (r, i) => {
    const byAxis = t2Nodes.find((n) => n.category === r.category) ?? t1ByAxis.get(r.category);
    const fallback = t2Nodes[i % Math.max(1, t2Nodes.length)] ?? t1Nodes[0];
    return byAxis ?? fallback ?? crownBase;
  });

  const positioned = [...t1Nodes, ...t2Nodes, ...t3Nodes];
  const selected = positioned.find((n) => n.id === selectedId) ?? null;

  const tiers = [
    { y: 388 + yShift, label: 'ROOTS · AXIOMS' },
    { y: 234 + yShift, label: 'TIER 1 · PREMISES' },
    ...(hasTier2 ? [{ y: 154 + yShift, label: 'TIER 2 · BRANCHES' }] : []),
    ...(hasTier3 ? [{ y: 84 + yShift, label: 'TIER 3 · SYNTHESIS' }] : []),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {isPreview && (
        <div className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
          Sample reasoning tree — complete an evaluation to map your own path.
        </div>
      )}

      <svg
        id="epistemic-tree-svg"
        viewBox={`0 0 720 ${vbHeight}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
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

          // Stagger labels horizontally on Tier 2 & 3 so they never collide with branches
          const isUpper = node.tier >= 2;
          const textAnchor = !isUpper
            ? 'middle'
            : node.x < 350
            ? 'end'
            : node.x > 370
            ? 'start'
            : 'middle';
          const labelDx = !isUpper ? 0 : node.x < 350 ? -11 : node.x > 370 ? 11 : 0;
          const labelDy = !isUpper ? -12 : 3;

          return (
            <g key={node.id}>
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

              <g
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedId(isSelected ? null : node.id)}
              >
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
                  x={node.x + labelDx}
                  y={node.y + labelDy}
                  textAnchor={textAnchor}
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
