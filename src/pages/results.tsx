import Link from 'next/link';
import { CompassProjection } from '@/components/canvas/CompassProjection';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { SpiderTopology } from '@/components/canvas/SpiderTopology';
import { TreeTopology } from '@/components/canvas/TreeTopology';
import { UncertaintyBoundary } from '@/components/canvas/UncertaintyBoundary';
import { Shell } from '@/components/layout/Shell';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { TheoreticalAnchor } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { projectToCompass, rankTheoreticalAnchors } from '@/engine/math/projection';
import { vectorToRecord } from '@/engine/math/vector';
import { useOpenAxesStore } from '@/engine/state/store';
import { RECAL_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function ResultsPage() {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;

  const {
    mode,
    positions,
    doubt,
    responses,
    recalibrationEvents,
    resetSession,
  } = useOpenAxesStore();

  const rankedAnchors = rankTheoreticalAnchors(positions, doubt, ANCHORS);
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);
  const modeCfg = MODE_CONFIGS[mode];

  const handleExportJson = () => {
    const payload = {
      framework: 'OpenAxes',
      mode: modeCfg.label,
      nodesEvaluated: responses.length,
      trunkCoherencePct: Number(coherence.toFixed(1)),
      meanDoubtPct: Number(meanDoubt.toFixed(1)),
      canopyCompass: compass,
      positionVector: vectorToRecord(positions),
      doubtVector: vectorToRecord(doubt),
      responses,
      revisionGrafts: recalibrationEvents,
      topAnchors: rankedAnchors.slice(0, 5).map((m) => ({
        label: m.anchor.label,
        thinker: m.anchor.thinker_name,
        distance: Number(m.distance.toFixed(2)),
        confidenceScore: Number(m.confidenceScore.toFixed(1)),
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${mode}-tree.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Shell>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <h1
            className="oa-serif"
            style={{ margin: '0 0 0.25rem', fontSize: 'clamp(30px, 4vw, 42px)' }}
          >
            {t.titleStart}
            <em>{t.titleEm}</em>.
          </h1>
          <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}>
            {modeCfg.label} · {responses.length} {t.nodes} · {t.coherence}: {coherence.toFixed(0)}% ·{' '}
            {t.grafts}: {recalibrationEvents.length}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="oa-btn oa-btn-secondary" onClick={handleExportJson}>
            {t.exportJson}
          </button>
          <Link href="/" className="oa-btn oa-btn-primary" onClick={() => resetSession()}>
            {t.newEval}
          </Link>
        </div>
      </div>

      {/* 1. Primary Result: Shareable Result Card + Closest Thinkers */}
      <div className="oa-grid-2" style={{ marginBottom: '2rem', alignItems: 'start' }}>
        <ShareResultCard
          modeLabel={modeCfg.label}
          positions={positions}
          doubt={doubt}
          rankedAnchors={rankedAnchors}
          graftCount={recalibrationEvents.length}
        />

        <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '24px' }}>
            {t.closestTitle}
          </h3>

          {rankedAnchors.slice(0, 5).map((match, idx) => (
            <div
              key={match.anchor.anchor_id}
              style={{
                padding: '0.85rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                border: idx === 0 ? '1.5px solid var(--ink)' : '1px solid var(--hair)',
                display: 'flex',
                gap: '0.9rem',
                alignItems: 'center',
              }}
            >
              <img
                src={`${BASE_PATH}/portraits/${match.anchor.anchor_id}.jpg`}
                alt={match.anchor.thinker_name}
                width={56}
                height={56}
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  flexShrink: 0,
                }}
              />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <strong>
                    {match.anchor.thinker_name} · {match.anchor.label}
                  </strong>
                  <span className="oa-mono" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    {Math.round(match.confidenceScore)}%
                  </span>
                </div>

                <div style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}>
                  {match.anchor.thinker_role} · {match.anchor.school_of_thought}
                </div>

                <div
                  className="oa-mono"
                  style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '0.2rem' }}
                >
                  {match.anchor.primary_texts[0]}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Dedicated Full-Width Process Section: Navigable Epistemic Tree */}
      <section style={{ marginBottom: '2rem' }}>
        <article className="oa-card">
          <header
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '12px',
              marginBottom: '1rem',
            }}
          >
            <div>
              <span
                className="oa-mono"
                style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}
              >
                {t.processTag}
              </span>
              <h2 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '28px' }}>
                {t.treeTitleStart}
                <em>{t.treeTitleEm}</em>
              </h2>
            </div>

            <div
              className="oa-mono"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.74rem', color: 'var(--quiet)' }}
            >
              <span><span style={{ color: '#26342e' }}>●</span> {t.confirmed}</span>
              <span><span style={{ color: '#b85d3b' }}>●</span> {t.revisedGraft}</span>
              <span><span style={{ color: '#d69e36' }}>●</span> {t.openTension}</span>
            </div>
          </header>

          <TreeTopology
            responses={responses}
            recalibrationEvents={recalibrationEvents}
            positions={positions}
            doubt={doubt}
          />
        </article>
      </section>

      {/* 3. Compass, Axis Breakdown & Polar Profile */}
      <div className="oa-grid-2" style={{ marginBottom: '1.5rem' }}>
        <CompassProjection positions={positions} doubt={doubt} topAnchors={rankedAnchors} />
        <UncertaintyBoundary positions={positions} doubt={doubt} />
      </div>

      <div className="oa-grid-2">
        <SpiderTopology positions={positions} doubt={doubt} />

        <div className="oa-card">
          <h3 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '22px' }}>
            {t.grafts}
          </h3>
          {recalibrationEvents.length === 0 ? (
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              {t.noGrafts}
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {recalibrationEvents.map((ev) => (
                <div
                  key={ev.rule_id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    background: 'var(--bg-elevated)',
                    borderLeft: '3px solid var(--accent-crimson)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      color: 'var(--accent-crimson)',
                    }}
                  >
                    {t.triggeredBy} “{ev.triggered_by_choice}”
                  </div>
                  <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>
                    {locale === 'it' ? RECAL_IT[ev.rule_id] ?? ev.description : ev.description}
                  </p>
                  <div className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--quiet)' }}>
                    {ev.applied_updates
                      .map(
                        (u) =>
                          `${u.axis}: ${(u.recalibration_factor * 100).toFixed(0)}, +${u.uncertainty_penalty.toFixed(0)}% doubt`
                      )
                      .join(' | ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
