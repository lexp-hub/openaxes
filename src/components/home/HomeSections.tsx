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
import { MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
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
    title_en: 'Reasoning Tree & Grafts',
    title_it: 'Albero del ragionamento',
    desc_en: 'Pick why you hold a view, not a blind agree/disagree slider; inspect every branch and contradiction.',
    desc_it: 'Scegli il perché dietro ogni risposta, non un semplice accordo/disaccordo, con innesti e tensioni visibili.',
  },
  {
    Icon: Compass,
    title_en: 'Position + Epistemic Doubt',
    title_it: 'Posizione + Dubbio',
    desc_en: 'Measures strength and certainty separately so nuance is never flattened into "Centrist".',
    desc_it: 'Misura direzione e incertezza separatamente: la prudenza non viene mai schiacciata in un finto centro.',
  },
  {
    Icon: Landmark,
    title_en: '48 Forms of Government & Cabinet',
    title_it: '48 Forme di Governo e Gabinetto',
    desc_en: 'Matches your ideal institutional design across 8 categories plus a 5-ministry cabinet.',
    desc_it: 'Abbina la forma di governo ideale su 8 categorie e compone un gabinetto di 5 ministeri.',
  },
  {
    Icon: BookOpen,
    title_en: '130 Thinkers & Primary Texts',
    title_it: '130 Pensatori e Testi',
    desc_en: 'Real philosophers from mainstream to heterodox currents with actual books to read.',
    desc_it: 'Dalle correnti classiche a quelle eterodosse, con testi originali da leggere.',
  },
  {
    Icon: Globe,
    title_en: '75 Modern & Historical States',
    title_it: '75 Stati Moderni e Storici',
    desc_en: 'Compares your profile to living democracies and historical systems with alignments and frictions.',
    desc_it: 'Confronto con democrazie attuali e sistemi storici, completi di punti di contatto e attriti.',
  },
  {
    Icon: Share2,
    title_en: 'Custom Posters, ZIP & PDF',
    title_it: 'Poster, Carosello ZIP e PDF',
    desc_en: 'Toggleable share cards, social carousel ZIP, vector PDF dossier, and JSON/Markdown.',
    desc_it: 'Poster personalizzabili, ZIP a carosello per i social, report PDF vettoriale e JSON/Markdown.',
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
      style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '16px 40px',
          alignItems: 'end',
          marginBottom: '34px',
        }}
      >
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
        >
          {isIt ? (
            <>
              Cosa rende diverso <em>OpenAxes</em>.
            </>
          ) : (
            <>
              What makes <em>OpenAxes</em> different.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.58 }}>
          {isIt
            ? 'Sei funzioni reali che vanno oltre i normali quiz a barra destra-sinistra.'
            : 'Six concrete capabilities that go well beyond flat agree/disagree political quizzes.'}
        </p>
      </div>

      <div className="oa-portrait-grid">
        {UNIQUE_FEATURES.map((feat, idx) => {
          const Icon = feat.Icon;
          return (
            <div key={feat.title_en} className="oa-stagger-item" style={staggerStyle(idx, { minWidth: 0 })}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px' }}>
                <span
                  className="oa-icon-pop"
                  style={staggerStyle(idx, {
                    color: 'var(--accent-em)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  })}
                >
                  <Icon size={19} strokeWidth={2.05} aria-hidden="true" />
                </span>
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                  {isIt ? feat.title_it : feat.title_en}
                </h3>
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '13.8px', lineHeight: 1.54, paddingLeft: '29px' }}>
                {isIt ? feat.desc_it : feat.desc_en}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const SHOWCASE_PROFILES = [
  {
    id: 'lib_soc',
    label_en: 'Libertarian Socialism',
    label_it: 'Socialismo Libertario',
    positions: new Float64Array([78, -74, 72, 28, 66, 74]),
    doubt: new Float64Array([14, 18, 16, 26, 20, 14]),
  },
  {
    id: 'ordolib',
    label_en: 'Ordoliberalism',
    label_it: 'Ordoliberalismo',
    positions: new Float64Array([-32, 54, -18, -12, 18, -30]),
    doubt: new Float64Array([18, 14, 22, 20, 18, 16]),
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
  const topAxes = AXES_DEF.map((ax, idx) => {
    const val = p.positions[idx] ?? 0;
    return { ax, idx, val, abs: Math.abs(val), pct: Math.min(99, Math.max(51, Math.round(50 + Math.abs(val) / 2))) };
  })
    .sort((a, b) => b.abs - a.abs)
    .slice(0, 3);

  return { ...p, topAnchor, familyId, familyMeta, topGov, govCat, govMeta, topState, topAxes };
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
          style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 42px)', lineHeight: 1.08 }}
        >
          {isIt ? (
            <>
              Cosa contiene il tuo <em>profilo</em>.
            </>
          ) : (
            <>
              What your <em>profile</em> looks like.
            </>
          )}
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

      {/* 2-Column Editorial Result Showcase (12Axes-inspired rhythm) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '18px',
          alignItems: 'stretch',
        }}
      >
        {/* Left Card: Ideology + 3 Big Axis Bars + Ideal Form of Government */}
        <article
          className="oa-card oa-stagger-item"
          style={staggerStyle(0, {
            padding: '26px 26px',
            borderRadius: '22px',
            borderTop: `4px solid ${prof.familyMeta.color}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            minWidth: 0,
          })}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
            <div style={{ minWidth: 0 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'var(--card-soft)',
                  border: `1px solid ${prof.familyMeta.color}44`,
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--ink-strong)',
                  marginBottom: '10px',
                }}
              >
                <SpectrumIcon id={prof.familyId} size={13} color={prof.familyMeta.color} />
                {isIt ? prof.familyMeta.title_it : prof.familyMeta.title_en}
              </span>
              <h3 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(26px, 3vw, 34px)', lineHeight: 1.08, color: 'var(--ink-strong)' }}>
                {prof.topAnchor.anchor.label}
              </h3>
              <div style={{ fontSize: '13.5px', color: 'var(--quiet)', marginTop: '6px' }}>
                {prof.topAnchor.anchor.school_of_thought}
              </div>
            </div>

            {/* Big Match % Ring */}
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '999px',
                border: `3px solid ${prof.familyMeta.color}`,
                background: 'var(--card-soft)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <span className="oa-mono" style={{ fontSize: '19px', fontWeight: 800, color: 'var(--ink-strong)', lineHeight: 1 }}>
                {Math.round(prof.topAnchor.confidenceScore)}%
              </span>
              <span style={{ fontSize: '9.5px', fontWeight: 700, color: 'var(--quiet)', textTransform: 'uppercase', marginTop: '2px' }}>
                {isIt ? 'match' : 'fit'}
              </span>
            </div>
          </div>

          {/* 3 Strongest Axis Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {prof.topAxes.map((item, bIdx) => {
              const axisIt = isIt ? AXIS_IT[item.ax.name] : null;
              const pole = item.val >= 0
                ? (axisIt ? axisIt.positive_pole : item.ax.positive_pole)
                : (axisIt ? axisIt.negative_pole : item.ax.negative_pole);
              const axColor = AXIS_COLORS[item.ax.name];
              return (
                <div key={item.ax.id} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 700, color: 'var(--ink-strong)', minWidth: 0 }}>
                      <span
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '8px',
                          background: axColor,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <AxisIcon axis={item.ax.name} size={14} color="#FFFFFF" strokeWidth={2.2} />
                      </span>
                      <span>{axisIt ? axisIt.name : item.ax.name}</span>
                    </span>
                    <span className="oa-mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--quiet)' }}>
                      {item.pct}% · <span style={{ color: 'var(--ink-strong)' }}>{pole}</span>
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
                </div>
              );
            })}
          </div>

          {/* OpenAxes Exclusive: Ideal Form of Government Strip */}
          <div
            style={{
              marginTop: 'auto',
              padding: '13px 15px',
              borderRadius: '14px',
              background: 'var(--card-soft)',
              border: `1px solid ${prof.govMeta.color}44`,
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <GovernmentCategoryBadge category={prof.govCat} size={40} iconSize={20} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="oa-mono" style={{ fontSize: '10px', fontWeight: 700, color: 'var(--quiet)', letterSpacing: '0.05em' }}>
                {isIt ? 'FORMA DI GOVERNO IDEALE' : 'IDEAL FORM OF GOVERNMENT'}
              </div>
              <strong style={{ display: 'block', fontSize: '15.5px', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                {isIt ? prof.topGov.government.name_it : prof.topGov.government.name_en}
              </strong>
              <span style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                {isIt ? prof.govMeta.label_it : prof.govMeta.label_en}
              </span>
            </div>
            <span className="oa-mono" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--ink-strong)' }}>
              {Math.round(prof.topGov.fitPct)}%
            </span>
          </div>
        </article>

        {/* Right Column: Closest State + Closest Thinker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
          {/* Closest State Card */}
          <article
            className="oa-card oa-card-hover oa-stagger-item"
            style={staggerStyle(1, {
              padding: '24px 24px',
              borderRadius: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              flex: 1,
            })}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <span
                className="oa-mono"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'var(--card-soft)',
                  border: '1px solid var(--card-border)',
                  color: 'var(--accent-em)',
                }}
              >
                {isIt ? 'STATO PIÙ AFFINE' : 'CLOSEST STATE'}
              </span>
              <span className="oa-mono" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--ink-strong)' }}>
                {Math.round(prof.topState.fitPct)}%
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <MiniFlag
                id={prof.topState.state.id}
                colors={prof.topState.state.flag_colors}
                width={58}
                height={38}
              />
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '21px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.18 }}>
                  {isIt ? prof.topState.state.name_it : prof.topState.state.name_en}
                </strong>
                <div style={{ fontSize: '13.5px', color: 'var(--quiet)', marginTop: '3px' }}>
                  {isIt ? prof.topState.state.system_it : prof.topState.state.system_en}
                </div>
              </div>
            </div>

            <p className="oa-muted" style={{ margin: 'auto 0 0', fontSize: '13.5px', lineHeight: 1.48 }}>
              {isIt ? prof.topState.state.alignment_it : prof.topState.state.alignment_en}
            </p>
          </article>

          {/* Closest Thinker Card */}
          <article
            className="oa-card oa-card-hover oa-stagger-item"
            style={staggerStyle(2, {
              padding: '24px 24px',
              borderRadius: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              flex: 1,
            })}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <span
                className="oa-mono"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'var(--card-soft)',
                  border: '1px solid var(--card-border)',
                  color: 'var(--accent-em)',
                }}
              >
                {isIt ? 'PENSATORE PIÙ AFFINE' : 'CLOSEST THINKER'}
              </span>
              <span className="oa-mono" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--ink-strong)' }}>
                {Math.round(prof.topAnchor.confidenceScore)}%
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <img
                src={`${BASE_PATH}/portraits/${prof.topAnchor.anchor.anchor_id}.jpg`}
                alt={prof.topAnchor.anchor.thinker_name}
                width={68}
                height={68}
                style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '16px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  border: '1px solid var(--card-border)',
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '21px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.18 }}>
                  {prof.topAnchor.anchor.thinker_name}
                </strong>
                <div style={{ fontSize: '13.5px', color: 'var(--quiet)', marginTop: '3px' }}>
                  {prof.topAnchor.anchor.thinker_role}
                </div>
              </div>
            </div>

            {prof.topAnchor.anchor.primary_texts[0] && (
              <div
                style={{
                  marginTop: 'auto',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '7px 11px',
                  borderRadius: '10px',
                  background: 'var(--card-soft)',
                  border: '1px solid var(--card-border)',
                  fontSize: '12.5px',
                  color: 'var(--ink-strong)',
                  fontWeight: 500,
                  alignSelf: 'flex-start',
                }}
              >
                <BookOpen size={14} color="var(--accent-em)" style={{ flexShrink: 0 }} aria-hidden="true" />
                <span>{prof.topAnchor.anchor.primary_texts[0]}</span>
              </div>
            )}
          </article>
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

  // SVG chart geometry (viewBox 680×278)
  const plotLeft = 56;
  const plotTop = 28;
  const plotW = 592;
  const plotH = 196;
  const yFor = (pct: number) => plotTop + plotH - (pct / 100) * plotH;
  const groupW = plotW / BENCHMARK_ROWS.length;

  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      id="accuracy"
      className="oa-home-sec"
      style={{ padding: '56px 0 64px', borderTop: '1px solid var(--hair)' }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '12px 32px',
          marginBottom: '22px',
        }}
      >
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 42px)', lineHeight: 1.08 }}
        >
          {isIt ? (
            <>
              Accuratezza verificata su <em>10 ideologie</em>.
            </>
          ) : (
            <>
              Verified accuracy across <em>10 ideologies</em>.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.5, maxWidth: '420px' }}>
          {isIt
            ? 'Benchmark automatico su profili tratti da letteratura accademica.'
            : 'Automated benchmark on profiles grounded in academic scholarship.'}
        </p>
      </div>

      {/* Main Chart Card with compact inline KPI strip */}
      <div
        className="oa-card"
        style={{
          padding: '24px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        {/* Compact inline KPI metric strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px 24px',
            paddingBottom: '16px',
            borderBottom: '1px solid var(--hair)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px 32px', alignItems: 'baseline' }}>
            <div className="oa-stagger-item" style={staggerStyle(0, { display: 'inline-flex', alignItems: 'baseline', gap: '8px' })}>
              <span style={{ fontSize: '26px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1 }}>100%</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                {isIt ? 'Top-3 famiglia' : 'Top-3 family'}
              </span>
            </div>
            <div className="oa-stagger-item" style={staggerStyle(1, { display: 'inline-flex', alignItems: 'baseline', gap: '8px' })}>
              <span style={{ fontSize: '26px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1 }}>90%</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                {isIt ? '#1 stessa corrente' : '#1 same family'}
              </span>
            </div>
            <div className="oa-stagger-item" style={staggerStyle(2, { display: 'inline-flex', alignItems: 'baseline', gap: '8px' })}>
              <span style={{ fontSize: '26px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1 }}>0%</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                {isIt ? 'saturazione assi' : 'axis clipping'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '12px', color: 'var(--quiet)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: cRaw, display: 'inline-block' }} />
              {isIt ? 'Somma grezza' : 'Flat additive'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: cNorm, display: 'inline-block' }} />
              {isIt ? 'OpenAxes calibrato' : 'Calibrated OpenAxes'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: cExact, display: 'inline-block' }} />
              {isIt ? 'Pensatore #1 esatto' : 'Exact #1 thinker'}
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 680 278"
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
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {BENCHMARK_ROWS.map((row, idx) => {
            const centerX = plotLeft + groupW * idx + groupW / 2;
            const barW = 42;
            const gap = 10;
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
                    rx={7}
                    fill={fill}
                    className="oa-bar-rise"
                    style={staggerStyle(barIdx)}
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 7}
                    textAnchor="middle"
                    fontSize="12.5"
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
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {row.nodes} {isIt ? 'domande' : 'questions'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Footer methodological note */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            paddingTop: '12px',
            borderTop: '1px solid var(--hair)',
            fontSize: '12.5px',
            color: 'var(--quiet)',
          }}
        >
          <span>
            <code style={{ fontSize: '12px', color: 'var(--accent-em)', fontWeight: 600 }}>
              tests/ideology_accuracy_benchmark.test.ts
            </code>
          </span>
          <Link href="/atlas" style={{ color: 'var(--accent-em)', fontWeight: 700, fontSize: '12.5px' }}>
            {isIt ? 'Esplora i 130 vettori nell’Atlante →' : 'Inspect all 130 vectors in Atlas →'}
          </Link>
        </div>
      </div>
    </section>
  );
}
