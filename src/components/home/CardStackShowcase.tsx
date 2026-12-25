import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Crown,
  Flag,
  Flame,
  Globe,
  Landmark,
  Scale,
  Shield,
  Users,
} from 'lucide-react';
import catalogData from '@/data/catalog/tests.json';
import { getQuestionsForLengthMode } from '@/engine/catalog/runner';
import type { CatalogLengthMode, CatalogTestDef } from '@/engine/catalog/types';
import { useOpenAxesStore } from '@/engine/state/store';
import { useLocaleStore } from '@/i18n/useLocale';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];

interface DeckCard {
  id: string;
  tag_en: string;
  tag_it: string;
  title_en: string;
  title_it: string;
  desc_en: string;
  desc_it: string;
  accent: string;
  icon: string;
  kind: 'openaxes' | 'values' | 'catalog';
  counts: Record<CatalogLengthMode, number>;
}

const FEATURED_IDS = [
  'econ_architecture',
  'left_spectrum',
  'right_spectrum',
  'liberty_spectrum',
  'democracy_design',
  'europe_identity',
  'cultural_spectrum',
  'unorthodox_econ_minigame',
  'moral_ethics',
];

const TAG_MAP: Record<string, { en: string; it: string }> = {
  econ_architecture: { en: 'Economics', it: 'Economia' },
  left_spectrum: { en: 'Ideologies', it: 'Ideologie' },
  right_spectrum: { en: 'Ideologies', it: 'Ideologie' },
  liberty_spectrum: { en: 'Ideologies', it: 'Ideologie' },
  democracy_design: { en: 'Democracy & State', it: 'Democrazia e Stato' },
  europe_identity: { en: 'Geopolitics & Europe', it: 'Geopolitica ed Europa' },
  cultural_spectrum: { en: 'Ethics & Culture', it: 'Etica e Cultura' },
  unorthodox_econ_minigame: { en: 'Economics', it: 'Economia' },
  moral_ethics: { en: 'Ethics & Culture', it: 'Etica e Cultura' },
};

const LENGTH_MODES: { key: CatalogLengthMode; label: string; en: string; it: string }[] = [
  { key: 'bodhi', label: 'Bodhi', en: 'Short', it: 'Breve' },
  { key: 'irminsul', label: 'Irminsul', en: 'Standard', it: 'Standard' },
  { key: 'yggdrasil', label: 'Yggdrasil', en: 'Deep', it: 'Lungo' },
];

function DeckIcon({ icon }: { icon: string }) {
  const props = { size: 25, color: '#FFFFFF', strokeWidth: 2.1, 'aria-hidden': true as const };
  switch (icon) {
    case 'coins':
      return <Coins {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'landmark':
      return <Landmark {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'scale':
      return <Scale {...props} />;
    case 'globe':
      return <Globe {...props} />;
    default:
      return <Compass {...props} />;
  }
}

/**
 * Interactive card-stack showcase carousel (inspired by card decks / mobile app
 * switchers). Drag/swipe left or right, click a card behind the front card,
 * or use the arrow buttons to cycle through OpenAxes and curated Archive tests.
 */
export function CardStackShowcase() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const startSession = useOpenAxesStore((s) => s.startSession);

  const deck: DeckCard[] = useMemo(() => {
    const items: DeckCard[] = [
      {
        id: 'openaxes_core',
        tag_en: 'Main Diagnostic',
        tag_it: 'Percorso Principale',
        title_en: 'OpenAxes',
        title_it: 'OpenAxes',
        desc_en: 'Six axes, branching follow-ups, revision grafts, reasoning tree, and full profile.',
        desc_it: 'Sei assi, domande ramificate, innesti di revisione, albero navigabile e profilo completo.',
        accent: '#1D4B3B',
        icon: 'compass',
        kind: 'openaxes',
        counts: { bodhi: 30, irminsul: 72, yggdrasil: 135 },
      },
      {
        id: 'oa_openvalues',
        tag_en: 'Democracy & State',
        tag_it: 'Democrazia e Stato',
        title_en: 'OpenValues',
        title_it: 'OpenValues',
        desc_en: 'Short decision tree mapping 36 outcomes, 8 emblems, and your matching form of government.',
        desc_it: 'Albero decisionale rapido con 36 esiti, 8 emblemi e forma di governo più affine.',
        accent: '#0F766E',
        icon: 'shield',
        kind: 'values',
        counts: { bodhi: 4, irminsul: 4, yggdrasil: 4 },
      },
    ];

    for (const id of FEATURED_IDS) {
      const t = STANDALONE_TESTS.find((x) => x.id === id);
      if (!t) continue;
      items.push({
        id: t.id,
        tag_en: TAG_MAP[id]?.en ?? 'Archive',
        tag_it: TAG_MAP[id]?.it ?? 'Archivio',
        title_en: t.title_en,
        title_it: t.title_it,
        desc_en: t.desc_en,
        desc_it: t.desc_it,
        accent: t.accent,
        icon: t.icon,
        kind: 'catalog',
        counts: {
          bodhi: getQuestionsForLengthMode(t, 'bodhi').length,
          irminsul: getQuestionsForLengthMode(t, 'irminsul').length,
          yggdrasil: getQuestionsForLengthMode(t, 'yggdrasil').length,
        },
      });
    }
    return items;
  }, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const isDraggingRef = useRef(false);

  const total = deck.length;
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);

  const handleLaunch = (card: DeckCard, mode: CatalogLengthMode) => {
    if (card.kind === 'openaxes') {
      startSession(mode);
      void router.push('/evaluate');
    } else if (card.kind === 'values') {
      void router.push('/values');
    } else {
      void router.push(`/play?id=${card.id}&mode=${mode}`);
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    // Never hijack clicks on inner buttons or links
    if (target?.closest('button, a')) return;
    dragStartX.current = e.clientX;
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || dragStartX.current === null) return;
    setDragOffset(e.clientX - dragStartX.current);
  };

  const onPointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (dragOffset < -65) {
      goNext();
    } else if (dragOffset > 65) {
      goPrev();
    }
    setDragOffset(0);
    dragStartX.current = null;
  };

  const visibleOffsets = [0, 1, 2, 3];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '12px',
        }}
      >
        <div>
          <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 40px)' }}>
            {isIt ? 'Scorri i ' : 'Browse the '}
            <em>{isIt ? 'test' : 'deck'}</em>.
          </h2>
          <p className="oa-muted" style={{ margin: '4px 0 0', fontSize: '15px' }}>
            {isIt
              ? 'Trascina la scheda a destra o sinistra per esplorare OpenAxes e le categorie dell’Archivio.'
              : 'Swipe or drag the deck to browse OpenAxes and tests from the Archive.'}
          </p>
        </div>

        <Link href="/tests" className="oa-btn oa-btn-secondary" style={{ fontSize: '13.5px', padding: '9px 16px' }}>
          {isIt ? 'Apri Archivio completo →' : 'Open full Archive →'}
        </Link>
      </div>

      {/* Stacked Deck Stage */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          userSelect: 'none',
          overflowX: 'clip',
          padding: '10px 0 42px',
        }}
      >
        <button
          type="button"
          className="oa-deck-arrow"
          onClick={goPrev}
          aria-label={isIt ? 'Scheda precedente' : 'Previous card'}
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '999px',
            border: '1px solid var(--card-border)',
            background: 'var(--card-bg)',
            color: 'var(--ink-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <ChevronLeft size={20} />
        </button>

        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '520px',
            minWidth: 0,
            height: '304px',
            touchAction: 'pan-y',
          }}
        >
          {visibleOffsets
            .slice()
            .reverse()
            .map((offset) => {
              const cardIdx = (activeIndex + offset) % total;
              const card = deck[cardIdx]!;
              const isFront = offset === 0;
              const translateX = isFront ? dragOffset : 0;
              const translateY = offset * 12;
              const scale = 1 - offset * 0.045;
              const rotate = isFront ? dragOffset * 0.015 : 0;
              const opacity = offset === 3 ? 0.4 : 1 - offset * 0.16;

              return (
                <div
                  key={card.id}
                  onPointerDown={isFront ? onPointerDown : undefined}
                  onPointerMove={isFront ? onPointerMove : undefined}
                  onPointerUp={isFront ? onPointerUp : undefined}
                  onPointerCancel={isFront ? onPointerUp : undefined}
                  onClick={!isFront ? () => setActiveIndex(cardIdx) : undefined}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 10 - offset,
                    transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale}) rotate(${rotate}deg)`,
                    transition:
                      isFront && isDraggingRef.current
                        ? 'none'
                        : 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease',
                    opacity,
                    borderRadius: '20px',
                    background: isFront ? 'var(--card-bg)' : 'var(--card-soft)',
                    border: '1px solid var(--card-border)',
                    borderTop: isFront ? `3.5px solid ${card.accent}` : '1px solid var(--card-border)',
                    padding: '24px 26px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    gap: '16px',
                    overflow: 'hidden',
                    cursor: isFront ? 'grab' : 'pointer',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                      <span
                        style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '14px',
                          background: card.accent,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <DeckIcon icon={card.icon} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <span
                          className="oa-mono"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: 'var(--card-soft)',
                            border: '1px solid var(--card-border)',
                            fontSize: '10px',
                            fontWeight: 700,
                            color: 'var(--quiet)',
                            letterSpacing: '0.05em',
                            marginBottom: '5px',
                          }}
                        >
                          {(isIt ? card.tag_it : card.tag_en).toUpperCase()}
                        </span>
                        <h3 style={{ margin: 0, fontFamily: 'var(--sans)', fontWeight: 700, fontSize: '21.5px', lineHeight: 1.18, letterSpacing: '-0.02em', color: 'var(--ink-strong)' }}>
                          {isIt ? card.title_it : card.title_en}
                        </h3>
                      </div>
                    </div>

                    <span
                      className="oa-mono"
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: 'var(--quiet)',
                        background: 'var(--card-soft)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '999px',
                        padding: '3px 9px',
                        flexShrink: 0,
                      }}
                    >
                      {String(cardIdx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: '14.5px',
                      color: 'var(--quiet)',
                      lineHeight: 1.52,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {isIt ? card.desc_it : card.desc_en}
                  </p>

                  {card.kind === 'values' ? (
                    <button
                      type="button"
                      onClick={() => handleLaunch(card, 'bodhi')}
                      className="oa-btn oa-btn-primary"
                      style={{
                        width: '100%',
                        marginTop: 'auto',
                        background: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                        border: '1px solid var(--btn-primary-bg)',
                        fontWeight: 700,
                        padding: '12px 18px',
                        fontSize: '14.5px',
                      }}
                    >
                      {isIt ? 'Avvia OpenValues →' : 'Start OpenValues →'}
                    </button>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: 'auto' }}>
                      {LENGTH_MODES.map((m, mIdx) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => handleLaunch(card, m.key)}
                          style={{
                            padding: '10px 8px',
                            borderRadius: '12px',
                            border: mIdx === 1 ? '1px solid var(--btn-primary-bg)' : '1px solid var(--card-border)',
                            background: mIdx === 1 ? 'var(--btn-primary-bg)' : 'var(--card-soft)',
                            color: mIdx === 1 ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            lineHeight: 1.25,
                            fontWeight: 700,
                            fontSize: '13px',
                            transition: 'transform 0.14s ease, border-color 0.14s ease',
                          }}
                        >
                          <span>{m.label}</span>
                          <span style={{ fontSize: '11px', fontWeight: 500, opacity: 0.84 }}>
                            {isIt ? m.it : m.en} · {card.counts[m.key]}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        <button
          type="button"
          className="oa-deck-arrow"
          onClick={goNext}
          aria-label={isIt ? 'Scheda successiva' : 'Next card'}
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '999px',
            border: '1px solid var(--card-border)',
            background: 'var(--card-bg)',
            color: 'var(--ink-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Dot Indicator */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '7px', paddingTop: '8px' }}>
        {deck.map((card, i) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setActiveIndex(i)}
            aria-label={`${isIt ? 'Vai a' : 'Go to'} ${isIt ? card.title_it : card.title_en}`}
            style={{
              width: i === activeIndex ? '26px' : '9px',
              height: '9px',
              borderRadius: '999px',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              background: i === activeIndex ? 'var(--accent-em)' : 'var(--hair-strong)',
              transition: 'width 0.2s ease, background 0.2s ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}
