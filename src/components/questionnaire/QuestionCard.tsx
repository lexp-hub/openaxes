import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, HelpCircle, RotateCcw, X } from 'lucide-react';
import { AXIS_COLORS, AXIS_PLAIN_GUIDE, AxisIcon } from '@/components/icons/AxisIcon';
import { GlossaryText, GlossaryTooltip } from '@/components/questionnaire/GlossaryText';
import type { GlossaryEntry } from '@/data/glossary/terms';
import type { QuestionNode, SubjectiveConfidence } from '@/engine/dag/types';
import nodesItRaw from '@/i18n/nodes_it.json';
import { AXIS_IT } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface QuestionCardProps {
  node: QuestionNode;
  onSubmit: (choiceId: string, subjectiveConfidence?: SubjectiveConfidence) => void;
  onDefer?: () => void;
  onUndo?: () => void;
  canDefer?: boolean;
  canUndo?: boolean;
  isDeferredReview?: boolean;
}

type NodeTranslation = {
  prompt: string;
  epistemic_context: string;
  choices: Record<string, { label: string; reasoning: string }>;
};

const NODES_IT = nodesItRaw as Record<string, NodeTranslation>;

export function QuestionCard({
  node,
  onSubmit,
  onDefer,
  onUndo,
  canDefer = true,
  canUndo = false,
  isDeferredReview = false,
}: QuestionCardProps) {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<SubjectiveConfidence | undefined>(undefined);
  const [activeTerm, setActiveTerm] = useState<GlossaryEntry | null>(null);
  const [isDeferring, setIsDeferring] = useState(false);
  const [showUnderstand, setShowUnderstand] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  useEffect(() => {
    setSelectedChoiceId(null);
    setConfidence(undefined);
    setActiveTerm(null);
    setIsDeferring(false);
    setShowUnderstand(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [node.node_id]);

  const itNode = isIt ? NODES_IT[node.node_id] : undefined;
  const categoryName = isIt ? AXIS_IT[node.category].name : node.category;
  const axisColor = AXIS_COLORS[node.category] ?? '#2D6F5B';
  const plainGuide = isIt ? AXIS_PLAIN_GUIDE[node.category].it : AXIS_PLAIN_GUIDE[node.category].en;
  const promptText = itNode?.prompt ?? node.prompt;
  const contextText = itNode?.epistemic_context ?? node.epistemic_context;

  const handleOptionClick = useCallback(
    (choiceId: string) => {
      if (isDeferring) return;
      setSelectedChoiceId(choiceId);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onSubmit(choiceId, confidence);
      }, 110);
    },
    [isDeferring, onSubmit, confidence]
  );

  const handleDefer = useCallback(() => {
    if (!onDefer || !canDefer || isDeferring) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsDeferring(true);
    timerRef.current = setTimeout(() => {
      onDefer();
    }, 135);
  }, [canDefer, isDeferring, onDefer]);

  // Silent keyboard shortcuts: 1-4 select, S skip, Backspace back, Esc close modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape' && showUnderstand) {
        e.preventDefault();
        setShowUnderstand(false);
        return;
      }
      if (showUnderstand) return;
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const ch = node.choices[idx];
        if (ch) {
          e.preventDefault();
          handleOptionClick(ch.choice_id);
        }
      } else if ((e.key === 's' || e.key === 'S') && canDefer && onDefer) {
        e.preventDefault();
        handleDefer();
      } else if (e.key === 'Backspace' && canUndo && onUndo) {
        e.preventDefault();
        onUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canDefer, canUndo, handleDefer, handleOptionClick, node.choices, onDefer, onUndo, showUnderstand]);

  return (
    <>
      <article
        key={node.node_id}
        className={`oa-card oa-card-enter${isDeferring ? ' oa-card-deferring' : ''}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
          background: 'var(--card-bg)',
          border: isDeferredReview ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
          padding: 'clamp(22px, 3vw, 32px)',
        }}
      >
        {/* 1. Clean Category Indicator right above the question */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '-4px',
            fontSize: '0.88rem',
            fontWeight: 600,
            color: 'var(--quiet)',
          }}
        >
          <AxisIcon axis={node.category} size={16} color={axisColor} strokeWidth={2.1} />
          <span>{categoryName}</span>
        </div>

        {/* 2. Question Prompt */}
        <h2
          style={{
            margin: 0,
            fontSize: 'clamp(21px, 2.7vw, 27px)',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1.32,
            overflowWrap: 'break-word',
            color: 'var(--ink-strong)',
          }}
        >
          <GlossaryText text={promptText} locale={locale} onSelectTerm={setActiveTerm} />
        </h2>

        {/* 3. Understand trigger directly beneath the question */}
        <div style={{ marginTop: '-6px' }}>
          <button
            type="button"
            className="oa-ghost-btn"
            style={{
              fontSize: '0.84rem',
              color: 'var(--quiet)',
              fontWeight: 600,
              padding: '4px 0',
            }}
            onClick={() => setShowUnderstand(true)}
          >
            <HelpCircle size={14} aria-hidden="true" />
            {isIt ? 'Capisci' : 'Understand'}
          </button>
        </div>

        {/* 4. Inline context-aware Glossary Definition */}
        {activeTerm && (
          <GlossaryTooltip
            entry={activeTerm}
            locale={locale}
            axis={node.category}
            onClose={() => setActiveTerm(null)}
          />
        )}

        {/* 4. Premise Choice Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {node.choices.map((choice, idx) => {
            const isSelected = selectedChoiceId === choice.choice_id;
            const itChoice = itNode?.choices?.[choice.choice_id];
            const labelText = itChoice?.label ?? choice.label;
            const reasoningText = itChoice?.reasoning ?? choice.reasoning;

            return (
              <div
                key={choice.choice_id}
                className="oa-option-btn"
                style={{
                  position: 'relative',
                  textAlign: 'left',
                  borderRadius: '10px',
                  border: isSelected ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
                  background: isSelected ? 'var(--brand-soft)' : 'var(--card-bg)',
                  transition: 'border-color 0.12s ease, background-color 0.12s ease',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                }}
              >
                <button
                  type="button"
                  className="oa-option-hit"
                  aria-pressed={isSelected}
                  aria-label={`${idx + 1}. ${labelText}`}
                  onClick={() => handleOptionClick(choice.choice_id)}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    pointerEvents: 'none',
                    width: '24px',
                    height: '24px',
                    borderRadius: '6px',
                    background: isSelected ? 'var(--btn-primary-bg)' : 'var(--card-soft)',
                    color: isSelected ? 'var(--btn-primary-fg)' : 'var(--quiet)',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  {idx + 1}
                </span>
                <div style={{ position: 'relative', zIndex: 1, pointerEvents: 'none', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <strong style={{ fontSize: '0.97rem', color: 'var(--ink-strong)' }}>
                    <GlossaryText text={labelText} locale={locale} onSelectTerm={setActiveTerm} />
                  </strong>
                  <span style={{ fontSize: '0.88rem', color: 'var(--quiet)', lineHeight: 1.45 }}>
                    <GlossaryText text={reasoningText} locale={locale} onSelectTerm={setActiveTerm} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* 5. Minimal footer actions (only shown when Back or Skip is available) */}
        {((canUndo && onUndo) || (canDefer && onDefer)) && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-start',
              alignItems: 'center',
              gap: '0.5rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--hair)',
            }}
          >
            {canUndo && onUndo && (
              <button
                type="button"
                className="oa-btn oa-btn-secondary"
                style={{ padding: '0.46rem 0.9rem', fontSize: '0.84rem' }}
                onClick={onUndo}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                {isIt ? 'Indietro' : 'Back'}
              </button>
            )}
            {canDefer && onDefer && (
              <button
                type="button"
                className="oa-btn oa-btn-secondary"
                style={{ padding: '0.46rem 0.9rem', fontSize: '0.84rem' }}
                onClick={handleDefer}
              >
                <RotateCcw size={13} aria-hidden="true" />
                {isIt ? 'Rimanda' : 'Skip'}
              </button>
            )}
          </div>
        )}
      </article>

      {showUnderstand && (
        <div
          className="oa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={isIt ? 'Capisci questa domanda' : 'Understand this question'}
          onClick={() => setShowUnderstand(false)}
        >
          <div className="oa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.18rem', color: 'var(--ink-strong)' }}>
                  {isIt ? 'Capisci questa domanda' : 'Understand this question'}
                </h3>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: axisColor, fontWeight: 600 }}>
                  <AxisIcon axis={node.category} size={14} color={axisColor} />
                  {categoryName}
                </span>
              </div>
              <button
                type="button"
                className="oa-theme-btn"
                onClick={() => setShowUnderstand(false)}
                aria-label={isIt ? 'Chiudi' : 'Close'}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <p style={{ margin: '0 0 10px', fontSize: '0.96rem', lineHeight: 1.5, color: 'var(--ink-strong)', fontWeight: 600 }}>
              {promptText}
            </p>
            <p style={{ margin: '0 0 10px', fontSize: '0.9rem', lineHeight: 1.5, color: 'var(--quiet)' }}>
              {plainGuide}
            </p>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--quiet)' }}>
              <GlossaryText text={contextText} locale={locale} onSelectTerm={setActiveTerm} />
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {node.choices.map((choice, idx) => {
                const itChoice = itNode?.choices?.[choice.choice_id];
                const labelText = itChoice?.label ?? choice.label;
                const reasoningText = itChoice?.reasoning ?? choice.reasoning;
                return (
                  <div
                    key={choice.choice_id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--card-soft)',
                      borderLeft: `3px solid ${axisColor}`,
                    }}
                  >
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-strong)', marginBottom: '2px' }}>
                      {idx + 1}. {labelText}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--quiet)', lineHeight: 1.45 }}>
                      {reasoningText}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Optional self-reported subjective certainty tucked cleanly inside Understand */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'var(--card-soft)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                fontSize: '0.86rem',
              }}
            >
              <span style={{ color: 'var(--ink-strong)', fontWeight: 500 }}>
                {isIt ? 'Quanto sei sicuro? (opzionale)' : 'How sure are you? (optional)'}
              </span>
              <div style={{ display: 'inline-flex', gap: '6px' }} role="group" aria-label={isIt ? 'Sicurezza soggettiva' : 'Subjective certainty'}>
                {(
                  [
                    [1, isIt ? 'Poco' : 'Low'],
                    [2, isIt ? 'Media' : 'Medium'],
                    [3, isIt ? 'Alta' : 'High'],
                  ] as [SubjectiveConfidence, string][]
                ).map(([level, lbl]) => {
                  const active = confidence === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setConfidence((prev) => (prev === level ? undefined : level))}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        fontSize: '0.8rem',
                        fontWeight: active ? 600 : 500,
                        border: active ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                        background: active ? 'var(--brand-soft)' : 'var(--card-bg)',
                        color: active ? 'var(--accent-em)' : 'var(--quiet)',
                        cursor: 'pointer',
                      }}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
