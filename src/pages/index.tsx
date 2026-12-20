import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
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
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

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

  const sampleTop = SAMPLE_ANCHORS[0]!;

  return (
    <Shell>
      {/* 1. Hero */}
      <section className="oa-hero-grid">
        <div>
          <h1
            className="oa-serif"
            style={{
              margin: '0 0 20px',
              fontSize: 'clamp(38px, 5vw, 62px)',
              lineHeight: 1.06,
            }}
          >
            {t.hero.titleStart}
            <em>{t.hero.titleEm}</em>.
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '17.5px',
              margin: '0 0 28px',
              maxWidth: '450px',
              lineHeight: 1.58,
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
            <Link href="#axes" className="oa-btn oa-btn-secondary">
              {t.hero.axesBtn}
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <ShareResultCard
            modeLabel="Yggdrasil"
            positions={SAMPLE_POSITIONS}
            doubt={SAMPLE_DOUBT}
            rankedAnchors={SAMPLE_ANCHORS}
            graftCount={1}
            previewOnly
          />
        </div>
      </section>

      {/* 1b. Universal Toolkit Strip (OpenAxes DAG + OpenValues Tree + Universal Atlas) */}
      <section style={{ padding: '0 0 48px' }}>
        <div className="oa-grid-3" style={{ gap: '16px' }}>
          <Link href="/evaluate" className="oa-card oa-card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)', letterSpacing: '0.06em' }}>
              01 · {locale === 'it' ? 'DIAGNOSI ADATTIVA' : 'ADAPTIVE DAG'}
            </span>
            <strong style={{ fontSize: '18px' }}>OpenAxes DAG</strong>
            <span className="oa-muted" style={{ fontSize: '14px' }}>
              {locale === 'it'
                ? '18, 30 o 48 nodi ramificati con dubbio epistemico, innesti di revisione e dossier completo.'
                : '18, 30, or 48 branching nodes with epistemic doubt, revision grafts, and full dossier.'}
            </span>
          </Link>

          <Link href="/values" className="oa-card oa-card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)', letterSpacing: '0.06em' }}>
              02 · {locale === 'it' ? 'ALBERO DECISIONALE' : 'DECISION TREE'}
            </span>
            <strong style={{ fontSize: '18px' }}>OpenValues</strong>
            <span className="oa-muted" style={{ fontSize: '14px' }}>
              {locale === 'it'
                ? 'Percorso rapido a bivio (stile NeoValues) che individua ideologia, governo ideale e valori.'
                : 'Fast branching flowchart (NeoValues-style) mapping your ideology, government, and values.'}
            </span>
          </Link>

          <Link href="/atlas" className="oa-card oa-card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)', letterSpacing: '0.06em' }}>
              03 · {locale === 'it' ? 'ENCICLOPEDIA' : 'ENCYCLOPEDIA'}
            </span>
            <strong style={{ fontSize: '18px' }}>
              {locale === 'it' ? 'Atlante Universale' : 'Universal Atlas'}
            </strong>
            <span className="oa-muted" style={{ fontSize: '14px' }}>
              {locale === 'it'
                ? 'Esplora 16 ideologie, 12 forme di governo, 18 sistemi, 14 movimenti, 10 valori e 12 sottocategorie.'
                : 'Explore 16 ideologies, 12 forms of government, 18 systems, 14 movements, 10 values, and 12 sub-axes.'}
            </span>
          </Link>
        </div>
      </section>

      {/* 2. Complete Portrait Overview */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
            marginBottom: '32px',
          }}
        >
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: 0 }}>
            {t.portrait.titleStart}
            <em>{t.portrait.titleEm}</em>.
          </h2>
          <p className="oa-muted" style={{ margin: 0, maxWidth: '380px', fontSize: '15px' }}>
            {t.portrait.subtitle}
          </p>
        </div>

        <div className="oa-grid-3">
          {t.portrait.features.map((item) => (
            <div key={item.title} className="oa-card oa-card-hover" style={{ padding: '20px' }}>
              <strong style={{ display: 'block', marginBottom: '6px', fontSize: '16px' }}>
                {item.title}
              </strong>
              <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Light Result Preview */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
          {t.preview.titleStart}
          <em>{t.preview.titleEm}</em>
          {locale === 'en' ? ' looks like.' : '.'}
        </h2>

        <div className="oa-grid-2" style={{ alignItems: 'stretch' }}>
          <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)' }}>
                  {t.preview.exampleTag}
                </div>
                <h3 className="oa-serif" style={{ margin: '4px 0 0', fontSize: '28px' }}>
                  {sampleTop.anchor.label}
                </h3>
              </div>
              <span className="oa-pill" style={{ fontWeight: 700, color: 'var(--ink)' }}>
                {Math.round(sampleTop.confidenceScore)}% {t.preview.fit}
              </span>
            </div>

            <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>
              {t.preview.desc}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
              {t.preview.bars.map((b) => (
                <div key={b.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', marginBottom: '4px' }}>
                    <span>{b.label}</span>
                    <span className="oa-mono">{b.pct}%</span>
                  </div>
                  <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(47,50,47,0.1)', overflow: 'hidden' }}>
                    <div style={{ width: `${b.pct}%`, height: '100%', background: 'var(--ink)' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="oa-card" style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
            <img
              src={`${BASE_PATH}/portraits/${sampleTop.anchor.anchor_id}.jpg`}
              alt={sampleTop.anchor.thinker_name}
              width={110}
              height={110}
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '18px',
                objectFit: 'cover',
                objectPosition: 'top center',
                flexShrink: 0,
              }}
            />
            <div style={{ flex: '1 1 200px', minWidth: 0 }}>
              <div className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)' }}>
                {t.preview.thinkerTag}
              </div>
              <h3 className="oa-serif" style={{ margin: '4px 0', fontSize: '26px' }}>
                {sampleTop.anchor.thinker_name}
              </h3>
              <div style={{ fontSize: '14px', marginBottom: '8px' }}>
                {sampleTop.anchor.thinker_role} · {sampleTop.anchor.school_of_thought}
              </div>
              <div className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                {sampleTop.anchor.primary_texts.join(' · ')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Dark Band: How it works */}
      <section style={{ padding: '24px 0 56px' }}>
        <div className="oa-band-dark">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 12px' }}>
            {t.how.titleStart}
            <em>{t.how.titleEm}</em>.
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 32px', maxWidth: '560px', fontSize: '15.5px' }}>
            {t.how.subtitle}
          </p>

          <div className="oa-grid-3">
            {t.how.steps.map((s) => (
              <div
                key={s.n}
                style={{
                  paddingTop: '16px',
                  borderTop: '1px solid rgba(232, 236, 230, 0.16)',
                }}
              >
                <div className="oa-mono" style={{ fontSize: '12px', color: 'var(--dark-quiet)', marginBottom: '6px' }}>
                  {s.n}
                </div>
                <strong style={{ display: 'block', fontSize: '17px', marginBottom: '6px' }}>{s.t}</strong>
                <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. The 6 Axes */}
      <section id="axes" style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 32px' }}>
          {t.axesSection.titleStart}
          <em>{t.axesSection.titleEm}</em>.
        </h2>

        <div className="oa-grid-2">
          {AXES.map((axis, idx) => {
            const it = locale === 'it' ? AXIS_IT[axis.name] : null;
            return (
              <div key={axis.id} className="oa-card oa-card-hover" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '4px' }}>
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

      {/* 6. Explore Theoretical Anchors */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
          {t.anchorsSection.titleStart}
          <em>{t.anchorsSection.titleEm}</em>.
        </h2>

        <div className="oa-grid-3">
          {ANCHORS.slice(0, 6).map((a) => (
            <div
              key={a.anchor_id}
              className="oa-card oa-card-hover"
              style={{ display: 'flex', gap: '14px', alignItems: 'center', padding: '16px' }}
            >
              <img
                src={`${BASE_PATH}/portraits/${a.anchor_id}.jpg`}
                alt={a.thinker_name}
                width={52}
                height={52}
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '15px' }}>{a.label}</strong>
                <span className="oa-muted" style={{ fontSize: '13px' }}>{a.thinker_name}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FAQ */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <div className="oa-grid-2" style={{ alignItems: 'start' }}>
          <div>
            <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 12px' }}>
              {t.faqSection.titleStart}
              <em>{t.faqSection.titleEm}</em>.
            </h2>
            <p className="oa-muted" style={{ margin: 0, fontSize: '15px', maxWidth: '360px' }}>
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

      {/* 8. Dark Band: Select Depth */}
      <section style={{ paddingTop: '16px' }}>
        <div className="oa-band-dark">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
            {t.depthSection.titleStart}
            <em>{t.depthSection.titleEm}</em>.
          </h2>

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
                    borderRadius: '18px',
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

                  <div>
                    <button
                      type="button"
                      className="oa-btn"
                      style={{ background: '#d3d8d1', color: '#232d28', width: '100%' }}
                      onClick={() => handleLaunch(cfg.mode)}
                    >
                      {t.depthSection.begin} {cfg.label} →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </Shell>
  );
}
