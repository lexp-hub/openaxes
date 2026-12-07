import { useState } from 'react';
import type { QuestionNode } from '@/engine/dag/types';
import { DynamicSlider } from './DynamicSlider';

interface QuestionCardProps {
  node: QuestionNode;
  onSubmit: (magnitude: number) => void;
}

export function QuestionCard({ node, onSubmit }: QuestionCardProps) {
  const [magnitude, setMagnitude] = useState(0);
  const [showContext, setShowContext] = useState(false);

  const handleSubmit = () => {
    onSubmit(magnitude);
    setMagnitude(0);
    setShowContext(false);
  };

  return (
    <article
      className="oa-card"
      style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          handleSubmit();
        }
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span className="oa-pill" style={{ color: 'var(--accent-emerald)' }}>
            {node.category}
          </span>
          <span className="oa-pill">NODE {node.node_id}</span>
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-secondary"
          style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
          onClick={() => setShowContext((prev) => !prev)}
        >
          {showContext ? 'Hide Epistemic Context' : 'Epistemic Context'}
        </button>
      </div>

      <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 600, lineHeight: 1.45 }}>
        {node.prompt}
      </h2>

      {showContext && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            background: 'var(--bg-elevated)',
            borderLeft: '3px solid var(--accent-secondary)',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>Academic Grounding: </strong>
          {node.epistemic_context}
        </div>
      )}

      <DynamicSlider
        value={magnitude}
        onChange={setMagnitude}
        impacts={node.vector_impacts}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <span className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Doubt Modifier: {node.doubt_modifier.toFixed(2)} · Routes:{' '}
          {node.conditional_routes.length}
        </span>

        <button
          type="button"
          className="oa-btn oa-btn-primary"
          onClick={handleSubmit}
        >
          Record Vector &amp; Advance →
        </button>
      </div>
    </article>
  );
}
