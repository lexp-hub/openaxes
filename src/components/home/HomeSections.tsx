import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Compass,
  GitBranch,
  Globe,
  Landmark,
  Share2,
} from 'lucide-react';
import { IdentityEmblemBadge, MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import {
  GovCategoryId,
  GovernmentCategoryBadge,
  SpectrumBadge,
  SpectrumIcon,
} from '@/components/icons/SubAxisIcon';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import precomputedShowcase from '@/data/home/precomputed_showcase.json';
import type { AxisName } from '@/engine/dag/types';
import type {
  IdeologyEmblem,
  SpectrumFamilyId,
} from '@/engine/math/projectionsExtended';
import { useThemeStore } from '@/engine/state/useTheme';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

interface PrecomputedShowcaseItem {
  id: string;
  label_en: string;
  label_it: string;
  positions: number[];
  anchor: {
    anchor_id: string;
    label: string;
    thinker_name: string;
    school_of_thought: string;
    confidenceScore: number;
  };
  familyId: SpectrumFamilyId;
  familyMeta: {
    id: SpectrumFamilyId;
    color: string;
    title_en: string;
    title_it: string;
  };
  gov: {
    name_en: string;
    name_it: string;
    fitPct: number;
    catId: GovCategoryId;
    label_en: string;
    label_it: string;
  };
  state: {
    id: string;
    flag_colors?: string[];
    name_en: string;
    name_it: string;
    fitPct: number;
  };
  topAxes: {
    axId: string;
    name: AxisName;
    positive_pole: string;
    negative_pole: string;
    val: number;
    abs: number;
    pct: number;
  }[];
  emblems: IdeologyEmblem[];
}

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

const SHOWCASE_PROFILES = precomputedShowcase.showcase as PrecomputedShowcaseItem[];

export function HomeResultShowcase() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const [activeIdx, setActiveIdx] = useState(0);
  const { ref, state } = useInView<HTMLElement>();
  const prof = SHOWCASE_PROFILES[activeIdx]!;

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      className="oa-home-sec"
      style={{ padding: '56px 0 64px', borderTop: '1px solid var(--hair)' }}
    >
      {/* Header + 3-Profile Switcher */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '14px 28px',
          marginBottom: '26px',
        }}
      >
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
        >
          {isIt ? 'Cosa contiene il tuo profilo.' : 'What your profile looks like.'}
        </h2>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
          {SHOWCASE_PROFILES.map((item, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-pressed={active}
                style={{
                  padding: '6px 13px',
                  borderRadius: '999px',
                  fontSize: '12.5px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  border: active ? '1px solid var(--btn-primary-bg)' : '1px solid var(--card-border)',
                  background: active ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                  color: active ? 'var(--btn-primary-fg)' : 'var(--quiet)',
                  transition: 'background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease',
                }}
              >
                {isIt ? item.label_it : item.label_en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Balanced 2-Column Editorial Spread (matching 12Axes clarity) */}
      <div className="oa-grid-2" style={{ gap: '18px', alignItems: 'stretch' }}>
        {/* Left Card: Ideology + 3 Axis Bars */}
        <article
          className="oa-card oa-stagger-item"
          style={staggerStyle(0, {
            padding: '24px',
            borderRadius: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          })}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  background: 'var(--card-soft)',
                  border: '1px solid var(--card-border)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--ink-strong)',
                  marginBottom: '8px',
                }}
              >
                <SpectrumIcon id={prof.familyId} size={12} color={prof.familyMeta.color} />
                {isIt ? prof.familyMeta.title_it : prof.familyMeta.title_en}
              </span>
              <h3 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(22px, 2.5vw, 27px)', lineHeight: 1.12, color: 'var(--ink-strong)' }}>
                {prof.anchor.label}
              </h3>
              <div style={{ fontSize: '13px', color: 'var(--quiet)', marginTop: '4px' }}>
                {prof.anchor.school_of_thought}
              </div>
            </div>

            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '999px',
                border: '1.5px solid var(--hair-strong)',
                background: 'var(--card-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <span className="oa-mono" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1 }}>
                {Math.round(prof.anchor.confidenceScore)}%
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '16px', borderTop: '1px solid var(--hair)' }}>
            {prof.topAxes.map((item, bIdx) => {
              const axisIt = isIt ? AXIS_IT[item.name] : null;
              const pole = item.val >= 0
                ? (axisIt ? axisIt.positive_pole : item.positive_pole)
                : (axisIt ? axisIt.negative_pole : item.negative_pole);
              const axColor = AXIS_COLORS[item.name];
              return (
                <div key={item.axId} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                      <AxisIcon axis={item.name} size={15} color={axColor} strokeWidth={2.1} />
                      <span>{axisIt ? axisIt.name : item.name}</span>
                      <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--quiet)' }}>· {pole}</span>
                    </span>
                    <span className="oa-mono" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-strong)' }}>
                      {item.pct}%
                    </span>
                  </div>
                  <div style={{ height: '6px', borderRadius: '999px', background: 'var(--hair-strong)', overflow: 'hidden' }}>
                    <div
                      className="oa-antenna-seg"
                      style={staggerStyle(bIdx, {
                        width: `${item.pct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: axColor,
                      })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Right Column: Two calm stacked cards (State & Government, Closest Thinker) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          <article
            className="oa-card oa-stagger-item"
            style={staggerStyle(1, {
              padding: '22px',
              borderRadius: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              flex: 1,
            })}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <MiniFlag
                id={prof.state.id}
                colors={prof.state.flag_colors}
                width={46}
                height={30}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isIt ? 'Stato più affine' : 'Closest state'}
                </div>
                <strong style={{ display: 'block', fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                  {isIt ? prof.state.name_it : prof.state.name_en}
                </strong>
              </div>
              <span className="oa-mono" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-strong)' }}>
                {Math.round(prof.state.fitPct)}%
              </span>
            </div>

            <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '16px', display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <GovernmentCategoryBadge category={prof.gov.catId} size={38} iconSize={18} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isIt ? prof.gov.label_it : prof.gov.label_en}
                </div>
                <strong style={{ display: 'block', fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                  {isIt ? prof.gov.name_it : prof.gov.name_en}
                </strong>
              </div>
              <span className="oa-mono" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-strong)' }}>
                {Math.round(prof.gov.fitPct)}%
              </span>
            </div>
          </article>

          <article
            className="oa-card oa-stagger-item"
            style={staggerStyle(2, {
              padding: '22px',
              borderRadius: '18px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            })}
          >
            <img
              src={`${BASE_PATH}/portraits/${prof.anchor.anchor_id}.jpg`}
              alt={prof.anchor.thinker_name}
              width={54}
              height={54}
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '13px',
                objectFit: 'cover',
                objectPosition: 'top center',
                border: '1px solid var(--card-border)',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isIt ? 'Pensatore più affine' : 'Closest thinker'}
              </div>
              <strong style={{ display: 'block', fontSize: '16px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                {prof.anchor.thinker_name}
              </strong>
              <span style={{ fontSize: '12.5px', color: 'var(--quiet)' }}>
                {prof.anchor.school_of_thought}
              </span>
            </div>
            <span className="oa-mono" style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink-strong)' }}>
              {Math.round(prof.anchor.confidenceScore)}%
            </span>
          </article>
        </div>
      </div>

      {/* Compact Identity Emblems Strip */}
      <div
        className="oa-card"
        style={{
          marginTop: '16px',
          padding: '18px 22px',
          borderRadius: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', color: 'var(--quiet)', textTransform: 'uppercase' }}>
          {isIt ? '8 Emblemi di Identità' : '8 Identity Emblems'}
        </span>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(104px, 1fr))',
            gap: '14px 10px',
            alignItems: 'start',
          }}
        >
          {prof.emblems.map((em, eIdx) => (
            <div key={em.id} className="oa-icon-pop" style={staggerStyle(eIdx)}>
              <IdentityEmblemBadge emblem={em} locale={locale} size={54} />
            </div>
          ))}
        </div>
      </div>

      {/* Right-aligned CTA */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
        <Link href="/results?demo=1" className="oa-btn oa-btn-primary">
          {isIt ? 'Apri il dossier interattivo →' : 'Open full interactive sample →'}
        </Link>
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
  { mode: 'Bodhi', nodes: 30, rawTop3: 60, normTop3: 80, familyTop1: 70, exactTop1: 60 },
  { mode: 'Irminsul', nodes: 72, rawTop3: 50, normTop3: 100, familyTop1: 90, exactTop1: 80 },
  { mode: 'Yggdrasil', nodes: 135, rawTop3: 40, normTop3: 100, familyTop1: 90, exactTop1: 70 },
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
          borderRadius: '20px',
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
