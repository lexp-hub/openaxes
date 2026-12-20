import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { CardStackShowcase } from '@/components/home/CardStackShowcase';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { Shell } from '@/components/layout/Shell';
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

  return (
    <Shell>
      {/* 1. Clean Hero focused on OpenAxes */}
      <section className="oa-hero-grid">
        <div>
          <h1
            className="oa-serif"
            style={{
              margin: '0 0 18px',
              fontSize: 'clamp(38px, 5vw, 60px)',
              lineHeight: 1.06,
            }}
          >
            {t.hero.titleStart}
            <em>{t.hero.titleEm}</em>.
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '17px',
              margin: '0 0 26px',
              maxWidth: '430px',
              lineHeight: 1.56,
            }}
          >
            {t.hero.subtitle}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {hasInterruptedTest && (
              <Link
                href="/evaluate"
                className="oa-btn oa-btn-primary"
                style={{
                  background: '#9E4B2F',
                  borderColor: '#9E4B2F',
                  color: '#FFFFFF',
                }}
              >
                {t.hero.resumeBtn} ({visitedNodeIds.length}/{totalTarget}) →
              </Link>
            )}
            <button
              type="button"
              className={hasInterruptedTest ? 'oa-btn oa-btn-secondary' : 'oa-btn oa-btn-primary'}
              onClick={() => handleLaunch('bodhi')}
            >
              {t.hero.startBtn}
            </button>
            <Link href="/tests" className="oa-btn oa-btn-secondary">
              {t.hero.axesBtn}
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <Link
            href="/results?demo=1"
            style={{ display: 'block', width: '100%' }}
            aria-label={
              locale === 'it'
                ? 'Apri il dossier interattivo di esempio'
                : 'Open interactive sample dossier'
            }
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
          <Link
            href="/results?demo=1"
            className="oa-mono"
            style={{ fontSize: '12px', color: 'var(--quiet)' }}
          >
            {locale === 'it' ? 'Vedi esempio risultato →' : 'View sample result →'}
          </Link>
        </div>
      </section>

      {/* 2. Interactive Card-Stack Showcase Carousel */}
      <section style={{ padding: '44px 0 56px', borderTop: '1px solid var(--hair)' }}>
        <CardStackShowcase />
      </section>

      {/* 3. The 6 Core Axes */}
      <section id="axes" style={{ padding: '52px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
          {t.axesSection.titleStart}
          <em>{t.axesSection.titleEm}</em>.
        </h2>

        <div className="oa-grid-2">
          {AXES.map((axis, idx) => {
            const it = locale === 'it' ? AXIS_IT[axis.name] : null;
            return (
              <div key={axis.id} className="oa-card oa-card-hover" style={{ padding: '20px' }}>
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
      </section>

      {/* 4. Universal Depth Modes (Bodhi / Irminsul / Yggdrasil) */}
      <section style={{ padding: '16px 0 48px' }}>
        <div className="oa-band-dark">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 8px' }}>
            {t.depthSection.titleStart}
            <em>{t.depthSection.titleEm}</em>.
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 26px', maxWidth: '520px', fontSize: '15px' }}>
            {locale === 'it'
              ? 'Le stesse tre lunghezze valgono per OpenAxes e per ogni test dell’Archivio.'
              : 'The same three lengths apply to OpenAxes and every test in the Archive.'}
          </p>

          <div className="oa-grid-3">
            {MODES.map((modeKey) => {
              const cfg = MODE_CONFIGS[modeKey];
              const itDesc = locale === 'it' ? MODE_IT[modeKey].description : cfg.description;
              return (
                <div
                  key={cfg.mode}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '18px',
                    padding: '20px',
                    borderRadius: '16px',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(232, 236, 230, 0.14)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        marginBottom: '8px',
                      }}
                    >
                      <h3 className="oa-serif" style={{ margin: 0, fontSize: '26px' }}>
                        {cfg.label}
                      </h3>
                      <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--dark-quiet)' }}>
                        {cfg.targetNodes} {t.depthSection.nodes}
                      </span>
                    </div>
                    <p className="oa-muted" style={{ fontSize: '14.5px', margin: 0 }}>
                      {itDesc}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="oa-btn"
                    style={{
                      background: '#ECEEEB',
                      color: '#172820',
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

      {/* 5. Minimal FAQ */}
      <section style={{ padding: '44px 0 12px', borderTop: '1px solid var(--hair)' }}>
        <div className="oa-grid-2" style={{ alignItems: 'start' }}>
          <div>
            <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 10px' }}>
              {t.faqSection.titleStart}
              <em>{t.faqSection.titleEm}</em>.
            </h2>
            <p className="oa-muted" style={{ margin: 0, fontSize: '15px', maxWidth: '340px' }}>
              {t.faqSection.subtitle}
            </p>
          </div>

          <div>
            {t.faqSection.items.map((item) => (
              <details key={item.q} className="oa-faq-item">
                <summary>
                  <span>{item.q}</span>
                  <span className="oa-mono" style={{ color: 'var(--quiet)' }}>+</span>
                </summary>
                <p className="oa-muted" style={{ margin: '10px 0 0', fontSize: '14.5px' }}>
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
