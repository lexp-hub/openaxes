import { BookOpen } from 'lucide-react';
import type { AnchorMatch } from '@/engine/dag/types';
import { computeReadingList } from '@/engine/math/projectionsExtended';
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface ReadingListPanelProps {
  rankedAnchors: readonly AnchorMatch[];
  limit?: number;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function ReadingListPanel({ rankedAnchors, limit = 4 }: ReadingListPanelProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  const entries = computeReadingList(rankedAnchors, limit);
  if (entries.length === 0) return null;

  return (
    <article
      className="oa-card"
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <BookOpen size={18} color="var(--accent-em)" aria-hidden="true" />
        <h3 className="oa-serif" style={{ margin: 0, fontSize: '21px', color: 'var(--ink-strong)' }}>
          {L(locale, 'Further reading', 'Letture consigliate', 'Polecane lektury')}
        </h3>
      </div>

      <div className="oa-grid-2" style={{ gap: '12px' }}>
        {entries.map((entry) => (
          <div
            key={entry.anchor.anchor_id}
            style={{
              display: 'flex',
              gap: '12px',
              padding: '13px 14px',
              borderRadius: '10px',
              background: 'var(--card-soft)',
              alignItems: 'flex-start',
            }}
          >
            <img
              src={`${BASE_PATH}/portraits/${entry.anchor.anchor_id}.jpg`}
              alt={entry.anchor.thinker_name}
              width={52}
              height={52}
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '10px',
                objectFit: 'cover',
                objectPosition: 'top center',
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
                <span className="oa-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand)' }}>
                  {Math.round(entry.confidenceScore)}%
                </span>
                <span
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--quiet)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {entry.anchor.label}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-strong)', margin: '2px 0 4px' }}>
                {entry.anchor.thinker_name}
              </div>
              <ul style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {entry.texts.map((txt) => (
                  <li key={txt} style={{ fontSize: '0.8rem', color: 'var(--quiet)', lineHeight: 1.4 }}>
                    {txt}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
