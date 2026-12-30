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
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const CORE_VALUES = coreValuesData as CoreValueDef[];

const UNIQUE_FEATURES = [
  {
    Icon: GitBranch,
    title_en: 'Reasoning Tree',
    title_it: 'Albero delle scelte',
    desc_en: 'Every answer opens a tailored follow-up.',
    desc_it: 'Ogni risposta apre un bivio mirato.',
  },
  {
    Icon: Compass,
    title_en: 'Position + Certainty',
    title_it: 'Posizione + Certezza',
    desc_en: 'Doubt is tracked separately from direction.',
    desc_it: 'Misura direzione e sicurezza a parte.',
  },
  {
    Icon: Landmark,
    title_en: '48 Governments',
    title_it: '48 Forme di Governo',
    desc_en: 'Grouped into 8 clear institutional types.',
    desc_it: 'Divise in 8 famiglie istituzionali.',
  },
  {
    Icon: BookOpen,
    title_en: '130 Thinkers',
    title_it: '130 Pensatori',
    desc_en: 'Mainstream to niche with primary books.',
    desc_it: 'Classici ed eterodossi con testi reali.',
  },
  {
    Icon: Globe,
    title_en: '75 States',
    title_it: '75 Stati',
    desc_en: 'Modern democracies and historical systems.',
    desc_it: 'Democrazie attuali e sistemi storici.',
  },
  {
    Icon: Share2,
    title_en: 'Posters, ZIP & PDF',
    title_it: 'Poster, ZIP e PDF',
    desc_en: 'Ready-to-share cards and full dossier.',
    desc_it: 'Schede social, carosello e report PDF.',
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
          {isIt ? 'Cosa rende diverso OpenAxes.' : 'What makes OpenAxes different.'}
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
                  {isIt ? feat.title_it : feat.title_en}
                </h3>
                <p className="oa-muted" style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.48 }}>
                  {isIt ? feat.desc_it : feat.desc_en}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const OVERVIEW_STATS = [
  { num: '6', label_en: 'Core axes', label_it: 'Assi principali' },
  { num: '30', label_en: 'Core values', label_it: 'Valori fondamentali' },
  { num: '48', label_en: 'Governments', label_it: 'Forme di governo' },
  { num: '130', label_en: 'Thinkers', label_it: 'Pensatori' },
];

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
            style={{ margin: '0 0 8px', fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
          >
            {isIt ? '30 valori fondamentali mappati.' : '30 core values mapped.'}
          </h2>
          <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.54 }}>
            {isIt
              ? 'Ogni valutazione misura 30 tensioni politiche concrete — da proprietà e governance a ecologia, giustizia e libertà civili — oltre destra e sinistra.'
              : 'Every evaluation scores 30 concrete political tensions — from property and governance to ecology, justice, and civic liberty — beyond left and right.'}
          </p>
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
          {isIt ? 'Vedi dossier di esempio →' : 'See sample dossier →'}
        </Link>
      </div>

      {/* Calm Database & Framework Overview Strip */}
      <div
        className="oa-grid-4 oa-mobile-2col"
        style={{ gap: '12px', marginBottom: '18px' }}
      >
        {OVERVIEW_STATS.map((st, idx) => (
          <div
            key={st.label_en}
            className="oa-stagger-item"
            style={staggerStyle(idx, {
              padding: '14px 16px',
              borderRadius: '10px',
              background: 'var(--card-soft)',
              border: '1px solid var(--card-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            })}
          >
            <span className="oa-mono" style={{ fontSize: '22px', fontWeight: 800, color: 'var(--ink-strong)', lineHeight: 1.15 }}>
              {st.num}
            </span>
            <span style={{ fontSize: '12.5px', color: 'var(--quiet)', fontWeight: 500 }}>
              {isIt ? st.label_it : st.label_en}
            </span>
          </div>
        ))}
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
                  {isIt ? cv.name_it : cv.name_en}
                </div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    color: 'var(--quiet)',
                    lineHeight: 1.32,
                    marginTop: '2px',
                  }}
                >
                  {isIt
                    ? `${cv.neg_label_it} ↔ ${cv.pos_label_it}`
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
              ? isIt
                ? 'Mostra meno'
                : 'Show fewer'
              : isIt
              ? `Mostra tutti i ${CORE_VALUES.length} valori (altri ${remaining})`
              : `Show all ${CORE_VALUES.length} values (${remaining} more)`}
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
            style={{ margin: '0 0 10px', fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
          >
            {isIt ? 'Domande frequenti.' : 'Frequently asked questions.'}
          </h2>
          <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.56 }}>
            {faq.subtitle}
          </p>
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
          style={{ margin: '0 0 12px', fontSize: 'clamp(28px, 3.8vw, 44px)', lineHeight: 1.08, color: '#FFFFFF' }}
        >
          {isIt ? (
            <>
              Come funziona <em>OpenAxes</em>.
            </>
          ) : (
            <>
              How <em>OpenAxes</em> works.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 38px', maxWidth: '580px', fontSize: '15.5px', lineHeight: 1.55 }}>
          {t.subtitle}
        </p>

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
          {isIt ? (
            <>
              Scopri lo <em>spettro politico</em>.
            </>
          ) : (
            <>
              Explore the <em>political spectrum</em>.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.56 }}>
          {isIt
            ? 'Oltre l’asse destra-sinistra: OpenAxes mappa otto grandi famiglie politiche, incluse tradizioni storiche, federaliste ed eterodosse.'
            : 'Beyond left and right: OpenAxes maps eight broad political families, including historical, federalist, and heterodox traditions.'}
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
                {isIt ? tile.title_it : tile.title_en}
              </strong>
            </div>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.48, color: 'var(--quiet)' }}>
              {isIt ? tile.desc_it : tile.desc_en}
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
          {isIt ? 'Accuratezza verificata.' : 'Verified accuracy.'}
        </h2>
        <p className="oa-muted" style={{ margin: 0, maxWidth: '680px', fontSize: '14px', lineHeight: 1.5 }}>
          {isIt
            ? 'Test automatico su 10 ideologie di riferimento: Base = Top-3 senza calibrazione (cala aggiungendo domande più fini), Calibrato = Top-3 con punteggio normalizzato, #1 esatto = corrispondenza perfetta al primo posto.'
            : 'Automated benchmark across 10 reference ideologies: Baseline = uncalibrated Top-3 (drops as finer branching questions separate close schools), Calibrated = normalized Top-3, Exact #1 = first-place match rate.'}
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
            {isIt ? 'Base' : 'Baseline'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: cNorm, display: 'inline-block' }} />
            {isIt ? 'Calibrato' : 'Calibrated'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: cExact, display: 'inline-block' }} />
            {isIt ? '#1 esatto' : 'Exact #1'}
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
                  {row.nodes} {isIt ? 'domande' : 'questions'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
