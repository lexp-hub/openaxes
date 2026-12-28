import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, HelpCircle, Info, RotateCcw, X, Zap } from 'lucide-react';
import { AXIS_COLORS, AXIS_PLAIN_GUIDE, AxisIcon } from '@/components/icons/AxisIcon';
import { GlossaryText, GlossaryTooltip } from '@/components/questionnaire/GlossaryText';
import type { GlossaryEntry } from '@/data/glossary/terms';
import type { QuestionNode } from '@/engine/dag/types';
import nodesItRaw from '@/i18n/nodes_it.json';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { useThemeStore } from '@/engine/state/useTheme';

interface QuestionCardProps {
  node: QuestionNode;
  onSubmit: (choiceId: string) => void;
  onDefer?: () => void;
  onUndo?: () => void;
  canDefer?: boolean;
  canUndo?: boolean;
  remainingCount?: number;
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
  remainingCount = 3,
  isDeferredReview = false,
}: QuestionCardProps) {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);
  const [activeTerm, setActiveTerm] = useState<GlossaryEntry | null>(null);
  const [largeText, setLargeText] = useState(false);
  const [instantAdvance, setInstantAdvance] = useState(true);
  const [isDeferring, setIsDeferring] = useState(false);
  const [showUnderstand, setShowUnderstand] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
  const isIt = locale === 'it';
  const t = UI_COPY[locale].evaluate;

  // Reset per-card transient states whenever the active node changes
  useEffect(() => {
    setSelectedChoiceId(null);
    setActiveTerm(null);
    setIsDeferring(false);
    setShowUnderstand(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [node.node_id]);

  const itNode = isIt ? NODES_IT[node.node_id] : undefined;
  const categoryName = isIt ? AXIS_IT[node.category].name : node.category;
  const axisColor = AXIS_COLORS[node.category] ?? '#234739';
  const plainGuide = isIt ? AXIS_PLAIN_GUIDE[node.category].it : AXIS_PLAIN_GUIDE[node.category].en;
  const tierLabel = t.tierLabels[node.tier];
  const promptText = itNode?.prompt ?? node.prompt;
  const contextText = itNode?.epistemic_context ?? node.epistemic_context;

  const commitChoice = useCallback(
    (choiceId: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setSelectedChoiceId(choiceId);
      onSubmit(choiceId);
    },
    [onSubmit]
  );

  const handleOptionClick = useCallback(
    (choiceId: string) => {
      if (isDeferring) return;
      setSelectedChoiceId(choiceId);
      if (instantAdvance) {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          onSubmit(choiceId);
        }, 110);
      }
    },
    [instantAdvance, isDeferring, onSubmit]
  );

  const handleDefer = useCallback(() => {
    if (!onDefer || !canDefer || isDeferring) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsDeferring(true);
    timerRef.current = setTimeout(() => {
      onDefer();
    }, 135);
  }, [canDefer, isDeferring, onDefer]);

  // Keyboard shortcuts: 1-4 select, Enter confirm, S defer, Backspace undo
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
      } else if (e.key === 'Enter' && selectedChoiceId && !instantAdvance) {
        e.preventDefault();
        commitChoice(selectedChoiceId);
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
  }, [canDefer, canUndo, commitChoice, handleDefer, handleOptionClick, instantAdvance, node.choices, onDefer, onUndo, selectedChoiceId, showUnderstand]);

  const promptFont = largeText
    ? 'clamp(1.24rem, 2.8vw, 1.48rem)'
    : 'clamp(1.1rem, 2.4vw, 1.3rem)';
  const labelFont = largeText ? '1.05rem' : '0.96rem';
  const reasonFont = largeText ? '0.95rem' : '0.86rem';

  return (
    <div className="oa-deck-wrap">
      {remainingCount > 2 && <div className="oa-deck-peek oa-deck-peek-2" aria-hidden="true" />}
      {remainingCount > 1 && <div className="oa-deck-peek oa-deck-peek-1" aria-hidden="true" />}

      <article
        key={node.node_id}
        className={`oa-card oa-deck-front oa-card-enter${isDeferring ? ' oa-card-deferring' : ''}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          background: 'var(--card-bg)',
          border: isDeferredReview ? '1.5px solid #D97706' : '1px solid var(--card-border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* Top Row: Category + Tier + Reading Comfort Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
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
            {isDeferredReview && (
              <span
                className="oa-pill"
                style={{
                  background: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : '#F59E0B',
                  color: isDark ? '#FCD34D' : '#92400E',
                  fontWeight: 700,
                }}
              >
                {isIt ? 'Rimandata' : 'Deferred'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              style={{ padding: '0.28rem 0.65rem', fontSize: '0.75rem', fontWeight: largeText ? 700 : 500 }}
              onClick={() => setLargeText((v) => !v)}
              title={isIt ? 'Aumenta dimensione testo' : 'Toggle larger reading text'}
            >
              {largeText ? 'A−' : 'A+'}
            </button>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              style={{
                padding: '0.28rem 0.7rem',
                fontSize: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: instantAdvance ? 'var(--brand-soft)' : 'transparent',
                borderColor: instantAdvance ? 'var(--accent-em)' : 'var(--card-border)',
                color: instantAdvance ? 'var(--accent-em)' : 'var(--ink)',
              }}
              onClick={() => setInstantAdvance((v) => !v)}
              title={
                isIt
                  ? 'In modalità 1 clic avanzi subito alla carta successiva'
                  : '1-click mode advances smoothly as soon as you pick an answer'
              }
            >
              <Zap size={12} aria-hidden="true" />
              {instantAdvance
                ? isIt ? '1 clic' : '1-click'
                : isIt ? 'Conferma' : 'Confirm'}
            </button>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              style={{
                padding: '0.28rem 0.72rem',
                fontSize: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontWeight: 600,
              }}
              onClick={() => setShowUnderstand(true)}
            >
              <HelpCircle size={13} aria-hidden="true" />
              {isIt ? 'Capisci' : 'Understand'}
            </button>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              style={{
                padding: '0.28rem 0.75rem',
                fontSize: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              onClick={() => setShowContext((prev) => !prev)}
            >
              <Info size={13} aria-hidden="true" />
              {showContext ? t.hideContext : t.whyMatters}
            </button>
          </div>
        </div>

        {/* Question Prompt with interactive Glossary terms */}
        <h2
          style={{
            margin: 0,
            fontSize: promptFont,
            fontWeight: 700,
            lineHeight: 1.4,
            overflowWrap: 'break-word',
            color: 'var(--ink-strong)',
          }}
        >
          <GlossaryText text={promptText} locale={locale} onSelectTerm={setActiveTerm} />
        </h2>

        {/* Plain-Language Context Box */}
        {showContext && (
          <div
            style={{
              padding: '0.82rem 1rem',
              borderRadius: '10px',
              background: 'var(--card-soft)',
              borderLeft: `3.5px solid ${axisColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: largeText ? '0.94rem' : '0.86rem',
              color: 'var(--quiet)',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.74rem', color: axisColor, letterSpacing: '0.02em' }}>
              {isIt ? `In parole semplici · ${categoryName}` : `In plain words · ${categoryName}`}
            </span>
            <span style={{ color: 'var(--ink-strong)', lineHeight: 1.45 }}>{plainGuide}</span>
            <span style={{ fontSize: largeText ? '0.89rem' : '0.82rem', color: 'var(--quiet)', lineHeight: 1.45, marginTop: '2px' }}>
              <GlossaryText text={contextText} locale={locale} onSelectTerm={setActiveTerm} />
            </span>
          </div>
        )}

        {/* Inline Glossary Definition Popover */}
        {activeTerm && (
          <GlossaryTooltip entry={activeTerm} locale={locale} onClose={() => setActiveTerm(null)} />
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'var(--quiet)',
          }}
        >
          <span>{t.choosePrompt}</span>
          <span className="oa-hide-mobile" style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--quiet)' }}>
            {isIt
              ? 'Suggerimento: tocca le parole sottolineate per la spiegazione'
              : 'Tip: tap underlined terms for a plain definition'}
          </span>
        </div>

        {/* Premise Choice Cards */}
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
                  borderRadius: '12px',
                  border: isSelected ? `2px solid ${axisColor}` : '1px solid var(--card-border)',
                  background: isSelected ? 'var(--brand-soft)' : 'var(--card-bg)',
                  transition: 'border-color 0.12s ease, background-color 0.12s ease, transform 0.1s ease',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.68rem',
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
                    borderRadius: '7px',
                    background: isSelected ? axisColor : 'var(--card-bg)',
                    color: isSelected ? '#FFFFFF' : 'var(--quiet)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  {idx + 1}
                </span>
                <div style={{ position: 'relative', zIndex: 1, pointerEvents: 'none', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.35rem 0.75rem',
                    }}
                  >
                    <strong style={{ fontSize: labelFont, color: 'var(--ink-strong)' }}>
                      <GlossaryText text={labelText} locale={locale} onSelectTerm={setActiveTerm} />
                    </strong>
                    {choice.next_node_id && (
                      <span className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--accent-crimson)', whiteSpace: 'nowrap' }}>
                        {t.branchesDeeper}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: reasonFont, color: 'var(--quiet)', lineHeight: 1.45 }}>
                    <GlossaryText text={reasoningText} locale={locale} onSelectTerm={setActiveTerm} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Deck Action Footer: Back / Defer to Back of Deck / Manual Confirm */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.65rem',
            paddingTop: '0.65rem',
            borderTop: '1px solid var(--hair)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {canUndo && onUndo && (
              <button
                type="button"
                className="oa-btn oa-btn-secondary"
                style={{
                  padding: '0.5rem 0.9rem',
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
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
                style={{
                  padding: '0.5rem 0.95rem',
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB',
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : '#F59E0B',
                  color: isDark ? '#FCD34D' : '#92400E',
                  fontWeight: 600,
                }}
                onClick={handleDefer}
                title={
                  isIt
                    ? 'Sposta questa carta in fondo al mazzo e ripassala dopo tutte le altre (tasto S)'
                    : 'Send this card to the back of the deck to revisit at the end (key S)'
                }
              >
                <RotateCcw size={14} aria-hidden="true" />
                {isIt ? 'Rimanda in fondo' : 'Send to back'}
                <span style={{ fontSize: '0.7rem', opacity: 0.72 }}>[S]</span>
              </button>
            )}
          </div>

          {!instantAdvance ? (
            <button
              type="button"
              className="oa-btn oa-btn-primary"
              disabled={!selectedChoiceId}
              style={{ opacity: selectedChoiceId ? 1 : 0.45 }}
              onClick={() => selectedChoiceId && commitChoice(selectedChoiceId)}
            >
              {t.confirmBtn}
            </button>
          ) : (
            <span className="oa-hide-mobile" style={{ fontSize: '0.74rem', color: 'var(--quiet)' }}>
              {isIt ? `Tasti: 1–${node.choices.length} · S · ⌫` : `Keys: 1–${node.choices.length} · S · ⌫`}
            </span>
          )}
        </div>
      </article>

      {showUnderstand && (
        <div
          className="oa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={isIt ? 'Informazioni su questa domanda' : 'About this question'}
          onClick={() => setShowUnderstand(false)}
        >
          <div className="oa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.22rem', color: 'var(--ink-strong)' }}>
                  {isIt ? 'Capire questa domanda' : 'About this question'}
                </h3>
                <span style={{ fontSize: '0.82rem', color: axisColor, fontWeight: 600 }}>
                  {categoryName} · {tierLabel}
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

            <p style={{ margin: '0 0 12px', fontSize: '0.95rem', lineHeight: 1.5, color: 'var(--ink-strong)', fontWeight: 600 }}>
              {promptText}
            </p>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', lineHeight: 1.5, color: 'var(--quiet)' }}>
              {plainGuide}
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
                      borderRadius: '12px',
                      background: 'var(--card-soft)',
                      borderLeft: `3.5px solid ${axisColor}`,
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-strong)', marginBottom: '2px' }}>
                      {idx + 1}. {labelText}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', lineHeight: 1.45 }}>
                      {reasoningText}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'var(--card-soft)',
                color: 'var(--ink-strong)',
                borderTop: '1px solid var(--hair)',
                fontSize: '0.82rem',
                lineHeight: 1.48,
              }}
            >
              <strong style={{ color: 'var(--accent-em)' }}>
                {isIt ? 'Da ricordare: ' : 'Worth remembering: '}
              </strong>
              {isIt
                ? 'Non esiste una risposta giusta. Ogni scelta apre i rami successivi più pertinenti; puoi sempre rimandare una carta in fondo (S) o tornare indietro (Backspace).'
                : 'There is no right answer. Each choice shapes the follow-up branches ahead; you can send a card to the back (S) or step back (Backspace) at any time.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
