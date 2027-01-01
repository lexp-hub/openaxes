import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, HelpCircle, RotateCcw, X } from 'lucide-react';
import { AXIS_COLORS, AXIS_PLAIN_GUIDE, AxisIcon } from '@/components/icons/AxisIcon';
import { GlossaryText, GlossaryTooltip } from '@/components/questionnaire/GlossaryText';
import type { GlossaryEntry } from '@/data/glossary/terms';
import type { QuestionNode, SubjectiveConfidence } from '@/engine/dag/types';
import nodesItRaw from '@/i18n/nodes_it.json';
import nodesPlRaw from '@/i18n/nodes_pl.json';
import { AXIS_IT, AXIS_PL, L } from '@/i18n/translations';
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
const NODES_PL = nodesPlRaw as Record<string, NodeTranslation>;

const AXIS_PLAIN_GUIDE_PL: Record<string, string> = {
  Sovereignty: 'Pytanie dotyczy tego, kto ma ostateczne prawo podejmowania decyzji: instytucje centralne czy wspólnoty lokalne.',
  Economy: 'Pytanie dotyczy organizacji zasobów, własności i wymiany: dobra wspólne, spółdzielnie czy wolne rynki.',
  Culture: 'Pytanie dotyczy równowagi między wspólnymi tradycjami a pluralizmem i wolnością osobistą.',
  Progress: 'Pytanie dotyczy tempa wdrażania nowych technologii (AI, biotech, energia) wobec ostrożności.',
  Ecology: 'Pytanie dotyczy relacji między wzrostem przemysłowym a granicami ekologicznymi planety.',
  Justice: 'Pytanie dotyczy celu systemu prawnego: kary i odstraszania czy mediacji i naprawy szkody.',
};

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
  const isPl = locale === 'pl';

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

  const locNode = isIt ? NODES_IT[node.node_id] : isPl ? NODES_PL[node.node_id] : undefined;
  const categoryName = isIt ? AXIS_IT[node.category].name : isPl ? AXIS_PL[node.category].name : node.category;
  const axisColor = AXIS_COLORS[node.category] ?? '#2D6F5B';
  const plainGuide = isIt
    ? AXIS_PLAIN_GUIDE[node.category].it
    : isPl
    ? AXIS_PLAIN_GUIDE_PL[node.category] ?? AXIS_PLAIN_GUIDE[node.category].en
    : AXIS_PLAIN_GUIDE[node.category].en;
  const promptText = locNode?.prompt ?? node.prompt;
  const contextText = locNode?.epistemic_context ?? node.epistemic_context;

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
        className={`oa-card oa-quiz-card oa-card-enter${isDeferring ? ' oa-card-deferring' : ''}`}
        style={{
          background: 'var(--card-bg)',
          border: isDeferredReview ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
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
        <h2 className="oa-quiz-prompt">
          <GlossaryText text={promptText} locale={locale} onSelectTerm={setActiveTerm} />
        </h2>

        {/* 3. Understand trigger directly beneath the question */}
        <div style={{ marginTop: '-4px' }}>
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
            {L(locale, 'Understand', 'Capisci', 'Wyjaśnij')}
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
            const locChoice = locNode?.choices?.[choice.choice_id];
            const labelText = locChoice?.label ?? choice.label;
            const reasoningText = locChoice?.reasoning ?? choice.reasoning;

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
                <div style={{ position: 'relative', zIndex: 1, pointerEvents: 'none', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.18rem' }}>
                  <strong className="oa-quiz-opt-title">
                    <GlossaryText text={labelText} locale={locale} onSelectTerm={setActiveTerm} />
                  </strong>
                  <span className="oa-quiz-opt-desc">
                    <GlossaryText text={reasoningText} locale={locale} onSelectTerm={setActiveTerm} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* 5. Subjective certainty selector right below the answer choices */}
        <div className="oa-quiz-sure">
          <span style={{ color: 'var(--ink-strong)', fontWeight: 600 }}>
            {L(locale, 'How sure are you?', 'Quanto sei sicuro?', 'Jak bardzo jesteś pewien?')}
          </span>
          <div style={{ display: 'inline-flex', gap: '6px' }} role="group" aria-label={L(locale, 'Subjective certainty', 'Sicurezza soggettiva', 'Pewność odpowiedzi')}>
            {(
              [
                [1, L(locale, 'Low', 'Poco', 'Słabo')],
                [2, L(locale, 'Medium', 'Media', 'Średnio')],
                [3, L(locale, 'High', 'Alta', 'Bardzo')],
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
                    padding: '5px 12px',
                    borderRadius: '999px',
                    fontSize: '0.82rem',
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

        {/* 6. Minimal footer actions (only shown when Back or Skip is available) */}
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
                {L(locale, 'Back', 'Indietro', 'Wstecz')}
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
                {L(locale, 'Skip', 'Rimanda', 'Pomiń')}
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
          aria-label={L(locale, 'Understand this question', 'Capisci questa domanda', 'Wyjaśnienie pytania')}
          onClick={() => setShowUnderstand(false)}
        >
          <div className="oa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.18rem', color: 'var(--ink-strong)' }}>
                  {L(locale, 'Understand this question', 'Capisci questa domanda', 'Wyjaśnienie pytania')}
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
                aria-label={L(locale, 'Close', 'Chiudi', 'Zamknij')}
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: 0 }}>
              {node.choices.map((choice, idx) => {
                const locChoice = locNode?.choices?.[choice.choice_id];
                const labelText = locChoice?.label ?? choice.label;
                const reasoningText = locChoice?.reasoning ?? choice.reasoning;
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
          </div>
        </div>
      )}
    </>
  );
}
