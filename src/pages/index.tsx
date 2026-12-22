import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowRight, Check, Clock } from 'lucide-react';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { CardStackShowcase } from '@/components/home/CardStackShowcase';
import {
  HomeAccuracySection,
  HomeHowItWorksBand,
  HomePortraitSection,
  HomeSpectrumSection,
} from '@/components/home/HomeSections';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { Shell } from '@/components/layout/Shell';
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

const DOMAIN_ORDER: SubAxisDomain[] = ['governance', 'economy', 'society', 'future_planet'];
const DOMAIN_LABELS: Record<SubAxisDomain, { en: string; it: string }> = {
  governance: { en: 'Governance & Power', it: 'Governance e Potere' },
  economy: { en: 'Economy & Property', it: 'Economia e Proprietà' },
  society: { en: 'Society & Justice', it: 'Società e Giustizia' },
  future_planet: { en: 'Future & Planet', it: 'Futuro e Pianeta' },
};

const SAMPLE_POSITIONS = new Float64Array([78, -74, 72, 28, 66, 74]);
const SAMPLE_DOUBT = new Float64Array([14, 18, 16, 26, 20, 14]);
const SAMPLE_ANCHORS = rankTheoreticalAnchors(SAMPLE_POSITIONS, SAMPLE_DOUBT, ANCHORS);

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

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  const hasInterruptedTest = status === 'in_progress' && visitedNodeIds.length > 0;
  const totalTarget = MODE_CONFIGS[mode].targetNodes;

  const handleLaunch = (targetMode: TestMode) => {
    startSession(targetMode);
    void router.push('/evaluate');
  };

  const trustItems = isIt
    ? ['Gratis', 'Anonimo', '100% locale', 'Open source']
    : ['Free', 'Anonymous', '100% local', 'Open source'];

  return (
    <Shell>
      {/* 1. Hero: Mode Launcher Cards (left) + Compact Dark Poster Showcase (right) */}
      <section className="oa-hero-grid" style={{ paddingBottom: 'clamp(36px, 5vh, 58px)' }}>
        <div>
          <h1
            className="oa-serif"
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
            className="oa-muted"
            style={{
              fontSize: '16.5px',
              margin: '0 0 22px',
              maxWidth: '460px',
              lineHeight: 1.54,
            }}
          >
            {t.hero.subtitle}
          </p>

          {hasInterruptedTest && (
            <div style={{ marginBottom: '14px' }}>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
            {MODES.map((modeKey) => {
              const cfg = MODE_CONFIGS[modeKey];
              const recommended = modeKey === 'irminsul';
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
                    background: recommended ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)',
                    border: recommended ? '1.5px solid #1D4B3B' : '1px solid var(--hair-strong)',
                    textAlign: 'left',
                    transition: 'transform 0.15s ease, background-color 0.15s ease',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        className="oa-mono"
                        style={{ fontSize: '11px', fontWeight: 700, color: '#1D4B3B', letterSpacing: '0.05em' }}
                      >
                        {cfg.label.toUpperCase()}
                      </span>
                      {recommended && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: '#1D4B3B',
                            color: '#FFFFFF',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {isIt ? 'CONSIGLIATO' : 'RECOMMENDED'}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>
                      {cfg.targetNodes}{' '}
                      <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#6B7280' }}>
                        {t.depthSection.nodes}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#4B5563',
                      }}
                    >
                      <Clock size={13} aria-hidden="true" />
                      {MODE_TIME[modeKey]}
                    </span>
                    <span
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '9px',
                        background: recommended ? '#1D4B3B' : 'rgba(29, 75, 59, 0.12)',
                        color: recommended ? '#FFFFFF' : '#1D4B3B',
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

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '12px',
              fontSize: '12.5px',
              color: 'var(--quiet)',
              marginBottom: '10px',
            }}
          >
            {trustItems.map((item) => (
              <span key={item} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 500 }}>
                <Check size={13} color="#1D4B3B" strokeWidth={2.5} aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>

          <Link
            href="/tests"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#1D4B3B',
            }}
          >
            {isIt ? 'Esplora tutti i 18 test nell’Archivio →' : 'Browse all 18 tests in the Archive →'}
          </Link>
        </div>

        {/* Right Showcase Stage */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid var(--hair-strong)',
            borderRadius: '24px',
            padding: '18px 20px 22px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, color: '#4B5563' }}>
              {isIt ? '● ANTEPRIMA DOSSIER COMPLETO' : '● FULL DOSSIER PREVIEW'}
            </span>
            <Link
              href="/results?demo=1"
              className="oa-btn oa-btn-primary"
              style={{ padding: '7px 14px', fontSize: '12.5px', background: '#1D4B3B', borderColor: '#1D4B3B' }}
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
              positions={SAMPLE_POSITIONS}
              doubt={SAMPLE_DOUBT}
              rankedAnchors={SAMPLE_ANCHORS}
              graftCount={1}
              defaultFormat="horizontal"
              previewOnly
            />
          </Link>
        </div>
      </section>

      {/* 2. What Your Result Includes (6 Features) */}
      <HomePortraitSection />

      {/* 3. Dark Pine 3-Step "How It Works" Band */}
      <HomeHowItWorksBand />

      {/* 4. Empirical Scientific Accuracy Benchmark Chart */}
      <HomeAccuracySection />

      {/* 5. The 6 Core Axes + 12 Analytical Sub-Axes Overview */}
      <section id="axes" className="oa-home-sec" style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: '14px 36px',
            alignItems: 'end',
            marginBottom: '26px',
          }}
        >
          <div>
            <span
              className="oa-mono"
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#1D4B3B',
                marginBottom: '6px',
              }}
            >
              {isIt ? '— I SEI ASSI' : '— THE SIX AXES'}
            </span>
            <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', margin: 0 }}>
              {t.axesSection.titleStart}
              <em>{t.axesSection.titleEm}</em>.
            </h2>
          </div>
          <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.55 }}>
            {isIt
              ? 'Sei assi indipendenti con posizione firmata e dubbio epistemico, raffinati da dodici sotto-assi analitici su quattro domini.'
              : 'Six independent axes tracking signed position and epistemic doubt, refined by twelve analytical sub-axes across four domains.'}
          </p>
        </div>

        <div className="oa-grid-2" style={{ marginBottom: '20px' }}>
          {AXES.map((axis, idx) => {
            const it = isIt ? AXIS_IT[axis.name] : null;
            return (
              <div
                key={axis.id}
                className="oa-card oa-card-hover"
                style={{
                  padding: '20px',
                  background: 'rgba(255, 255, 255, 0.72)',
                  border: '1px solid var(--hair-strong)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <span
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '9px',
                      background: AXIS_COLORS[axis.name],
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AxisIcon axis={axis.name} size={17} color="#FFFFFF" strokeWidth={2.1} />
                  </span>
                  <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="oa-serif" style={{ margin: 0, fontSize: '23px' }}>
                    {it ? it.name : axis.name}
                  </h3>
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: 600, marginBottom: '6px' }}>
                  {it ? it.negative_pole : axis.negative_pole} ↔ {it ? it.positive_pole : axis.positive_pole}
                </div>
                <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>
                  {it ? it.description : axis.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* 12 Analytical Sub-Axes Compact 4-Domain Card */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid var(--hair-strong)',
            borderRadius: '20px',
            padding: '20px 22px',
          }}
        >
          <div style={{ marginBottom: '14px' }}>
            <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, color: '#1D4B3B' }}>
              {isIt ? '— 12 SOTTO-ASSI ANALITICI' : '— 12 ANALYTICAL SUB-AXES'}
            </span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
              gap: '16px',
            }}
          >
            {DOMAIN_ORDER.map((dom) => {
              const items = SUB_AXES.filter((s) => s.domain === dom);
              return (
                <div key={dom}>
                  <div
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      color: '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      marginBottom: '8px',
                    }}
                  >
                    {isIt ? DOMAIN_LABELS[dom].it : DOMAIN_LABELS[dom].en}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {items.map((sa) => (
                      <div key={sa.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '7px' }}>
                        <span
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '999px',
                            background: sa.color,
                            marginTop: '6px',
                            flexShrink: 0,
                          }}
                          aria-hidden="true"
                        />
                        <div style={{ fontSize: '12.8px', lineHeight: 1.35 }}>
                          <strong style={{ color: '#111827', display: 'block' }}>
                            {isIt ? sa.name_it : sa.name_en}
                          </strong>
                          <span style={{ color: '#6B7280', fontSize: '11.5px' }}>
                            {isIt ? sa.neg_pole_it : sa.neg_pole_en} ↔ {isIt ? sa.pos_pole_it : sa.pos_pole_en}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Political Spectrum (8 Families) */}
      <HomeSpectrumSection />

      {/* 7. Interactive Archive Card-Stack Showcase Carousel */}
      <section className="oa-home-sec" style={{ padding: '44px 0 56px', borderTop: '1px solid var(--hair)' }}>
        <CardStackShowcase />
      </section>

      {/* 8. Dark Depth Selector Band (Irminsul highlighted) */}
      <section style={{ padding: '12px 0 44px' }}>
        <div className="oa-band-dark">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 8px' }}>
            {t.depthSection.titleStart}
            <em>{t.depthSection.titleEm}</em>.
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 26px', maxWidth: '520px', fontSize: '15px' }}>
            {isIt
              ? 'Le stesse tre lunghezze valgono per OpenAxes e per ogni test dell’Archivio.'
              : 'The same three lengths apply to OpenAxes and every test in the Archive.'}
          </p>

          <div className="oa-grid-3">
            {MODES.map((modeKey) => {
              const cfg = MODE_CONFIGS[modeKey];
              const itDesc = isIt ? MODE_IT[modeKey].description : cfg.description;
              const isRec = modeKey === 'irminsul';
              return (
                <div
                  key={cfg.mode}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '18px',
                    padding: '22px',
                    borderRadius: '18px',
                    background: isRec ? '#FFFFFF' : 'rgba(255, 255, 255, 0.06)',
                    color: isRec ? '#111827' : 'inherit',
                    border: isRec ? '1px solid #FFFFFF' : '1px solid rgba(232, 236, 230, 0.14)',
                  }}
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
                      <h3 className="oa-serif" style={{ margin: 0, fontSize: '26px', color: isRec ? '#111827' : '#FFFFFF' }}>
                        {cfg.label}
                      </h3>
                      {isRec ? (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '3px 8px',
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
                        fontSize: '14px',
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
                        lineHeight: 1.5,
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
                      background: isRec ? '#1D4B3B' : '#ECEEEB',
                      color: isRec ? '#FFFFFF' : '#172820',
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

      {/* 9. Expanded FAQ (10 items) at the very bottom above footer */}
      <section className="oa-home-sec" style={{ padding: '48px 0 40px', borderTop: '1px solid var(--hair)' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: '24px 40px',
            alignItems: 'start',
          }}
        >
          <div>
            <span
              className="oa-mono"
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#1D4B3B',
                marginBottom: '6px',
              }}
            >
              {isIt ? '— DOMANDE FREQUENTI' : '— FAQ'}
            </span>
            <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', margin: '0 0 10px' }}>
              {t.faqSection.titleStart}
              <em>{t.faqSection.titleEm}</em>.
            </h2>
            <p className="oa-muted" style={{ margin: 0, fontSize: '15px', maxWidth: '340px' }}>
              {t.faqSection.subtitle}
            </p>
          </div>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.72)',
              border: '1px solid var(--hair-strong)',
              borderRadius: '20px',
              padding: '4px 22px',
            }}
          >
            {t.faqSection.items.map((item, idx) => (
              <details
                key={item.q}
                className="oa-faq-item"
                style={idx === 0 ? { borderTop: 'none' } : undefined}
              >
                <summary>
                  <span>{item.q}</span>
                  <span className="oa-mono" style={{ color: '#1D4B3B', fontWeight: 700 }}>+</span>
                </summary>
                <p className="oa-muted" style={{ margin: '10px 0 0', fontSize: '14.5px', lineHeight: 1.55 }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}
