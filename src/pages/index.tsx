import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowRight, Clock } from 'lucide-react';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { CardStackShowcase } from '@/components/home/CardStackShowcase';
import {
  HomeAccuracySection,
  HomePortraitSection,
  HomeResultShowcase,
} from '@/components/home/HomeSections';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal, staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { AxisDefinition, TestMode, TheoreticalAnchor } from '@/engine/dag/types';
import { rankTheoreticalAnchors } from '@/engine/math/projection';
import { useOpenAxesStore } from '@/engine/state/store';
import { AXIS_IT, MODE_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const AXES = coreAxes as AxisDefinition[];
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
      {/* Band 1 — Hero: Mode Launcher Cards (left) + Result Preview Stage (right) */}
      <section className="oa-hero-grid" style={{ paddingBottom: 'clamp(44px, 6vw, 72px)' }}>
        <div>
          <h1
            className="oa-serif oa-hero-stagger"
            style={{
              margin: '0 0 14px',
              fontSize: 'clamp(36px, 4.8vw, 56px)',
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

          {/* 3 Stacked Mode Launch Cards */}
          <div className="oa-hero-stagger oa-d2" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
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
                    padding: '14px 18px',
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
                        width: '34px',
                        height: '34px',
                        borderRadius: '10px',
                        background: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', alignItems: 'center' }}>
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
              {isIt ? 'Archivio (18 test) →' : 'Archive (18 tests) →'}
            </Link>
            <Link
              href="/atlas"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '13.5px',
                fontWeight: 600,
                color: 'var(--quiet)',
              }}
            >
              {isIt ? 'Esplora Atlante →' : 'Explore Atlas →'}
            </Link>
          </div>
        </div>

        {/* Right Showcase Stage with 3-Profile Switcher */}
        <div
          className="oa-card oa-hero-stagger oa-d3"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            borderRadius: '24px',
            padding: '22px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--quiet)' }}>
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
                    padding: '5px 12px',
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

      {/* Band 2 — What Makes OpenAxes Different (6 Real Advantages, Borderless 3×2) */}
      <HomePortraitSection />

      {/* Band 3 — 12Axes-Inspired 2-Column Live Result Showcase */}
      <HomeResultShowcase />

      {/* Band 4 — The 6 Core Axes / Main Values (Large Icons & Clean Poles) */}
      <section
        ref={axesView.ref}
        data-reveal-group={axesView.state}
        id="axes"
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
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.6vw, 42px)', margin: 0, lineHeight: 1.08 }}>
            {isIt ? (
              <>
                I <em>6 valori principali</em>.
              </>
            ) : (
              <>
                The <em>6 core axes</em>.
              </>
            )}
          </h2>
          <Link
            href="/atlas"
            style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-em)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            {isIt ? 'Atlante completo →' : 'Full Atlas →'}
          </Link>
        </div>

        {/* Bold 6-segment telescoping colored bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            height: '8px',
            borderRadius: '999px',
            overflow: 'hidden',
            marginBottom: '22px',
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

        <div className="oa-grid-3" style={{ gap: '18px' }}>
          {AXES.map((axis, idx) => {
            const it = isIt ? AXIS_IT[axis.name] : null;
            return (
              <div
                key={axis.id}
                className="oa-card oa-card-hover oa-stagger-item"
                style={staggerStyle(idx + 1, {
                  padding: '26px 24px',
                  borderRadius: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  minWidth: 0,
                })}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span
                    className="oa-icon-pop"
                    style={staggerStyle(idx + 1, {
                      width: '54px',
                      height: '54px',
                      borderRadius: '14px',
                      background: AXIS_COLORS[axis.name],
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    })}
                  >
                    <AxisIcon axis={axis.name} size={28} color="#FFFFFF" strokeWidth={2.05} />
                  </span>
                  <span className="oa-mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--quiet)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: '22px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.18 }}>
                    {it ? it.name : axis.name}
                  </h3>
                  <div
                    style={{
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 11px',
                      borderRadius: '10px',
                      background: 'var(--card-soft)',
                      border: '1px solid var(--card-border)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--quiet)',
                      lineHeight: 1.35,
                    }}
                  >
                    <span>{it ? it.negative_pole : axis.negative_pole}</span>
                    <span style={{ color: 'var(--accent-em)', fontWeight: 700 }}>↔</span>
                    <span>{it ? it.positive_pole : axis.positive_pole}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Band 5 — Verified Accuracy Chart */}
      <HomeAccuracySection />

      {/* Band 6 — Enlarged Interactive Archive Card-Stack Showcase */}
      <ScrollReveal>
        <section className="oa-home-sec" style={{ padding: '56px 0 64px', borderTop: '1px solid var(--hair)' }}>
          <CardStackShowcase />
        </section>
      </ScrollReveal>

      {/* Band 7 — Full-Bleed Dark Forest Depth Selector (flush against dark footer) */}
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
