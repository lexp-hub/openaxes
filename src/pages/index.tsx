import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowRight } from 'lucide-react';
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

const FORMAT_META: Record<
  TestMode,
  { time: string; label_en: string; label_it: string; cta_en: string; cta_it: string }
> = {
  bodhi: {
    time: '5 min',
    label_en: 'Quick',
    label_it: 'Breve',
    cta_en: 'Start Quick →',
    cta_it: 'Avvia Breve →',
  },
  irminsul: {
    time: '12 min',
    label_en: 'Standard',
    label_it: 'Standard',
    cta_en: 'Start Standard →',
    cta_it: 'Avvia Standard →',
  },
  yggdrasil: {
    time: '25 min',
    label_en: 'Deep',
    label_it: 'Completo',
    cta_en: 'Start Deep →',
    cta_it: 'Avvia Completo →',
  },
};

const HERO_SAMPLE_POSITIONS = new Float64Array([78, -74, 72, 28, 66, 74]);
const HERO_SAMPLE_DOUBT = new Float64Array([14, 18, 16, 26, 20, 14]);
const HERO_SAMPLE_ANCHORS = rankTheoreticalAnchors(HERO_SAMPLE_POSITIONS, HERO_SAMPLE_DOUBT, ANCHORS);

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
  const axesView = useInView<HTMLElement>();
  const depthView = useInView<HTMLElement>();

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  const hasInterruptedTest = status === 'in_progress' && visitedNodeIds.length > 0;
  const totalTarget = MODE_CONFIGS[mode].targetNodes;

  const handleLaunch = (targetMode: TestMode) => {
    startSession(targetMode);
    void router.push('/evaluate');
  };

  return (
    <Shell flushBottom>
      {/* Band 1 — Hero: Single Clear Primary CTA (left) + Flagship Preview Poster (right) */}
      <section className="oa-hero-grid" style={{ paddingBottom: 'clamp(44px, 6vw, 72px)' }}>
        <div>
          <h1
            className="oa-serif oa-hero-stagger"
            style={{
              margin: '0 0 16px',
              fontSize: 'clamp(38px, 4.9vw, 58px)',
              lineHeight: 1.04,
            }}
          >
            {t.hero.titleStart}
            <em>{t.hero.titleEm}</em>.
          </h1>

          <p
            className="oa-muted oa-hero-stagger oa-d1"
            style={{
              fontSize: '16.5px',
              margin: '0 0 26px',
              maxWidth: '460px',
              lineHeight: 1.56,
            }}
          >
            {t.hero.subtitle}
          </p>

          {hasInterruptedTest && (
            <div style={{ marginBottom: '12px', maxWidth: '420px' }}>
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
                  {t.hero.resumeBtn} ({visitedNodeIds.length}/{totalTarget} {isIt ? 'domande' : 'questions'})
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="oa-hero-stagger oa-d2" style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'flex-start' }}>
            <button
              type="button"
              onClick={() => handleLaunch('irminsul')}
              className="oa-btn oa-btn-primary"
              style={{
                padding: '15px 26px',
                fontSize: '15.5px',
                fontWeight: 700,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <span>{isIt ? 'Inizia il test consigliato · ~12 min' : 'Start recommended test · ~12 min'}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>

            <span style={{ fontSize: '13px', color: 'var(--quiet)' }}>
              {isIt ? '72 domande · Nessun account richiesto' : '72 questions · No account required'}
            </span>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 22px', alignItems: 'center', marginTop: '4px' }}>
              <a
                href="#depth"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: 'var(--accent-em)',
                }}
              >
                {isIt ? 'Scegli la durata (5 / 12 / 25 min) ↓' : 'Choose depth (5 / 12 / 25 min) ↓'}
              </a>
              <Link
                href="/tests"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: 'var(--quiet)',
                }}
              >
                {isIt ? 'Esplora i 18 test →' : 'Browse Archive (18 tests) →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Right Showcase Stage — single flagship preview */}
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
              {isIt ? 'Anteprima risultato' : 'Result preview'}
            </span>
            <Link
              href="/results?demo=1"
              className="oa-btn oa-btn-secondary"
              style={{ padding: '7px 14px', fontSize: '12.5px' }}
            >
              {isIt ? 'Vedi esempio →' : 'View sample →'}
            </Link>
          </div>
          <Link
            href="/results?demo=1"
            style={{ display: 'flex', justifyContent: 'center', width: '100%' }}
            aria-label={isIt ? 'Apri il dossier interattivo di esempio' : 'Open interactive sample dossier'}
          >
            <ShareResultCard
              modeLabel="Yggdrasil"
              positions={HERO_SAMPLE_POSITIONS}
              doubt={HERO_SAMPLE_DOUBT}
              rankedAnchors={HERO_SAMPLE_ANCHORS}
              graftCount={1}
              defaultFormat="horizontal"
              previewOnly
            />
          </Link>
        </div>
      </section>

      {/* Band 2 — What Makes OpenAxes Different (6 Real Advantages, Borderless 3×2) */}
      <HomePortraitSection />

      {/* Band 3 — Two-Tier Editorial Result Showcase (only interactive 3-profile switcher) */}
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
            {isIt ? 'I 6 valori principali.' : 'The 6 core axes.'}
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

      {/* Band 6 — Interactive Archive Card-Stack Showcase */}
      <ScrollReveal>
        <section className="oa-home-sec" style={{ padding: '56px 0 64px', borderTop: '1px solid var(--hair)' }}>
          <CardStackShowcase />
        </section>
      </ScrollReveal>

      {/* Band 7 — Single Dedicated Depth Selector Band (flush against dark footer) */}
      <section id="depth" ref={depthView.ref} data-reveal-group={depthView.state} className="oa-band-full-dark">
        <div className="oa-band-full-inner">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.8vw, 42px)', margin: '0 0 10px', color: '#FFFFFF' }}>
            {isIt ? (
              <>
                Scegli la tua <em>profondità</em>.
              </>
            ) : (
              <>
                Choose your <em>depth</em>.
              </>
            )}
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 32px', maxWidth: '520px', fontSize: '15.5px' }}>
            {isIt
              ? 'Le stesse tre durate valgono per OpenAxes e per ogni test dell’Archivio.'
              : 'The same three lengths apply to OpenAxes and every test in the Archive.'}
          </p>

          <div className="oa-grid-3">
            {MODES.map((modeKey, idx) => {
              const cfg = MODE_CONFIGS[modeKey];
              const fmt = FORMAT_META[modeKey];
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
                    gap: '22px',
                    padding: '26px',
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
                        marginBottom: '8px',
                      }}
                    >
                      <h3 style={{ margin: 0, fontSize: '25px', fontWeight: 800, letterSpacing: '-0.02em', color: isRec ? '#15211C' : '#FFFFFF', lineHeight: 1.15 }}>
                        {fmt.time} · {isIt ? fmt.label_it : fmt.label_en}
                      </h3>
                      {isRec && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: '999px',
                            background: '#1D4B3B',
                            color: '#FFFFFF',
                            letterSpacing: '0.04em',
                            flexShrink: 0,
                          }}
                        >
                          {isIt ? 'CONSIGLIATO' : 'RECOMMENDED'}
                        </span>
                      )}
                    </div>
                    <div
                      className="oa-mono"
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        marginBottom: '12px',
                        color: isRec ? '#1D4B3B' : '#A7F3D0',
                      }}
                    >
                      {cfg.label} · {cfg.targetNodes} {isIt ? 'domande' : 'questions'}
                    </div>
                    <p
                      style={{
                        fontSize: '14px',
                        margin: 0,
                        lineHeight: 1.54,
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
                    {isIt ? fmt.cta_it : fmt.cta_en}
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
