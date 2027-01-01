import { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import type { TheoreticalAnchor } from '@/engine/dag/types';
import { rankTheoreticalAnchors } from '@/engine/math/projection';
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const HERO_POSITIONS = new Float64Array([78, -74, 72, 28, 66, 74]);
const HERO_DOUBT = new Float64Array([14, 18, 16, 26, 20, 14]);
const HERO_RANKED = rankTheoreticalAnchors(HERO_POSITIONS, HERO_DOUBT, ANCHORS);

type SlideFormat = 'compact' | 'horizontal';
const SLIDES: SlideFormat[] = ['horizontal', 'compact'];

/**
 * Real swipable Hero preview stage rendering the actual exported OpenAxes
 * posters (Compact 900×1350 and Full 1600×1280) with drag/swipe, arrows,
 * pagination dots, and a direct segmented switcher pill.
 */
export function HeroPosterDeck() {
  const locale = useLocaleStore((s) => s.locale);
  const [idx, setIdx] = useState(0);
  const [dragX, setDragX] = useState(0);
  const dragStartRef = useRef<number | null>(null);
  const format = SLIDES[idx]!;

  const goTo = (next: number) => {
    setIdx((next + SLIDES.length) % SLIDES.length);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current === null) return;
    setDragX(e.clientX - dragStartRef.current);
  };

  const onPointerUp = () => {
    if (dragStartRef.current === null) return;
    if (dragX < -50) goTo(idx + 1);
    else if (dragX > 50) goTo(idx - 1);
    dragStartRef.current = null;
    setDragX(0);
  };

  return (
    <div
      className="oa-hero-stagger oa-d3"
      style={{
        background: 'var(--card-soft)',
        border: '1px solid var(--card-border)',
        borderRadius: '22px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Top Bar: Compact | Full Switcher + Sample Link */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <div
          role="tablist"
          aria-label={L(locale, 'Preview format', 'Formato anteprima', 'Format podglądu')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            padding: '3px',
            borderRadius: '999px',
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
          }}
        >
          {(
            [
              ['horizontal', L(locale, 'Full', 'Completo', 'Pełny')],
              ['compact', L(locale, 'Compact', 'Compatto', 'Kompaktowy')],
            ] as const
          ).map(([key, label], sIdx) => {
            const active = format === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIdx(sIdx)}
                style={{
                  border: 'none',
                  borderRadius: '999px',
                  padding: '5px 12px',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 500,
                  background: active ? 'var(--btn-primary-bg)' : 'transparent',
                  color: active ? 'var(--btn-primary-fg)' : 'var(--quiet)',
                  cursor: 'pointer',
                  transition: 'background-color 0.14s ease, color 0.14s ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <Link
          href="/results?demo=1"
          style={{
            fontSize: '12.5px',
            fontWeight: 600,
            color: 'var(--accent-em)',
          }}
        >
          {L(locale, 'View sample →', 'Vedi esempio →', 'Zobacz przykład →')}
        </Link>
      </div>

      {/* Swipable Real Poster Stage */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '280px',
          touchAction: 'pan-y',
          cursor: 'grab',
          userSelect: 'none',
          overflow: 'hidden',
          borderRadius: '14px',
        }}
      >
        <div
          key={format}
          style={{
            width: '100%',
            maxWidth: format === 'compact' ? '330px' : '100%',
            transform: `translate3d(${dragX}px, 0, 0)`,
            transition: dragStartRef.current === null ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            pointerEvents: 'none',
          }}
        >
          <ShareResultCard
            modeLabel="Sample"
            positions={HERO_POSITIONS}
            doubt={HERO_DOUBT}
            rankedAnchors={HERO_RANKED}
            graftCount={1}
            defaultFormat={format}
            previewOnly
          />
        </div>
      </div>

      {/* Subtle Bottom Navigation: Prev / Dots / Next */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
        }}
      >
        <button
          type="button"
          onClick={() => goTo(idx - 1)}
          aria-label={L(locale, 'Previous preview', 'Anteprima precedente', 'Poprzedni podgląd')}
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '999px',
            border: '1px solid var(--card-border)',
            background: 'var(--card-bg)',
            color: 'var(--ink-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </button>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          {SLIDES.map((sKey, sIdx) => {
            const active = sIdx === idx;
            return (
              <button
                key={sKey}
                type="button"
                onClick={() => setIdx(sIdx)}
                aria-label={
                  sKey === 'compact'
                    ? L(locale, 'Compact preview', 'Anteprima compatta', 'Podgląd kompaktowy')
                    : L(locale, 'Full preview', 'Anteprima completa', 'Pełny podgląd')
                }
                aria-current={active ? 'true' : undefined}
                style={{
                  width: active ? '18px' : '7px',
                  height: '7px',
                  padding: 0,
                  border: 'none',
                  borderRadius: '999px',
                  background: active ? 'var(--accent-em)' : 'var(--hair-strong)',
                  cursor: 'pointer',
                  transition: 'width 0.18s ease, background-color 0.18s ease',
                }}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goTo(idx + 1)}
          aria-label={L(locale, 'Next preview', 'Anteprima successiva', 'Następny podgląd')}
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '999px',
            border: '1px solid var(--card-border)',
            background: 'var(--card-bg)',
            color: 'var(--ink-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
