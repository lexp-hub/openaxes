import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  QuestionNode,
  RecalibrationEvent,
  ResponseRecord,
} from '@/engine/dag/types';
import {
  buildEpistemicTreeData,
  type EpistemicTreeNode,
  renderEpistemicTree,
} from './TreeRenderer';

interface TreeTopologyProps {
  responses: readonly ResponseRecord[];
  recalibrationEvents: readonly RecalibrationEvent[];
  doubt: Float64Array;
  nodeMap?: ReadonlyMap<string, QuestionNode>;
}

const STATUS_META: Record<
  EpistemicTreeNode['status'],
  { label: string; color: string; bg: string }
> = {
  confirmed: {
    label: 'Confirmed',
    color: '#26342e',
    bg: 'rgba(38, 52, 46, 0.12)',
  },
  revised: {
    label: 'Revision Graft',
    color: '#b85d3b',
    bg: 'rgba(184, 93, 59, 0.14)',
  },
  'open-doubt': {
    label: 'Open Doubt',
    color: '#a17018',
    bg: 'rgba(214, 158, 54, 0.18)',
  },
};

export function TreeTopology({
  responses,
  recalibrationEvents,
  doubt,
  nodeMap,
}: TreeTopologyProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedNode, setSelectedNode] = useState<EpistemicTreeNode | null>(null);

  const treeData = useMemo(
    () => buildEpistemicTreeData(responses, recalibrationEvents, doubt, nodeMap),
    [responses, recalibrationEvents, doubt, nodeMap]
  );

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    renderEpistemicTree(
      svgEl,
      treeData,
      (node) => {
        setSelectedNode((prev) => (prev?.id === node.id ? null : node));
      },
      selectedNode?.id ?? null
    );
  }, [treeData, selectedNode?.id]);

  const statusMeta = selectedNode ? STATUS_META[selectedNode.status] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div
        style={{
          borderRadius: '16px',
          background: 'rgba(255, 255, 255, 0.42)',
          border: '1px solid var(--hair)',
          padding: '0.5rem',
        }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 720 460"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="Navigable epistemic tree showing roots, coherence trunk, branches, revision grafts, and ghost paths"
        />
      </div>

      {/* Node Inspector Bar */}
      <div
        id="node-inspector-bar"
        style={{
          padding: '0.85rem 1rem',
          borderRadius: '14px',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--hair)',
          fontSize: '0.85rem',
        }}
      >
        {selectedNode && statusMeta ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong>
                  {selectedNode.category} ·{' '}
                  {selectedNode.tier === 1
                    ? 'Root Axiom'
                    : selectedNode.tier === 2
                    ? 'Thematic Branch'
                    : 'Canopy Edge Case'}
                </strong>
                <span
                  className="oa-mono"
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    color: statusMeta.color,
                    background: statusMeta.bg,
                    fontWeight: 600,
                  }}
                >
                  {statusMeta.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--quiet)',
                  fontSize: '0.76rem',
                }}
              >
                Clear
              </button>
            </div>
            <div style={{ color: 'var(--quiet)', fontSize: '0.82rem' }}>
              <strong>Dilemma:</strong> {selectedNode.dilemma}
            </div>
            <div>
              <strong>Chosen premise:</strong> {selectedNode.choiceLabel}
            </div>
            {selectedNode.graftNote && (
              <div style={{ color: '#b85d3b', fontSize: '0.82rem' }}>
                <strong>Retroactive graft:</strong> {selectedNode.graftNote}
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.76rem', color: 'var(--quiet)' }}>
              <span>
                <span style={{ color: '#26342e' }}>●</span> Confirmed
              </span>
              <span>
                <span style={{ color: '#b85d3b' }}>●</span> Revised Graft
              </span>
              <span>
                <span style={{ color: '#d69e36' }}>●</span> Open Doubt (halo)
              </span>
              <span className="oa-mono">- - - Ghost path (discarded)</span>
            </div>
            <span className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--quiet)' }}>
              {treeData.isSample
                ? 'Sample tree preview · Click any node'
                : 'Click any node to inspect dilemma & premise'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
