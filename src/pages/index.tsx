import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowRight, Clock } from 'lucide-react';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { CardStackShowcase } from '@/components/home/CardStackShowcase';
import {
  HomeAccuracySection,
  HomeHowItWorksBand,
  HomePortraitSection,
  HomeSpectrumSection,
} from '@/components/home/HomeSections';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { DomainIcon, SubAxisBadge } from '@/components/icons/SubAxisIcon';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal, staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import subAxesData from '@/data/values/sub_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { AxisDefinition, TestMode, TheoreticalAnchor } from '@/engine/dag/types';
import { rankTheoreticalAnchors } from '@/engine/math/projection';
import type { SubAxisDef, SubAxisDomain } from '@/engine/math/projectionsExtended';
import { useOpenAxesStore } from '@/engine/state/store';
import { AXIS_IT, MODE_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const AXES = coreAxes as AxisDefinition[];
const SUB_AXES = subAxesData as SubAxisDef[];
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const MODES: TestMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

const MODE_TIME: Record<TestMode, string> = {
  bodhi: '~5 min',
  irminsul: '~12 min',
  yggdrasil: '~25 min',
};

const MODE_PRECISION: Record<TestMode, number> = {
  bodhi: 2,
  irminsul: 3,
  yggdrasil: 3,
};

const DOMAIN_LABELS: Record<SubAxisDomain, { en: string; it: string }> = {
  governance: { en: 'Governance', it: 'Governance' },
  economy: { en: 'Economy', it: 'Economia' },
  society: { en: 'Society', it: 'Società' },
  future_planet: { en: 'Future & Planet', it: 'Futuro e Pianeta' },
};

const SAMPLE_PROFILES = [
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
].map((p) => ({
  ...p,
  anchors: rankTheoreticalAnchors(p.positions, p.doubt, ANCHORS),
}));

export default function HomePage() {
  const router = useRouter();
  const startSession = useOpenAxesStore((s) => s.startSession);
  const hydrateCheckpoint = useOpenAxesStore((s) => s.hydrateCheckpoint);
  const status = useOpenAxesStore((s) => s.status);
  const mode = useOpenAxesStore((s) => s.mode);
  const visitedNodeIds = useOpenAxesStore((s) => s.visitedNodeIds);
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale];
  const [sampleIdx, setSampleIdx] = useState(0);
  const axesView = useInView<HTMLElement>();
  const subAxesView = useInView<HTMLDivElement>();
  const depthView = useInView<HTMLElement>();

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  const activeSample = SAMPLE_PROFILES[sampleIdx]!;

  const hasInterruptedTest = status === 'in_progress' && visitedNodeIds.length > 0;
  const totalTarget = MODE_CONFIGS[mode].targetNodes;

  const handleLaunch = (targetMode: TestMode) => {
    startSession(targetMode);
    void router.push('/evaluate');
  };

  return (
    <Shell flushBottom>
      {/* Band 1 — Hero: Mode Launcher Cards (left) + Full Dossier Preview Stage (right) */}
      <section className="oa-hero-grid" style={{ paddingBottom: 'clamp(44px, 6vw, 72px)' }}>
        <div>
          <h1
            className="oa-serif oa-hero-stagger"
            style={{
              margin: '0 0 14px',
              fontSize: 'clamp(36px, 4.6vw, 54px)',
              lineHeight: 1.05,
            }}
          >
            {t.hero.titleStart}
            <em>{t.hero.titleEm}</em>.
          </h1>

          <p
            className="oa-muted oa-hero-stagger oa-d1"
            style={{
              fontSize: '16px',
              margin: '0 0 22px',
              maxWidth: '460px',
              lineHeight: 1.54,
            }}
          >
            {t.hero.subtitle}
          </p>

          {hasInterruptedTest && (
            <div style={{ marginBottom: '12px' }}>
              <Link
                href="/evaluate"
                className="oa-btn oa-btn-primary"
                style={{
                  background: '#9E4B2F',
                  borderColor: '#9E4B2F',
                  color: '#FFFFFF',
                  width: '100%',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  {t.hero.resumeBtn} ({visitedNodeIds.length}/{totalTarget})
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* 3 Stacked Pure White Mode Launch Cards */}
          <div className="oa-hero-stagger oa-d2" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
            {MODES.map((modeKey) => {
              const cfg = MODE_CONFIGS[modeKey];
              const recommended = modeKey === 'irminsul';
              const dots = MODE_PRECISION[modeKey];
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => handleLaunch(modeKey)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    padding: '13px 16px',
                    borderRadius: '14px',
                    background: 'var(--card-bg)',
                    border: recommended ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
                    textAlign: 'left',
                    boxShadow: 'var(--shadow-card)',
                    transition: 'transform 0.15s ease, border-color 0.15s ease, background-color 0.15s ease',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        className="oa-mono"
                        style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--accent-em)', letterSpacing: '0.06em' }}
                      >
                        {cfg.label.toUpperCase()}
                      </span>
                      {recommended && (
                        <span
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: 'var(--btn-primary-bg)',
                            color: 'var(--btn-primary-fg)',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {isIt ? 'CONSIGLIATO' : 'RECOMMENDED'}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '21px', fontWeight: 800, color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                      {cfg.targetNodes}{' '}
                      <span style={{ fontSize: '13.5px', fontWeight: 500, color: 'var(--quiet)' }}>
                        {t.depthSection.nodes}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--quiet)',
                        }}
                      >
                        <Clock size={12} aria-hidden="true" />
                        {MODE_TIME[modeKey]}
                      </span>
                      <span
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                        aria-label={isIt ? `Precisione ${dots} su 3` : `Precision ${dots} of 3`}
                      >
                        {[1, 2, 3].map((d) => (
                          <span
                            key={d}
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '999px',
                              background: d <= dots ? 'var(--accent-em)' : 'var(--hair-strong)',
                            }}
                          />
                        ))}
                      </span>
                    </div>

                    <span
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '9px',
                        background: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <Link
            href="/tests"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: 'var(--accent-em)',
            }}
          >
            {isIt ? 'Esplora i 18 test nell’Archivio →' : 'Browse all 18 tests in the Archive →'}
          </Link>
        </div>

        {/* Right Showcase Stage with 3-Profile Interactive Switcher */}
        <div
          className="oa-card oa-hero-stagger oa-d3"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            borderRadius: '22px',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--quiet)' }}>
              {isIt ? 'Anteprima' : 'Preview'} · {isIt ? activeSample.label_it : activeSample.label_en}
            </span>
            <Link
              href="/results?demo=1"
              className="oa-btn oa-btn-primary"
              style={{ padding: '7px 14px', fontSize: '12.5px' }}
            >
              {isIt ? 'Vedi risultato →' : 'View sample →'}
            </Link>
          </div>
          <Link
            href="/results?demo=1"
            style={{ display: 'flex', justifyContent: 'center', width: '100%' }}
            aria-label={isIt ? 'Apri il dossier interattivo di esempio' : 'Open interactive sample dossier'}
          >
            <ShareResultCard
              modeLabel="Yggdrasil"
              positions={activeSample.positions}
              doubt={activeSample.doubt}
              rankedAnchors={activeSample.anchors}
              graftCount={1}
              defaultFormat="horizontal"
              previewOnly
            />
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {SAMPLE_PROFILES.map((prof, idx) => {
              const active = idx === sampleIdx;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => setSampleIdx(idx)}
                  aria-pressed={active}
                  style={{
                    border: active ? '1px solid var(--btn-primary-bg)' : '1px solid var(--card-border)',
                    borderRadius: '999px',
                    padding: '5px 11px',
                    background: active ? 'var(--btn-primary-bg)' : 'var(--card-soft)',
                    color: active ? 'var(--btn-primary-fg)' : 'var(--quiet)',
                    fontSize: '11.5px',
                    fontWeight: active ? 600 : 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    transition: 'background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease',
                  }}
                >
                  {isIt ? prof.label_it : prof.label_en}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 2 — What Your Result Includes (Borderless 3×2 Editorial Grid) */}
      <HomePortraitSection />

      {/* Band 3 — Full-Bleed Dark Forest 3-Step "How It Works" Band */}
      <HomeHowItWorksBand />

      {/* Band 5 — What Does Each Axis Mean? (6 Core Axes 3×2 + 12 Sub-Axes 4×3 Pure White Grids) */}
      <section
        ref={axesView.ref}
        data-reveal-group={axesView.state}
        id="axes"
        className="oa-home-sec"
        style={{ padding: '56px 0 60px' }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: '14px 40px',
            alignItems: 'end',
            marginBottom: '28px',
          }}
        >
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', margin: 0, lineHeight: 1.08 }}>
            {isIt ? (
              <>
                Che cosa significa ogni <em>asse</em>?
              </>
            ) : (
              <>
                What does each <em>axis</em> mean?
              </>
            )}
          </h2>
          <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.56 }}>
            {isIt
              ? 'Sei assi indipendenti con posizione e dubbio epistemico, dettagliati da dodici sotto-assi analitici su quattro domini.'
              : 'Six independent axes tracking signed position and epistemic doubt, detailed by twelve analytical sub-axes across four domains.'}
          </p>
        </div>

        {/* 6-segment telescoping colored axis bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            height: '6px',
            borderRadius: '999px',
            overflow: 'hidden',
            marginBottom: '18px',
          }}
          aria-hidden="true"
        >
          {AXES.map((axis, idx) => (
            <div
              key={axis.id}
              className="oa-antenna-seg"
              style={staggerStyle(idx, { background: AXIS_COLORS[axis.name] })}
            />
          ))}
        </div>

        {/* 6 Core Axes (3×2) */}
        <div className="oa-grid-3" style={{ gap: '14px', marginBottom: '28px' }}>
          {AXES.map((axis, idx) => {
            const it = isIt ? AXIS_IT[axis.name] : null;
            return (
              <div
                key={axis.id}
                className="oa-card oa-card-hover oa-stagger-item"
                style={staggerStyle(idx + 1, {
                  padding: '20px',
                  borderRadius: 'var(--r-card)',
                  minWidth: 0,
                })}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <span
                    className="oa-icon-pop"
                    style={staggerStyle(idx + 1, {
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: AXIS_COLORS[axis.name],
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    })}
                  >
                    <AxisIcon axis={axis.name} size={16} color="#FFFFFF" strokeWidth={2.1} />
                  </span>
                  <span className="oa-mono" style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--quiet)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {it ? it.name : axis.name}
                  </h3>
                </div>
                <div style={{ fontSize: '12.8px', fontWeight: 600, color: 'var(--accent-em)', marginBottom: '6px' }}>
                  {it ? it.negative_pole : axis.negative_pole} ↔ {it ? it.positive_pole : axis.positive_pole}
                </div>
                <p className="oa-muted" style={{ margin: 0, fontSize: '13.8px', lineHeight: 1.5 }}>
                  {it ? it.description : axis.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* 12 Analytical Sub-Axes (4×3 Unified Grid) */}
        <div style={{ marginBottom: '12px' }}>
          <span
            className="oa-mono"
            style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent-em)' }}
          >
            {isIt ? '12 sotto-assi analitici' : '12 analytical sub-axes'}
          </span>
        </div>
        <div ref={subAxesView.ref} data-reveal-group={subAxesView.state} className="oa-grid-4">
          {SUB_AXES.map((sa, idx) => (
            <div
              key={sa.id}
              className="oa-card oa-card-hover oa-stagger-item"
              style={staggerStyle(idx, {
                padding: '15px 16px',
                borderRadius: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                minWidth: 0,
              })}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <span className="oa-icon-pop" style={staggerStyle(idx, { display: 'inline-flex', flexShrink: 0 })}>
                    <SubAxisBadge id={sa.id} color={sa.color} size={26} iconSize={14} />
                  </span>
                  <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--quiet)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '10px',
                    fontWeight: 600,
                    color: 'var(--quiet)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  <DomainIcon domain={sa.domain} size={11} color="var(--quiet)" />
                  {isIt ? DOMAIN_LABELS[sa.domain].it : DOMAIN_LABELS[sa.domain].en}
                </span>
              </div>
              <strong style={{ fontSize: '14.5px', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                {isIt ? sa.name_it : sa.name_en}
              </strong>
              <span style={{ fontSize: '12px', color: 'var(--quiet)', lineHeight: 1.4 }}>
                {isIt ? sa.neg_pole_it : sa.neg_pole_en} ↔ {isIt ? sa.pos_pole_it : sa.pos_pole_en}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Band 6A — Political Spectrum (8 Muted Botanical Tiles) */}
      <HomeSpectrumSection />

      {/* Band 6B — Verified Scientific Accuracy Benchmark Chart */}
      <HomeAccuracySection />

      {/* Band 6C — Interactive Archive Card-Stack Showcase Carousel */}
      <ScrollReveal>
        <section className="oa-home-sec" style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}>
          <CardStackShowcase />
        </section>
      </ScrollReveal>

      {/* Band 7 — FAQ (2-Column Editorial Split) */}
      <ScrollReveal>
      <section className="oa-home-sec" style={{ padding: '56px 0 68px', borderTop: '1px solid var(--hair)' }}>
        <div className="oa-faq-grid">
          <div>
            <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', margin: '0 0 10px', lineHeight: 1.08 }}>
              {t.faqSection.titleStart}
              <em>{t.faqSection.titleEm}</em>.
            </h2>
            <p className="oa-muted" style={{ margin: 0, fontSize: '15px', maxWidth: '320px', lineHeight: 1.55 }}>
              {t.faqSection.subtitle}
            </p>
          </div>

          <div
            className="oa-card"
            style={{
              padding: '4px 22px',
            }}
          >
            {t.faqSection.items.map((item, idx) => (
              <details
                key={item.q}
                className="oa-faq-item"
                style={idx === 0 ? { borderTop: 'none' } : undefined}
              >
                <summary style={{ color: 'var(--ink-strong)' }}>
                  <span>{item.q}</span>
                  <span className="oa-mono" style={{ color: 'var(--accent-em)', fontWeight: 700 }}>+</span>
                </summary>
                <p className="oa-muted" style={{ margin: '10px 0 0', fontSize: '14.5px', lineHeight: 1.55 }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* Band 8 — Full-Bleed Dark Forest Depth Selector (flush against dark footer) */}
      <section ref={depthView.ref} data-reveal-group={depthView.state} className="oa-band-full-dark">
        <div className="oa-band-full-inner">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.8vw, 42px)', margin: '0 0 10px', color: '#FFFFFF' }}>
            {t.depthSection.titleStart}
            <em>{t.depthSection.titleEm}</em>.
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 32px', maxWidth: '520px', fontSize: '15.5px' }}>
            {isIt
              ? 'Le stesse tre lunghezze valgono per OpenAxes e per ogni test dell’Archivio.'
              : 'The same three lengths apply to OpenAxes and every test in the Archive.'}
          </p>

          <div className="oa-grid-3">
            {MODES.map((modeKey, idx) => {
              const cfg = MODE_CONFIGS[modeKey];
              const itDesc = isIt ? MODE_IT[modeKey].description : cfg.description;
              const isRec = modeKey === 'irminsul';
              return (
                <div
                  key={cfg.mode}
                  className="oa-stagger-item"
                  style={staggerStyle(idx, {
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '20px',
                    padding: '24px',
                    borderRadius: '18px',
                    background: isRec ? '#FFFFFF' : 'rgba(255, 255, 255, 0.06)',
                    color: isRec ? '#17221D' : 'inherit',
                    border: isRec ? '1px solid #FFFFFF' : '1px solid rgba(232, 236, 230, 0.14)',
                  })}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '10px',
                      }}
                    >
                      <h3 className="oa-serif" style={{ margin: 0, fontSize: '26px', color: isRec ? '#17221D' : '#FFFFFF' }}>
                        {cfg.label}
                      </h3>
                      {isRec ? (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: '999px',
                            background: '#1D4B3B',
                            color: '#FFFFFF',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {isIt ? 'CONSIGLIATO' : 'RECOMMENDED'}
                        </span>
                      ) : (
                        <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--dark-quiet)' }}>
                          {MODE_TIME[modeKey]}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 700,
                        marginBottom: '8px',
                        color: isRec ? '#1D4B3B' : '#A7F3D0',
                      }}
                    >
                      {cfg.targetNodes} {t.depthSection.nodes} · {MODE_TIME[modeKey]}
                    </div>
                    <p
                      style={{
                        fontSize: '14px',
                        margin: 0,
                        lineHeight: 1.52,
                        color: isRec ? '#4B5563' : 'var(--dark-quiet)',
                      }}
                    >
                      {itDesc}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="oa-btn"
                    style={{
                      background: isRec ? '#1D4B3B' : '#FFFFFF',
                      color: isRec ? '#FFFFFF' : '#15251E',
                      fontWeight: 700,
                    }}
                    onClick={() => handleLaunch(cfg.mode)}
                  >
                    {t.depthSection.begin} {cfg.label} →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </Shell>
  );
}
