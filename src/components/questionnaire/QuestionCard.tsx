import { useState } from 'react';
import { Info } from 'lucide-react';
import { AXIS_COLORS, AXIS_PLAIN_GUIDE, AxisIcon } from '@/components/icons/AxisIcon';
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
  // Plain-language explanation stays visible by default so beginners immediately grasp the dilemma
  const [showContext, setShowContext] = useState(true);
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].evaluate;

  const itNode = isIt ? NODES_IT[node.node_id] : undefined;
  const categoryName = isIt ? AXIS_IT[node.category].name : node.category;
  const axisColor = AXIS_COLORS[node.category] ?? '#1D4B3B';
  const plainGuide = isIt ? AXIS_PLAIN_GUIDE[node.category].it : AXIS_PLAIN_GUIDE[node.category].en;
  const tierLabel = t.tierLabels[node.tier];
  const promptText = itNode?.prompt ?? node.prompt;
  const contextText = itNode?.epistemic_context ?? node.epistemic_context;

  const handleConfirm = () => {
    if (!selectedChoiceId) return;
    onSubmit(selectedChoiceId);
    setSelectedChoiceId(null);
    setShowContext(true);
  };

  return (
    <article
      className="oa-card"
      style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', background: '#FFFFFF' }}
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
          <span
            className="oa-pill"
            style={{
              background: axisColor,
              borderColor: axisColor,
              color: '#FFFFFF',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <AxisIcon axis={node.category} size={14} color="#FFFFFF" strokeWidth={2.2} />
            {categoryName}
          </span>
          <span className="oa-pill">{tierLabel}</span>
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-secondary"
          style={{
            padding: '0.32rem 0.85rem',
            fontSize: '0.78rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
          onClick={() => setShowContext((prev) => !prev)}
        >
          <Info size={13} aria-hidden="true" />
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
          color: '#111827',
        }}
      >
        {promptText}
      </h2>

      {showContext && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            background: '#F4F6F3',
            borderLeft: `3.5px solid ${axisColor}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            fontSize: '0.88rem',
            color: '#374151',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: '0.76rem', color: axisColor, letterSpacing: '0.02em' }}>
            {isIt ? `In parole semplici · ${categoryName}` : `In plain words · ${categoryName}`}
          </span>
          <span style={{ color: '#1F2937', lineHeight: 1.45 }}>{plainGuide}</span>
          <span style={{ fontSize: '0.83rem', color: '#4B5563', lineHeight: 1.45, marginTop: '2px' }}>
            {contextText}
          </span>
        </div>
      )}

      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#4B5563' }}>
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
                  ? `2px solid ${axisColor}`
                  : '1px solid #D4DAD1',
                background: isSelected ? '#F2F5F0' : '#FFFFFF',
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
                <strong style={{ fontSize: '0.96rem', color: '#111827' }}>
                  {labelText}
                </strong>
                {choice.next_node_id && (
                  <span
                    className="oa-mono"
                    style={{
                      fontSize: '0.72rem',
                      color: '#9A3412',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.branchesDeeper}
                  </span>
                )}
              </div>
              <span style={{ fontSize: '0.86rem', color: '#4B5563', lineHeight: 1.45 }}>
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
          borderTop: '1px solid #E5E7EB',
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
