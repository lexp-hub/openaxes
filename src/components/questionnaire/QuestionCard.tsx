import { useState } from 'react';
import type { QuestionNode } from '@/engine/dag/types';
import nodesItRaw from '@/i18n/nodes_it.json';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface QuestionCardProps {
  node: QuestionNode;
  onSubmit: (choiceId: string) => void;
}

type NodeTranslation = {
  prompt: string;
  epistemic_context: string;
  choices: Record<string, { label: string; reasoning: string }>;
};

const NODES_IT = nodesItRaw as Record<string, NodeTranslation>;

export function QuestionCard({ node, onSubmit }: QuestionCardProps) {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].evaluate;

  const itNode = locale === 'it' ? NODES_IT[node.node_id] : undefined;
  const categoryName = locale === 'it' ? AXIS_IT[node.category].name : node.category;
  const tierLabel = t.tierLabels[node.tier];
  const promptText = itNode?.prompt ?? node.prompt;
  const contextText = itNode?.epistemic_context ?? node.epistemic_context;

  const handleConfirm = () => {
    if (!selectedChoiceId) return;
    onSubmit(selectedChoiceId);
    setSelectedChoiceId(null);
    setShowContext(false);
  };

  return (
    <article
      className="oa-card"
      style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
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
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="oa-pill" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
            {categoryName}
          </span>
          <span className="oa-pill">{tierLabel}</span>
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-secondary"
          style={{ padding: '0.32rem 0.85rem', fontSize: '0.78rem' }}
          onClick={() => setShowContext((prev) => !prev)}
        >
          {showContext ? t.hideContext : t.whyMatters}
        </button>
      </div>

      <h2
        style={{
          margin: 0,
          fontSize: 'clamp(1.12rem, 2.5vw, 1.32rem)',
          fontWeight: 700,
          lineHeight: 1.4,
          overflowWrap: 'break-word',
        }}
      >
        {promptText}
      </h2>

      {showContext && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            background: 'var(--bg-elevated)',
            borderLeft: '3px solid var(--accent-primary)',
            fontSize: '0.88rem',
            color: 'var(--text-secondary)',
          }}
        >
          {contextText}
        </div>
      )}

      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
        {t.choosePrompt}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {node.choices.map((choice) => {
          const isSelected = selectedChoiceId === choice.choice_id;
          const itChoice = itNode?.choices?.[choice.choice_id];
          const labelText = itChoice?.label ?? choice.label;
          const reasoningText = itChoice?.reasoning ?? choice.reasoning;

          return (
            <button
              key={choice.choice_id}
              type="button"
              onClick={() => setSelectedChoiceId(choice.choice_id)}
              style={{
                textAlign: 'left',
                padding: '1rem 1.1rem',
                borderRadius: '12px',
                border: isSelected
                  ? '2px solid var(--accent-primary)'
                  : '1px solid var(--border-subtle)',
                background: isSelected ? 'rgba(13, 49, 40, 0.06)' : 'var(--bg-surface)',
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.3rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.35rem 0.75rem',
                }}
              >
                <strong style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                  {labelText}
                </strong>
                {choice.next_node_id && (
                  <span
                    className="oa-mono"
                    style={{
                      fontSize: '0.72rem',
                      color: 'var(--accent-crimson)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.branchesDeeper}
                  </span>
                )}
              </div>
              <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {reasoningText}
              </span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <button
          type="button"
          className="oa-btn oa-btn-primary"
          disabled={!selectedChoiceId}
          style={{ opacity: selectedChoiceId ? 1 : 0.45 }}
          onClick={handleConfirm}
        >
          {t.confirmBtn}
        </button>
      </div>
    </article>
  );
}
