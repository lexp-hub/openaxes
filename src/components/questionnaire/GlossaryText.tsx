import type { ReactNode } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { GlossaryEntry, findGlossaryTerms, getGlossaryExplanation } from '@/data/glossary/terms';
import type { AxisName } from '@/engine/dag/types';
import { AXIS_IT, AXIS_PL, L } from '@/i18n/translations';
import type { Locale } from '@/i18n/useLocale';

interface GlossaryTextProps {
  text: string;
  locale: Locale;
  onSelectTerm: (entry: GlossaryEntry) => void;
}

/**
 * Renders `text` with clickable dotted-underline glossary hints for recurring
 * political, economic, and philosophical terms. Tapping any term calls
 * `onSelectTerm` without triggering outer option-card clicks.
 */
export function GlossaryText({ text, locale, onSelectTerm }: GlossaryTextProps) {
  const matches = findGlossaryTerms(text, locale);
  if (matches.length === 0) return <>{text}</>;

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const m of matches) {
    if (m.start > cursor) {
      nodes.push(text.slice(cursor, m.start));
    }
    nodes.push(
      <button
        key={`${m.entry.id}-${m.start}`}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelectTerm(m.entry);
        }}
        title={locale === 'it' ? `Cosa significa “${m.entry.term_it}”?` : `What does “${m.entry.term_en}” mean?`}
        style={{
          pointerEvents: 'auto',
          position: 'relative',
          zIndex: 2,
          display: 'inline',
          padding: 0,
          margin: 0,
          border: 'none',
          background: 'transparent',
          color: 'inherit',
          font: 'inherit',
          fontWeight: 'inherit',
          lineHeight: 'inherit',
          textAlign: 'inherit',
          borderBottom: '1.5px dotted var(--accent-em)',
          cursor: 'help',
        }}
      >
        {m.matchedText}
      </button>
    );
    cursor = m.end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return <>{nodes}</>;
}

/** Dismissible inline definition banner displayed when a user taps a glossary term. */
export function GlossaryTooltip({
  entry,
  locale,
  axis,
  onClose,
}: {
  entry: GlossaryEntry;
  locale: Locale;
  axis?: AxisName;
  onClose: () => void;
}) {
  const isIt = locale === 'it';
  const { text, contextual } = getGlossaryExplanation(entry, locale, axis);
  const axisLabel = axis ? (isIt ? AXIS_IT[axis].name : locale === 'pl' ? AXIS_PL[axis].name : axis) : null;
  return (
    <div
      role="status"
      style={{
        padding: '0.8rem 1rem',
        borderRadius: '10px',
        background: 'var(--brand-soft)',
        border: '1px solid var(--accent-em)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '10px',
        fontSize: '0.88rem',
        color: 'var(--ink-strong)',
        animation: 'oa-fade-in 0.16s ease both',
      }}
    >
      <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', lineHeight: 1.48 }}>
        <HelpCircle size={16} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--accent-em)' }} aria-hidden="true" />
        <div>
          <strong style={{ display: 'inline', marginRight: '6px', color: 'var(--accent-em)' }}>
            {isIt ? entry.term_it : entry.term_en}
            {contextual && axisLabel ? ` · ${axisLabel}` : ''}:
          </strong>
          <span>{text}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={L(locale, 'Close definition', 'Chiudi definizione', 'Zamknij definicję')}
        style={{
          border: 'none',
          background: 'transparent',
          color: 'var(--accent-em)',
          padding: '2px',
          display: 'inline-flex',
          flexShrink: 0,
        }}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
