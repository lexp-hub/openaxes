import { useState } from 'react';
import type { RecalibrationEvent, ResponseRecord } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { projectToCompass } from '@/engine/math/projection';

interface TreeTopologyProps {
  responses: readonly ResponseRecord[];
  recalibrationEvents: readonly RecalibrationEvent[];
  positions: Float64Array;
  doubt: Float64Array;
  compact?: boolean;
}

interface TreeNodeView {
  id: string;
  tier: 1 | 2 | 3;
  category: string;
  choiceLabel: string;
  x: number;
  y: number;
  isGraft: boolean;
  graftNote?: string;
}

export function TreeTopology({
  responses,
  recalibrationEvents,
  positions,
  doubt,
  compact = false,
}: TreeTopologyProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, Math.min(100, 100 - meanDoubt));
  const compass = projectToCompass(positions);

  const graftByNode = new Map<string, RecalibrationEvent>();
  for (const ev of recalibrationEvents) {
    graftByNode.set(ev.triggered_by_node, ev);
  }

  const roots = responses.filter((r) => r.tier === 1);
  const branches = responses.filter((r) => r.tier === 2);
  const canopy = responses.filter((r) => r.tier === 3);

  const width = 420;
  const height = compact ? 300 : 340;
  const cx = width / 2;

  const mapRow = (
    items: readonly ResponseRecord[],
    y: number,
    spread: number
  ): TreeNodeView[] => {
    if (items.length === 0) return [];
    const visible = items.slice(0, 10);
    return visible.map((r, i) => {
      const ratio = visible.length === 1 ? 0.5 : i / (visible.length - 1);
      const x = cx - spread / 2 + ratio * spread;
      const graft = graftByNode.get(r.node_id);
      return {
        id: r.node_id,
        tier: r.tier,
        category: r.category,
        choiceLabel: r.choice_label,
        x,
        y,
        isGraft: Boolean(graft),
        graftNote: graft?.description,
      };
    });
  };

  const rootNodes = mapRow(roots, height - 42, 260);
  const branchNodes = mapRow(branches, height - 150, 290);
  const canopyNodes = mapRow(canopy, height - 235, 250);
  const allNodes = [...rootNodes, ...branchNodes, ...canopyNodes];

  const selected = allNodes.find((n) => n.id === selectedNodeId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Navigable epistemic tree showing roots, coherence trunk, thematic branches, and revision grafts"
      >
        {/* Subtle canopy backdrop */}
        <ellipse
          cx={cx}
          cy={height - 190}
          rx={165}
          ry={88}
          fill={compact ? 'rgba(52, 211, 153, 0.08)' : 'rgba(13, 49, 40, 0.05)'}
          stroke={compact ? 'rgba(52, 211, 153, 0.2)' : 'rgba(13, 49, 40, 0.14)'}
          strokeDasharray="4 4"
        />

        {/* Trunk representing coherence */}
        <line
          x1={cx}
          y1={height - 46}
          x2={cx}
          y2={height - 155}
          stroke={compact ? '#34d399' : '#0d3128'}
          strokeWidth={Math.max(4, Math.round(coherence / 12))}
          strokeLinecap="round"
        />

        {/* Connections: Roots -> Trunk base */}
        {rootNodes.map((n) => (
          <path
            key={`r-${n.id}`}
            d={`M ${n.x} ${n.y} Q ${n.x} ${height - 75}, ${cx} ${height - 65}`}
            fill="none"
            stroke={compact ? 'rgba(255,255,255,0.22)' : 'rgba(13, 49, 40, 0.25)'}
            strokeWidth="1.5"
          />
        ))}

        {/* Connections: Trunk top -> Branches */}
        {branchNodes.map((n) => (
          <path
            key={`b-${n.id}`}
            d={`M ${cx} ${height - 150} Q ${(cx + n.x) / 2} ${height - 155}, ${n.x} ${n.y}`}
            fill="none"
            stroke={n.isGraft ? '#e11d48' : compact ? 'rgba(255,255,255,0.28)' : 'rgba(13, 49, 40, 0.3)'}
            strokeWidth={n.isGraft ? '2.2' : '1.5'}
          />
        ))}

        {/* Connections: Branches -> Canopy */}
        {canopyNodes.map((n, idx) => {
          const parent = branchNodes[idx % Math.max(1, branchNodes.length)];
          const px = parent ? parent.x : cx;
          const py = parent ? parent.y : height - 150;
          return (
            <path
              key={`c-${n.id}`}
              d={`M ${px} ${py} Q ${(px + n.x) / 2} ${n.y + 35}, ${n.x} ${n.y}`}
              fill="none"
              stroke={n.isGraft ? '#e11d48' : compact ? 'rgba(167, 139, 250, 0.45)' : 'rgba(91, 63, 166, 0.35)'}
              strokeWidth={n.isGraft ? '2.2' : '1.4'}
            />
          );
        })}

        {/* Layer Labels */}
        <text
          x={14}
          y={height - 38}
          fill={compact ? 'rgba(255,255,255,0.6)' : '#767f8b'}
          fontSize="10"
          fontFamily="ui-monospace, monospace"
        >
          ROOTS
        </text>
        <text
          x={14}
          y={height - 102}
          fill={compact ? 'rgba(255,255,255,0.6)' : '#767f8b'}
          fontSize="10"
          fontFamily="ui-monospace, monospace"
        >
          TRUNK ({coherence.toFixed(0)}%)
        </text>
        <text
          x={14}
          y={height - 148}
          fill={compact ? 'rgba(255,255,255,0.6)' : '#767f8b'}
          fontSize="10"
          fontFamily="ui-monospace, monospace"
        >
          BRANCHES
        </text>
        <text
          x={14}
          y={height - 232}
          fill={compact ? 'rgba(255,255,255,0.6)' : '#767f8b'}
          fontSize="10"
          fontFamily="ui-monospace, monospace"
        >
          CANOPY
        </text>

        {/* Interactive Nodes */}
        {allNodes.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const fill = node.isGraft
            ? '#e11d48'
            : node.tier === 1
            ? '#34d399'
            : node.tier === 2
            ? '#38bdf8'
            : '#a78bfa';

          return (
            <g
              key={node.id}
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={isSelected ? 8 : node.isGraft ? 6.5 : 5.5}
                fill={fill}
                stroke={isSelected ? '#ffffff' : compact ? '#1d1436' : '#ffffff'}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
            </g>
          );
        })}
      </svg>

      {/* Selected node inspection or legend */}
      {selected ? (
        <div
          style={{
            padding: '0.75rem 0.9rem',
            borderRadius: '10px',
            background: compact ? 'rgba(255,255,255,0.08)' : 'var(--bg-elevated)',
            fontSize: '0.82rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
            <strong>
              {selected.category} ·{' '}
              {selected.tier === 1
                ? 'Root Axiom'
                : selected.isGraft
                ? 'Revision Graft'
                : 'Thematic Branch'}
            </strong>
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                fontSize: '0.75rem',
                opacity: 0.75,
              }}
            >
              Close
            </button>
          </div>
          <div>Chosen premise: {selected.choiceLabel}</div>
          {selected.graftNote && (
            <div style={{ marginTop: '0.3rem', color: '#fb7185' }}>
              Revision graft: {selected.graftNote}
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.85rem',
            fontSize: '0.74rem',
            opacity: compact ? 0.85 : 1,
            color: compact ? '#e5e7eb' : 'var(--text-secondary)',
          }}
        >
          <span>● Green: Root axioms ({roots.length})</span>
          <span>● Blue/Violet: Branches ({branches.length + canopy.length})</span>
          <span>● Crimson: Revision grafts ({recalibrationEvents.length})</span>
        </div>
      )}

      {/* Integrated Canopy Compass Synthesis */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.65rem 0.85rem',
          borderRadius: '10px',
          background: compact ? 'rgba(255,255,255,0.08)' : 'var(--bg-elevated)',
          fontSize: '0.78rem',
        }}
      >
        <div>
          <strong>Canopy Compass Synthesis</strong>
          <div style={{ opacity: 0.8, fontSize: '0.73rem' }}>
            {compass.x >= 0 ? 'Market-leaning' : 'Commons-leaning'} ·{' '}
            {compass.y >= 0 ? 'Distributed Autonomy' : 'Centralized Authority'}
          </div>
        </div>
        <span className="oa-mono" style={{ fontWeight: 700 }}>
          ({compass.x.toFixed(0)}, {compass.y.toFixed(0)})
        </span>
      </div>
    </div>
  );
}
