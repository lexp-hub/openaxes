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
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];

interface DeckCard {
  id: string;
  tag_en: string;
  tag_it: string;
  tag_pl: string;
  title_en: string;
  title_it: string;
  title_pl: string;
  desc_en: string;
  desc_it: string;
  desc_pl: string;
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

const TAG_MAP: Record<string, { en: string; it: string; pl: string }> = {
  econ_architecture: { en: 'Economics', it: 'Economia', pl: 'Ekonomia' },
  left_spectrum: { en: 'Ideologies', it: 'Ideologie', pl: 'Ideologie' },
  right_spectrum: { en: 'Ideologies', it: 'Ideologie', pl: 'Ideologie' },
  liberty_spectrum: { en: 'Ideologies', it: 'Ideologie', pl: 'Ideologie' },
  democracy_design: { en: 'Democracy & State', it: 'Democrazia e Stato', pl: 'Demokracja i państwo' },
  europe_identity: { en: 'Geopolitics & Europe', it: 'Geopolitica ed Europa', pl: 'Geopolityka i Europa' },
  cultural_spectrum: { en: 'Ethics & Culture', it: 'Etica e Cultura', pl: 'Etyka i kultura' },
  unorthodox_econ_minigame: { en: 'Economics', it: 'Economia', pl: 'Ekonomia' },
  moral_ethics: { en: 'Ethics & Culture', it: 'Etica e Cultura', pl: 'Etyka i kultura' },
};

const TEST_PL_DESC: Record<string, { title: string; desc: string }> = {
  econ_architecture: { title: 'Architektura ekonomiczna', desc: 'Mapuje sposób organizacji własności, kredytu, cen i władzy w miejscu pracy.' },
  left_spectrum: { title: 'Nurty lewicowe i socjalistyczne', desc: 'Rozróżnia socjaldemokrację, komunizm rad, anarchosyndykalizm i nurty postlewicowe.' },
  right_spectrum: { title: 'Nurty prawicowe i konserwatywne', desc: 'Pokazuje różnice między liberalnym konserwatyzmem, tradycjonalizmem i dystrybucjonizmem.' },
  liberty_spectrum: { title: 'Nurty wolnościowe i antyautorytarne', desc: 'Bada mutualizm, egoizm, komunalizm, wolnościowość obywatelską i anarchokapitalizm.' },
  democracy_design: { title: 'Projektowanie demokracji', desc: 'Porównuje referenda, parlamenty, losowanie, sądownictwo i federalizm.' },
  europe_identity: { title: 'Integracja i suwerenność Europy', desc: 'Ocenia federację europejską, konfederację narodów i unię społeczną.' },
  cultural_spectrum: { title: 'Kultura, tożsamość i wolności', desc: 'Mierzy podejście do wolności słowa, autonomii, świeckości i ciągłości kulturowej.' },
  unorthodox_econ_minigame: { title: 'Arena nieortodoksyjnych ekonomii', desc: 'Porównuje georgizm, Freiwirtschaft, dystrybucjonizm, mutualizm i planowanie cybernetyczne.' },
  moral_ethics: { title: 'Fundamenty moralne i etyka', desc: 'Określa etyczny kompas między konsekwencjalizmem, obowiązkiem, cnotą i lojalnością.' },
};

function DeckIcon({ icon, color }: { icon: string; color: string }) {
  const props = { size: 20, color, strokeWidth: 2, 'aria-hidden': true as const };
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
  const startSession = useOpenAxesStore((s) => s.startSession);

  const deck: DeckCard[] = useMemo(() => {
    const items: DeckCard[] = [
      {
        id: 'openaxes_core',
        tag_en: 'Main Test',
        tag_it: 'Test principale',
        tag_pl: 'Test główny',
        title_en: 'OpenAxes',
        title_it: 'OpenAxes',
        title_pl: 'OpenAxes',
        desc_en: 'Six axes, branching follow-ups, reasoning tree, and full profile.',
        desc_it: 'Sei assi, approfondimenti ramificati, albero delle scelte e profilo completo.',
        desc_pl: 'Sześć osi, pytania pogłębiające, drzewo rozumowania i pełny profil.',
        accent: '#234739',
        icon: 'compass',
        kind: 'openaxes',
        counts: { bodhi: 30, irminsul: 72, yggdrasil: 135 },
      },
      {
        id: 'oa_openvalues',
        tag_en: 'Democracy & State',
        tag_it: 'Democrazia e Stato',
        tag_pl: 'Demokracja i państwo',
        title_en: 'OpenValues',
        title_it: 'OpenValues',
        title_pl: 'OpenValues',
        desc_en: 'Short decision tree mapping 36 outcomes, 8 emblems, and your matching form of government.',
        desc_it: 'Albero decisionale rapido con 36 esiti, 8 emblemi e forma di governo più affine.',
        desc_pl: 'Krótkie drzewo decyzyjne z 36 wynikami, 8 emblematami i najbliższą formą rządu.',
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
        tag_pl: TAG_MAP[id]?.pl ?? 'Archiwum',
        title_en: t.title_en,
        title_it: t.title_it,
        title_pl: TEST_PL_DESC[id]?.title ?? t.title_en,
        desc_en: t.desc_en,
        desc_it: t.desc_it,
        desc_pl: TEST_PL_DESC[id]?.desc ?? t.desc_en,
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
        <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)' }}>
          {L(locale, 'Browse other tests.', 'Esplora gli altri test.', 'Przeglądaj inne testy.')}
        </h2>

        <Link href="/tests" className="oa-btn oa-btn-secondary" style={{ fontSize: '13.5px', padding: '9px 16px' }}>
          {L(locale, 'Open full Archive →', 'Apri Archivio completo →', 'Otwórz pełne Archiwum →')}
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
          aria-label={L(locale, 'Previous card', 'Scheda precedente', 'Poprzednia karta')}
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
            maxWidth: '500px',
            minWidth: 0,
            height: '286px',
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
                    borderRadius: '18px',
                    background: isFront ? 'var(--card-bg)' : 'var(--card-soft)',
                    border: '1px solid var(--card-border)',
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    gap: '14px',
                    overflow: 'hidden',
                    cursor: isFront ? 'grab' : 'pointer',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                      <span
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '11px',
                          background: 'var(--card-soft)',
                          border: '1px solid var(--card-border)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <DeckIcon icon={card.icon} color={card.accent} />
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
                            marginBottom: '4px',
                          }}
                        >
                          {L(locale, card.tag_en, card.tag_it, card.tag_pl).toUpperCase()}
                        </span>
                        <h3 style={{ margin: 0, fontFamily: 'var(--sans)', fontWeight: 700, fontSize: '18px', lineHeight: 1.2, letterSpacing: '-0.015em', color: 'var(--ink-strong)' }}>
                          {L(locale, card.title_en, card.title_it, card.title_pl)}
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
                      {String(cardIdx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')} · {L(locale, 'Curated', 'Selezione', 'Wybrane')}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: '13.5px',
                      color: 'var(--quiet)',
                      lineHeight: 1.48,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {L(locale, card.desc_en, card.desc_it, card.desc_pl)}
                  </p>

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--hair)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                      {card.kind === 'values'
                        ? L(locale, '4 branching steps', '4 bivi rapidi', '4 krótkie kroki')
                        : L(
                            locale,
                            `3 lengths · up to ${card.counts.yggdrasil} Q`,
                            `3 durate · fino a ${card.counts.yggdrasil} dom.`,
                            `3 długości · do ${card.counts.yggdrasil} pyt.`
                          )}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLaunch(card, card.kind === 'values' ? 'bodhi' : 'irminsul')}
                      className="oa-btn oa-btn-primary"
                      style={{
                        padding: '9px 18px',
                        fontSize: '13.5px',
                        fontWeight: 700,
                      }}
                    >
                      {card.kind === 'values'
                        ? L(locale, 'Start OpenValues →', 'Avvia OpenValues →', 'Uruchom OpenValues →')
                        : L(locale, 'Start test →', 'Avvia test →', 'Rozpocznij test →')}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>

        <button
          type="button"
          className="oa-deck-arrow"
          onClick={goNext}
          aria-label={L(locale, 'Next card', 'Scheda successiva', 'Następna karta')}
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
            aria-label={`${L(locale, 'Go to', 'Vai a', 'Przejdź do')} ${L(locale, card.title_en, card.title_it, card.title_pl)}`}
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
