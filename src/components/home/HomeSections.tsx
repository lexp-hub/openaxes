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
  GOV_CATEGORY_MAP,
  GovernmentCategoryBadge,
  SpectrumBadge,
  SpectrumIcon,
  classifyGovernmentCategory,
} from '@/components/icons/SubAxisIcon';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import type { AxisDefinition, AxisName, TheoreticalAnchor } from '@/engine/dag/types';
import { computeVectorMatchPct, rankTheoreticalAnchors } from '@/engine/math/projection';
import {
  FormOfGovernment,
  SPECTRUM_FAMILIES,
  SpectrumFamilyId,
  classifyAnchorFamily,
  computeIdentityEmblems,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { useThemeStore } from '@/engine/state/useTheme';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface HomeCountrySystem {
  id: string;
  era?: 'modern' | 'historical';
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  system_en: string;
  system_it: string;
  vector: Partial<Record<AxisName, number>>;
  alignment_en: string;
  alignment_it: string;
}

const AXES_DEF = coreAxes as AxisDefinition[];
const ANCHORS_DEF = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS_DEF = systemsData as HomeCountrySystem[];
const GOVS_DEF = governmentsData as FormOfGovernment[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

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

      <div className="oa-grid-3" style={{ gap: '16px' }}>
        {UNIQUE_FEATURES.map((feat, idx) => {
          const Icon = feat.Icon;
          return (
            <div
              key={feat.title_en}
              className="oa-card oa-card-hover oa-stagger-item"
              style={staggerStyle(idx, {
                padding: '22px',
                borderRadius: '18px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '14px',
                minWidth: 0,
              })}
            >
              <span
                className="oa-icon-pop"
                style={staggerStyle(idx, {
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: 'var(--card-soft)',
                  color: 'var(--accent-em)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                })}
              >
                <Icon size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                  {isIt ? feat.title_it : feat.title_en}
                </h3>
                <p className="oa-muted" style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.45 }}>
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

const SHOWCASE_PROFILES = [
  {
    id: 'ordolib',
    label_en: 'Ordoliberalism',
    label_it: 'Ordoliberalismo',
    positions: new Float64Array([-32, 54, -18, -12, 18, -30]),
    doubt: new Float64Array([18, 14, 22, 20, 18, 16]),
  },
  {
    id: 'lib_soc',
    label_en: 'Libertarian Socialism',
    label_it: 'Socialismo Libertario',
    positions: new Float64Array([78, -74, 72, 28, 66, 74]),
    doubt: new Float64Array([14, 18, 16, 26, 20, 14]),
  },
  {
    id: 'distributism',
    label_en: 'Distributism',
    label_it: 'Distributismo',
    positions: new Float64Array([54, -10, -62, -40, 42, -10]),
    doubt: new Float64Array([16, 20, 14, 22, 18, 24]),
  },
].map((p) => {
  const rankedAnchors = rankTheoreticalAnchors(p.positions, p.doubt, ANCHORS_DEF);
  const topAnchor = rankedAnchors[0]!;
  const familyId = classifyAnchorFamily(topAnchor.anchor);
  const familyMeta = SPECTRUM_FAMILIES.find((f) => f.id === familyId) ?? SPECTRUM_FAMILIES[2]!;
  const topGov = rankFormsOfGovernment(p.positions, p.doubt, GOVS_DEF)[0]!;
  const govCat = classifyGovernmentCategory(topGov.government);
  const govMeta = GOV_CATEGORY_MAP[govCat];
  const rankedStates = SYSTEMS_DEF.map((s) => ({
    state: s,
    ...computeVectorMatchPct(p.positions, p.doubt, s.vector),
  })).sort((a, b) => b.fitPct - a.fitPct);
  const topState = rankedStates[0]!;
  const emblems = computeIdentityEmblems(p.positions);
  const topAxes = AXES_DEF.map((ax, idx) => {
    const val = p.positions[idx] ?? 0;
    return { ax, idx, val, abs: Math.abs(val), pct: Math.min(99, Math.max(51, Math.round(50 + Math.abs(val) / 2))) };
  })
    .sort((a, b) => b.abs - a.abs)
    .slice(0, 3);

  return { ...p, topAnchor, familyId, familyMeta, topGov, govCat, govMeta, topState, topAxes, emblems };
});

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

      {/* Unified Full-Border Preview Card */}
      <article
        className="oa-card oa-stagger-item"
        style={staggerStyle(0, {
          padding: '24px',
          borderRadius: '20px',
          border: '1px solid var(--card-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
        })}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: '1 1 240px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'var(--card-soft)',
                border: '1px solid var(--card-border)',
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--ink-strong)',
                marginBottom: '8px',
              }}
            >
              <SpectrumIcon id={prof.familyId} size={13} color={prof.familyMeta.color} />
              {isIt ? prof.familyMeta.title_it : prof.familyMeta.title_en}
            </span>
            <h3 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(24px, 2.8vw, 30px)', lineHeight: 1.1, color: 'var(--ink-strong)' }}>
              {prof.topAnchor.anchor.label}
            </h3>
            <div style={{ fontSize: '13.5px', color: 'var(--quiet)', marginTop: '4px' }}>
              {prof.topAnchor.anchor.school_of_thought}
            </div>
          </div>

          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '999px',
              border: '2px solid var(--hair-strong)',
              background: 'var(--card-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <span className="oa-mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--ink-strong)', lineHeight: 1 }}>
              {Math.round(prof.topAnchor.confidenceScore)}%
            </span>
          </div>
        </div>

        {/* 3 Axis Bars */}
        <div
          className="oa-grid-3"
          style={{
            gap: '18px',
            paddingTop: '18px',
            borderTop: '1px solid var(--hair)',
          }}
        >
          {prof.topAxes.map((item, bIdx) => {
            const axisIt = isIt ? AXIS_IT[item.ax.name] : null;
            const pole = item.val >= 0
              ? (axisIt ? axisIt.positive_pole : item.ax.positive_pole)
              : (axisIt ? axisIt.negative_pole : item.ax.negative_pole);
            const axColor = AXIS_COLORS[item.ax.name];
            return (
              <div key={item.ax.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 700, color: 'var(--ink-strong)', minWidth: 0 }}>
                    <span
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        background: axColor,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <AxisIcon axis={item.ax.name} size={15} color="#FFFFFF" strokeWidth={2.2} />
                    </span>
                    <span>{axisIt ? axisIt.name : item.ax.name}</span>
                  </span>
                  <span className="oa-mono" style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--ink-strong)' }}>
                    {item.pct}%
                  </span>
                </div>
                <div style={{ height: '7px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.2)', overflow: 'hidden' }}>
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
                <span style={{ fontSize: '12.5px', color: 'var(--quiet)' }}>{pole}</span>
              </div>
            );
          })}
        </div>

        {/* 8 Circular Identity Emblems (incl. Yin-Yang Balance) */}
        <div
          style={{
            paddingTop: '20px',
            borderTop: '1px solid var(--hair)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--quiet)', textTransform: 'uppercase' }}>
            {isIt ? '8 Emblemi di Identità' : '8 Identity Emblems'}
          </span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(108px, 1fr))',
              gap: '16px 10px',
              alignItems: 'start',
            }}
          >
            {prof.emblems.map((em, eIdx) => (
              <div key={em.id} className="oa-icon-pop" style={staggerStyle(eIdx)}>
                <IdentityEmblemBadge emblem={em} locale={locale} size={60} />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Summary Row inside same card */}
        <div
          className="oa-grid-3"
          style={{
            gap: '18px',
            paddingTop: '20px',
            borderTop: '1px solid var(--hair)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <GovernmentCategoryBadge category={prof.govCat} size={44} iconSize={21} />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                {isIt ? prof.topGov.government.name_it : prof.topGov.government.name_en}
              </strong>
              <span style={{ fontSize: '12.5px', color: 'var(--quiet)' }}>
                {isIt ? prof.govMeta.label_it : prof.govMeta.label_en} · {Math.round(prof.topGov.fitPct)}%
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <MiniFlag
              id={prof.topState.state.id}
              colors={prof.topState.state.flag_colors}
              width={48}
              height={32}
            />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                {isIt ? prof.topState.state.name_it : prof.topState.state.name_en}
              </strong>
              <span style={{ fontSize: '12.5px', color: 'var(--quiet)' }}>
                {isIt ? 'Stato più affine' : 'Closest state'} · {Math.round(prof.topState.fitPct)}%
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <img
              src={`${BASE_PATH}/portraits/${prof.topAnchor.anchor.anchor_id}.jpg`}
              alt={prof.topAnchor.anchor.thinker_name}
              width={44}
              height={44}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '11px',
                objectFit: 'cover',
                objectPosition: 'top center',
                border: '1px solid var(--card-border)',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                {prof.topAnchor.anchor.thinker_name}
              </strong>
              <span style={{ fontSize: '12.5px', color: 'var(--quiet)' }}>
                {isIt ? 'Pensatore più affine' : 'Closest thinker'} · {Math.round(prof.topAnchor.confidenceScore)}%
              </span>
            </div>
          </div>
        </div>
      </article>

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
                  background: 'rgba(167, 243, 208, 0.35)',
                  marginBottom: '18px',
                })}
                aria-hidden="true"
              />
              <span
                className="oa-mono"
                style={{ fontSize: '12px', fontWeight: 700, color: '#A7F3D0', display: 'block', marginBottom: '10px' }}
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
  { mode: 'Bodhi', nodes: 30, rawTop3: 60, normTop3: 100, familyTop1: 70, exactTop1: 50 },
  { mode: 'Irminsul', nodes: 72, rawTop3: 50, normTop3: 100, familyTop1: 90, exactTop1: 60 },
  { mode: 'Yggdrasil', nodes: 135, rawTop3: 40, normTop3: 100, familyTop1: 90, exactTop1: 80 },
];

export function HomeAccuracySection() {
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';

  const cGrid = isDark ? 'rgba(214, 232, 222, 0.12)' : '#E5E7EB';
  const cBase = isDark ? 'rgba(214, 232, 222, 0.32)' : '#6B7280';
  const cTick = isDark ? '#93A69B' : '#6B7280';
  const cTitle = isDark ? '#F2F6F3' : '#15211C';
  const cRaw = isDark ? '#64748B' : '#9CA3AF';
  const cRawText = isDark ? '#94A3B8' : '#6B7280';
  const cNorm = isDark ? '#6EE7B7' : '#1D4B3B';
  const cNormText = isDark ? '#A7F3D0' : '#1D4B3B';
  const cExact = isDark ? '#34D399' : '#10B981';
  const cExactText = isDark ? '#6EE7B7' : '#047857';

  // Sleek proportional SVG chart geometry (viewBox 760×220)
  const plotLeft = 48;
  const plotTop = 24;
  const plotW = 684;
  const plotH = 144;
  const yFor = (pct: number) => plotTop + plotH - (pct / 100) * plotH;
  const groupW = plotW / BENCHMARK_ROWS.length;

  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      id="accuracy"
      className="oa-home-sec"
      style={{ padding: '52px 0 56px', borderTop: '1px solid var(--hair)' }}
    >
      <div style={{ marginBottom: '20px' }}>
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(26px, 3.2vw, 34px)', lineHeight: 1.08 }}
        >
          {isIt ? 'Accuratezza verificata.' : 'Verified accuracy.'}
        </h2>
      </div>

      {/* Main Chart Card (balanced proportions, minimal text) */}
      <div
        className="oa-card"
        style={{
          padding: '22px 24px',
          borderRadius: '20px',
          border: '1px solid var(--card-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Compact inline KPI metric strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px 24px',
            paddingBottom: '14px',
            borderBottom: '1px solid var(--hair)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px 28px', alignItems: 'baseline' }}>
            <div className="oa-stagger-item" style={staggerStyle(0, { display: 'inline-flex', alignItems: 'baseline', gap: '7px' })}>
              <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1 }}>100%</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>Top-3</span>
            </div>
            <div className="oa-stagger-item" style={staggerStyle(1, { display: 'inline-flex', alignItems: 'baseline', gap: '7px' })}>
              <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1 }}>90%</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                {isIt ? 'Match #1' : '#1 match'}
              </span>
            </div>
            <div className="oa-stagger-item" style={staggerStyle(2, { display: 'inline-flex', alignItems: 'baseline', gap: '7px' })}>
              <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1 }}>0%</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                {isIt ? 'Distorsione' : 'Distortion'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '12px', color: 'var(--quiet)' }}>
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
        </div>

        <div style={{ width: '100%', maxWidth: '760px', margin: '0 auto' }}>
        <svg
          viewBox="0 0 760 220"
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
                  fontSize="11"
                  fill={cTick}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {BENCHMARK_ROWS.map((row, idx) => {
            const centerX = plotLeft + groupW * idx + groupW / 2;
            const barW = 30;
            const gap = 8;
            const xRaw = centerX - (barW * 1.5 + gap);
            const xNorm = centerX - barW / 2;
            const xExact = centerX + (barW / 2 + gap);

            const drawBar = (x: number, pct: number, fill: string, textColor: string, barIdx: number) => {
              const y = yFor(pct);
              const h = Math.max(2, plotTop + plotH - y);
              return (
                <>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={5}
                    fill={fill}
                    className="oa-bar-rise"
                    style={staggerStyle(barIdx)}
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={textColor}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {pct}%
                  </text>
                </>
              );
            };

            return (
              <g key={row.mode}>
                {drawBar(xRaw, row.rawTop3, cRaw, cRawText, idx * 3)}
                {drawBar(xNorm, row.normTop3, cNorm, cNormText, idx * 3 + 1)}
                {drawBar(xExact, row.exactTop1, cExact, cExactText, idx * 3 + 2)}
                <text
                  x={centerX}
                  y={plotTop + plotH + 22}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="700"
                  fill={cTitle}
                >
                  {row.mode}
                </text>
                <text
                  x={centerX}
                  y={plotTop + plotH + 37}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={cTick}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {row.nodes} {isIt ? 'domande' : 'questions'}
                </text>
              </g>
            );
          })}
        </svg>
        </div>
      </div>
    </section>
  );
}
