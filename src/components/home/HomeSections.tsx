import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronDown,
  Compass,
  GitBranch,
  Globe,
  Landmark,
  Share2,
} from 'lucide-react';
import { CoreValueBadge } from '@/components/icons/CoreValueIcon';
import { SpectrumBadge } from '@/components/icons/SubAxisIcon';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import coreValuesData from '@/data/values/core_values.json';
import type {
  CoreValueDef,
  SpectrumFamilyId,
} from '@/engine/math/projectionsExtended';
import { useThemeStore } from '@/engine/state/useTheme';
import { L, UI_COPY } from '@/i18n/translations';
import { CORE_VALUE_PL, SPECTRUM_PL } from '@/i18n/pl_labels';
import { useLocaleStore } from '@/i18n/useLocale';

const CORE_VALUES = coreValuesData as CoreValueDef[];

const UNIQUE_FEATURES = [
  {
    Icon: GitBranch,
    title_en: 'Reasoning Tree',
    title_it: 'Albero delle scelte',
    title_pl: 'Drzewo wyborów',
    desc_en: 'Every answer opens a tailored follow-up.',
    desc_it: 'Ogni risposta apre un bivio mirato.',
    desc_pl: 'Każda odpowiedź otwiera trafne rozwinięcie.',
  },
  {
    Icon: Compass,
    title_en: 'Position + Certainty',
    title_it: 'Posizione + Certezza',
    title_pl: 'Pozycja + Pewność',
    desc_en: 'Measures direction and coherence separately.',
    desc_it: 'Misura direzione e coerenza separatamente.',
    desc_pl: 'Mierzy kierunek i spójność osobno.',
  },
  {
    Icon: Landmark,
    title_en: '48 Governments',
    title_it: '48 Forme di Governo',
    title_pl: '48 form ustrojowych',
    desc_en: 'Grouped into 8 clear institutional types.',
    desc_it: 'Divise in 8 famiglie istituzionali.',
    desc_pl: 'Podzielonych na 8 jasnych typów.',
  },
  {
    Icon: BookOpen,
    title_en: '130 Thinkers',
    title_it: '130 Pensatori',
    title_pl: '130 myślicieli',
    desc_en: 'Mainstream to niche with primary books.',
    desc_it: 'Classici ed eterodossi con testi reali.',
    desc_pl: 'Od klasyków po nurty niszowe z lekturami.',
  },
  {
    Icon: Globe,
    title_en: '75 States',
    title_it: '75 Stati',
    title_pl: '75 państw',
    desc_en: 'Modern democracies and historical systems.',
    desc_it: 'Democrazie attuali e sistemi storici.',
    desc_pl: 'Współczesne demokracje i systemy historyczne.',
  },
  {
    Icon: Share2,
    title_en: 'Posters, ZIP & PDF',
    title_it: 'Poster, ZIP e PDF',
    title_pl: 'Plakaty, ZIP i PDF',
    desc_en: 'Ready-to-share cards and full dossier.',
    desc_it: 'Schede social, carosello e report PDF.',
    desc_pl: 'Gotowe karty social, karuzela i raport PDF.',
  },
];

export function HomePortraitSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      className="oa-home-sec"
      style={{ padding: '52px 0 56px', borderTop: '1px solid var(--hair)' }}
    >
      <div style={{ marginBottom: '22px' }}>
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
        >
          {L(locale, 'What makes OpenAxes different.', 'Cosa rende diverso OpenAxes.', 'Co wyróżnia OpenAxes.')}
        </h2>
      </div>

      <div className="oa-portrait-grid">
        {UNIQUE_FEATURES.map((feat, idx) => {
          const Icon = feat.Icon;
          return (
            <div
              key={feat.title_en}
              className="oa-stagger-item"
              style={staggerStyle(idx, {
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                minWidth: 0,
              })}
            >
              <span
                className="oa-icon-pop"
                style={staggerStyle(idx, {
                  width: '32px',
                  height: '32px',
                  borderRadius: '9px',
                  background: 'var(--card-soft)',
                  border: '1px solid var(--card-border)',
                  color: 'var(--ink-strong)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '1px',
                })}
              >
                <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: '0 0 3px', fontSize: '16px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                  {L(locale, feat.title_en, feat.title_it, feat.title_pl)}
                </h3>
                <p className="oa-muted" style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.48 }}>
                  {L(locale, feat.desc_en, feat.desc_it, feat.desc_pl)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomeCoreValuesSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const [showAll, setShowAll] = useState(false);
  const { ref, state } = useInView<HTMLElement>();
  const visibleValues = showAll ? CORE_VALUES : CORE_VALUES.slice(0, 12);
  const remaining = Math.max(0, CORE_VALUES.length - 12);

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      id="values"
      className="oa-home-sec"
      style={{ padding: '56px 0 64px', borderTop: '1px solid var(--hair)', scrollMarginTop: '96px' }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '12px 28px',
          marginBottom: '22px',
        }}
      >
        <div style={{ maxWidth: '640px' }}>
          <h2
            className="oa-serif"
            style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
          >
            {L(locale, '30 core values mapped.', '30 valori fondamentali mappati.', '30 zmapowanych wartości.')}
          </h2>
        </div>

        <Link
          href="/results?demo=1"
          style={{
            fontSize: '14px',
            fontWeight: 700,
            color: 'var(--accent-em)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            whiteSpace: 'nowrap',
          }}
        >
          {L(locale, 'See sample dossier →', 'Vedi dossier di esempio →', 'Zobacz przykład →')}
        </Link>
      </div>

      {/* Single Unified Card Containing the 30 Core Values */}
      <div
        className="oa-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div
          className="oa-grid-3 oa-mobile-2col"
          style={{ gap: '10px' }}
        >
          {visibleValues.map((cv, idx) => (
            <div
              key={cv.id}
              className="oa-stagger-item"
              style={staggerStyle(idx % 6, {
                background: 'var(--card-soft)',
                padding: '12px 13px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '11px',
                minWidth: 0,
              })}
            >
              <CoreValueBadge id={cv.id} size={32} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    lineHeight: 1.24,
                    color: 'var(--ink-strong)',
                  }}
                >
                  {L(locale, cv.name_en, cv.name_it, CORE_VALUE_PL[cv.id]?.name ?? cv.name_en)}
                </div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    color: 'var(--quiet)',
                    lineHeight: 1.32,
                    marginTop: '2px',
                  }}
                >
                  {locale === 'it'
                    ? `${cv.neg_label_it} ↔ ${cv.pos_label_it}`
                    : locale === 'pl' && CORE_VALUE_PL[cv.id]
                    ? `${CORE_VALUE_PL[cv.id]!.neg} ↔ ${CORE_VALUE_PL[cv.id]!.pos}`
                    : `${cv.neg_label_en} ↔ ${cv.pos_label_en}`}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '2px' }}>
          <button
            type="button"
            className="oa-btn oa-btn-secondary"
            onClick={() => setShowAll((prev) => !prev)}
            aria-expanded={showAll}
            style={{ fontSize: '13px', padding: '8px 18px' }}
          >
            {showAll
              ? L(locale, 'Show fewer', 'Mostra meno', 'Pokaż mniej')
              : L(
                  locale,
                  `Show all ${CORE_VALUES.length} values (${remaining} more)`,
                  `Mostra tutti i ${CORE_VALUES.length} valori (altri ${remaining})`,
                  `Pokaż wszystkie ${CORE_VALUES.length} wartości (+${remaining})`
                )}
          </button>
        </div>
      </div>
    </section>
  );
}

export function HomeFaqSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const faq = UI_COPY[locale].faqSection;
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      id="faq"
      className="oa-home-sec"
      style={{ padding: '56px 0 64px', borderTop: '1px solid var(--hair)', scrollMarginTop: '96px' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '28px 40px',
          alignItems: 'start',
        }}
      >
        <div style={{ maxWidth: '380px' }}>
          <h2
            className="oa-serif"
            style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
          >
            {L(locale, 'Frequently asked questions.', 'Domande frequenti.', 'Często zadawane pytania.')}
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
          {faq.items.map((item, idx) => (
            <details
              key={item.q}
              className="oa-disclosure oa-stagger-item"
              style={staggerStyle(idx % 6)}
            >
              <summary className="oa-disclosure-summary">
                <span style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--ink-strong)', lineHeight: 1.35 }}>
                  {item.q}
                </span>
                <ChevronDown size={17} className="oa-disclosure-chevron" aria-hidden="true" />
              </summary>
              <div className="oa-disclosure-body">
                <p className="oa-muted" style={{ margin: '10px 0 0', fontSize: '0.92rem', lineHeight: 1.58 }}>
                  {item.a}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeHowItWorksBand() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].how;
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section ref={ref} data-reveal-group={state} className="oa-band-full-dark">
      <div className="oa-band-full-inner">
        <h2
          className="oa-serif"
          style={{ margin: '0 0 32px', fontSize: 'clamp(28px, 3.8vw, 44px)', lineHeight: 1.08, color: '#FFFFFF' }}
        >
          {locale === 'it' ? (
            <>
              Come funziona <em>OpenAxes</em>.
            </>
          ) : locale === 'pl' ? (
            <>
              Jak działa <em>OpenAxes</em>.
            </>
          ) : (
            <>
              How <em>OpenAxes</em> works.
            </>
          )}
        </h2>

        <div className="oa-grid-3" style={{ gap: '28px' }}>
          {t.steps.map((s, idx) => (
            <div
              key={s.n}
              className="oa-stagger-item"
              style={staggerStyle(idx)}
            >
              <div
                className="oa-line-draw"
                style={staggerStyle(idx, {
                  height: '1px',
                  background: 'rgba(184, 207, 194, 0.28)',
                  marginBottom: '18px',
                })}
                aria-hidden="true"
              />
              <span
                className="oa-mono"
                style={{ fontSize: '12px', fontWeight: 700, color: '#B8CFC2', display: 'block', marginBottom: '10px' }}
              >
                {s.n}
              </span>
              <h3 style={{ margin: '0 0 8px', fontSize: '19px', fontWeight: 700, color: '#FFFFFF' }}>
                {s.t}
              </h3>
              <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55 }}>
                {s.d}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const SPECTRUM_TILES: Array<{
  id: SpectrumFamilyId;
  color: string;
  bg: string;
  title_en: string;
  title_it: string;
  desc_en: string;
  desc_it: string;
}> = [
  {
    id: 'radical_left',
    color: '#9E3B3B',
    bg: '#F5ECEB',
    title_en: 'Radical Left',
    title_it: 'Sinistra radicale',
    desc_en: 'Eco-communism, council democracy, and collective planning beyond capitalism.',
    desc_it: 'Eco-comunismo, democrazia consiliare e pianificazione comune oltre il capitalismo.',
  },
  {
    id: 'left',
    color: '#236B4E',
    bg: '#EBF3EE',
    title_en: 'Left',
    title_it: 'Sinistra',
    desc_en: 'Social democracy, universal welfare, progressive taxation, and labor rights.',
    desc_it: 'Socialdemocrazia, welfare universale, fiscalità progressiva e tutela del lavoro.',
  },
  {
    id: 'center',
    color: '#5B736C',
    bg: '#EDF1EF',
    title_en: 'Center',
    title_it: 'Centro',
    desc_en: 'Social-market balance, institutional reform, pluralism, and mixed economy.',
    desc_it: 'Equilibrio sociale di mercato, riformismo istituzionale e pluralismo civico.',
  },
  {
    id: 'right',
    color: '#2F5A8A',
    bg: '#EBF0F5',
    title_en: 'Right',
    title_it: 'Destra',
    desc_en: 'Free markets, fiscal discipline, liberal-conservatism, and property rights.',
    desc_it: 'Mercati aperti, rigore fiscale, liberismo conservatore e proprietà privata.',
  },
  {
    id: 'conservatism',
    color: '#35416E',
    bg: '#ECEEF4',
    title_en: 'Conservatism',
    title_it: 'Conservatorismo',
    desc_en: 'Traditional continuity, civic order, national cohesion, and institutional prudence.',
    desc_it: 'Continuità tradizionale, ordine civico, coesione nazionale e prudenza istituzionale.',
  },
  {
    id: 'heterodox',
    color: '#6B508A',
    bg: '#F1EEF5',
    title_en: 'Heterodox Currents',
    title_it: 'Correnti eterodosse',
    desc_en: 'Distributism, Georgism, corporativism, national-syndicalism, and guild models.',
    desc_it: 'Distributismo, georgismo, sindacalismo nazionale e tradizioni corporative.',
  },
  {
    id: 'libertarian',
    color: '#A6762C',
    bg: '#F5F1E8',
    title_en: 'Libertarian',
    title_it: 'Libertario',
    desc_en: 'Minarchism, civil liberties, voluntary exchange, and strictly limited authority.',
    desc_it: 'Minarchismo, libertà civili, scambio volontario e potere pubblico minimo.',
  },
  {
    id: 'anarchist',
    color: '#4D544F',
    bg: '#EEEFED',
    title_en: 'Anarchist',
    title_it: 'Anarchico',
    desc_en: 'Mutualism, syndicalism, municipalist commons, and stateless federalism.',
    desc_it: 'Mutualismo, anarco-sindacalismo, beni comuni e federalismo senza Stato.',
  },
];

export function HomeSpectrumSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      className="oa-home-sec"
      style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}
    >
      <div style={{ maxWidth: '640px', marginBottom: '22px' }}>
        <h2
          className="oa-serif"
          style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
        >
          {locale === 'it' ? (
            <>
              Scopri lo <em>spettro politico</em>.
            </>
          ) : locale === 'pl' ? (
            <>
              Poznaj <em>spektrum polityczne</em>.
            </>
          ) : (
            <>
              Explore the <em>political spectrum</em>.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.56 }}>
          {L(
            locale,
            'Beyond left and right: OpenAxes maps eight broad political families, including historical, federalist, and heterodox traditions.',
            'Oltre l’asse destra-sinistra: OpenAxes mappa otto grandi famiglie politiche, incluse tradizioni storiche, federaliste ed eterodosse.',
            'Poza podziałem lewica-prawica: OpenAxes mapuje osiem rodzin politycznych, w tym tradycje historyczne, federalistyczne i heterodoksyjne.'
          )}
        </p>
      </div>

      {/* Thin 8-segment muted botanical bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
          height: '6px',
          borderRadius: '999px',
          overflow: 'hidden',
          marginBottom: '18px',
        }}
        aria-hidden="true"
      >
        {SPECTRUM_TILES.map((tile, idx) => (
          <div
            key={tile.title_en}
            className="oa-antenna-seg"
            style={staggerStyle(idx, { background: tile.color })}
          />
        ))}
      </div>

      <div className="oa-spectrum-grid">
        {SPECTRUM_TILES.map((tile, idx) => (
          <Link
            key={tile.title_en}
            href="/atlas"
            className="oa-card-hover oa-stagger-item"
            style={staggerStyle(idx + 2, {
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '16px 17px',
              borderRadius: '16px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              borderLeft: `3.5px solid ${tile.color}`,
              minWidth: 0,
            })}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="oa-icon-pop" style={staggerStyle(idx + 2, { display: 'inline-flex', flexShrink: 0 })}>
                <SpectrumBadge id={tile.id} color={tile.color} size={26} iconSize={14} />
              </span>
              <strong style={{ fontSize: '14.5px', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                {L(locale, tile.title_en, tile.title_it, SPECTRUM_PL[tile.id]?.title ?? tile.title_en)}
              </strong>
            </div>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.48, color: 'var(--quiet)' }}>
              {L(locale, tile.desc_en, tile.desc_it, SPECTRUM_PL[tile.id]?.desc ?? tile.desc_en)}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

const BENCHMARK_ROWS = [
  { mode: 'Bodhi', nodes: 30, rawTop3: 60, normTop3: 80, familyTop1: 70, exactTop1: 50 },
  { mode: 'Irminsul', nodes: 72, rawTop3: 50, normTop3: 100, familyTop1: 90, exactTop1: 80 },
  { mode: 'Yggdrasil', nodes: 135, rawTop3: 40, normTop3: 100, familyTop1: 90, exactTop1: 80 },
];

export function HomeAccuracySection() {
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';

  const cGrid = isDark ? 'rgba(220, 232, 225, 0.1)' : '#E5E7EB';
  const cBase = isDark ? 'rgba(220, 232, 225, 0.28)' : '#6B7280';
  const cTick = isDark ? '#93A399' : '#6B7280';
  const cTitle = isDark ? '#EDF2EE' : '#15211C';
  const cRaw = isDark ? '#5A6760' : '#A6AFA9';
  const cRawText = isDark ? '#96A39B' : '#6B7280';
  const cNorm = isDark ? '#8EB3A0' : '#234739';
  const cNormText = isDark ? '#C6D9CE' : '#234739';
  const cExact = isDark ? '#5E8C76' : '#4E7C66';
  const cExactText = isDark ? '#9EC0AF' : '#2F5E48';

  // Full-canvas SVG chart geometry with left-side percentage ticks (viewBox 900×314)
  const plotLeft = 44;
  const plotTop = 26;
  const plotW = 846;
  const plotH = 232;
  const yFor = (pct: number) => plotTop + plotH - (pct / 100) * plotH;
  const groupW = plotW / BENCHMARK_ROWS.length;

  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      id="accuracy"
      className="oa-home-sec"
      style={{ padding: '52px 0 56px', borderTop: '1px solid var(--hair)', scrollMarginTop: '96px' }}
    >
      <div style={{ marginBottom: '20px' }}>
        <h2
          className="oa-serif"
          style={{ margin: '0 0 6px', fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
        >
          {L(locale, 'Verified accuracy.', 'Accuratezza verificata.', 'Zweryfikowana dokładność.')}
        </h2>
        <p className="oa-muted" style={{ margin: 0, maxWidth: '580px', fontSize: '14.5px', lineHeight: 1.5 }}>
          {L(
            locale,
            'Tested across 10 reference ideologies on all three test lengths.',
            'Verificato su 10 ideologie di riferimento su tutte e tre le durate.',
            'Sprawdzone na 10 referencyjnych ideologiach na wszystkich trzech długościach testu.'
          )}
        </p>
      </div>

      {/* Main Chart Card (balanced proportions, minimal text) */}
      <div
        className="oa-card"
        style={{
          padding: '18px 20px',
          borderRadius: 'var(--r-card)',
          border: '1px solid var(--card-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {/* Clean legend row above chart */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '12px',
            fontSize: '12px',
            color: 'var(--quiet)',
            paddingBottom: '10px',
            borderBottom: '1px solid var(--hair)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: cRaw, display: 'inline-block' }} />
            {L(locale, 'Baseline', 'Base', 'Bazowy')}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: cNorm, display: 'inline-block' }} />
            {L(locale, 'Calibrated', 'Calibrato', 'Skalibrowany')}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: cExact, display: 'inline-block' }} />
            {L(locale, 'Exact #1', '#1 esatto', 'Dokładne #1')}
          </span>
        </div>

        <svg
          viewBox="0 0 900 314"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label={
            isIt
              ? 'Grafico di accuratezza del benchmark OpenAxes su Bodhi, Irminsul e Yggdrasil'
              : 'OpenAxes benchmark accuracy chart across Bodhi, Irminsul, and Yggdrasil'
          }
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={plotLeft}
                  y1={y}
                  x2={plotLeft + plotW}
                  y2={y}
                  stroke={tick === 0 ? cBase : cGrid}
                  strokeWidth={tick === 0 ? 1.2 : 1}
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={plotLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11.5"
                  fill={cTick}
                  fontFamily="var(--sans)"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {BENCHMARK_ROWS.map((row, idx) => {
            const centerX = plotLeft + groupW * idx + groupW / 2;
            const barW = 48;
            const gap = 14;
            const xRaw = centerX - (barW * 1.5 + gap);
            const xNorm = centerX - barW / 2;
            const xExact = centerX + (barW / 2 + gap);

            const baselineY = plotTop + plotH;
            const drawBar = (
              key: string,
              x: number,
              pct: number,
              fill: string,
              textColor: string,
              barIdx: number
            ) => {
              const y = yFor(pct);
              const h = Math.max(2, baselineY - y);
              return (
                <g key={key}>
                  <g
                    className="oa-bar-rise"
                    style={staggerStyle(barIdx, { transformOrigin: `0px ${baselineY}px` })}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx={6}
                      fill={fill}
                    />
                  </g>
                  <text
                    x={x + barW / 2}
                    y={y - 8}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={textColor}
                    fontFamily="var(--sans)"
                  >
                    {pct}%
                  </text>
                </g>
              );
            };

            return (
              <g key={row.mode}>
                {drawBar(`${row.mode}-raw`, xRaw, row.rawTop3, cRaw, cRawText, idx * 3)}
                {drawBar(`${row.mode}-norm`, xNorm, row.normTop3, cNorm, cNormText, idx * 3 + 1)}
                {drawBar(`${row.mode}-exact`, xExact, row.exactTop1, cExact, cExactText, idx * 3 + 2)}
                <text
                  x={centerX}
                  y={plotTop + plotH + 26}
                  textAnchor="middle"
                  fontSize="14.5"
                  fontWeight="700"
                  fill={cTitle}
                >
                  {row.mode}
                </text>
                <text
                  x={centerX}
                  y={plotTop + plotH + 43}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill={cTick}
                  fontFamily="var(--sans)"
                >
                  {row.nodes} {L(locale, 'questions', 'domande', 'pytań')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
