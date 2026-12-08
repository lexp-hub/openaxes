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

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function ResultsPage() {
  const {
    mode,
    dag,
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
          <h1 className="oa-serif" style={{ margin: '0 0 0.25rem', fontSize: 'clamp(30px, 4vw, 42px)' }}>
            Your Epistemic <em>Result</em>.
          </h1>
          <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}>
            {modeCfg.label} · {responses.length} Nodes · Coherence: {coherence.toFixed(0)}% ·{' '}
            Revision Grafts: {recalibrationEvents.length}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="oa-btn oa-btn-secondary" onClick={handleExportJson}>
            Export JSON
          </button>
          <Link href="/" className="oa-btn oa-btn-primary" onClick={() => resetSession()}>
            New Evaluation
          </Link>
        </div>
      </div>

      {/* 1. Full-width Hero: Navigable Epistemic Tree (65%) + Connected Projected Compass (35%) */}
      <section className="oa-card" style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '0.5rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <h2 className="oa-serif" style={{ margin: 0, fontSize: '28px' }}>
              Navigable Epistemic Tree
            </h2>
            <span className="oa-muted" style={{ fontSize: '0.86rem' }}>
              Roots, coherence trunk, thematic branches, revision grafts, and canopy projection.
            </span>
          </div>
          <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
            Coherence {coherence.toFixed(0)}% · Click any node
          </span>
        </div>

        <div className="oa-tree-compass-grid">
          <div>
            <TreeTopology
              responses={responses}
              recalibrationEvents={recalibrationEvents}
              doubt={doubt}
              nodeMap={dag.nodeMap}
            />
          </div>

          <div className="oa-tree-compass-link">
            <CompassProjection
              positions={positions}
              doubt={doubt}
              topAnchors={rankedAnchors}
              embedded
            />
          </div>
        </div>
      </section>

      {/* 2. Dual-State Axis Coordinates & Revision Grafts */}
      <div className="oa-grid-2" style={{ marginBottom: '1.5rem', alignItems: 'start' }}>
        <UncertaintyBoundary positions={positions} doubt={doubt} />

        <div className="oa-card">
          <h3 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '22px' }}>
            Revision Grafts
          </h3>
          {recalibrationEvents.length === 0 ? (
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              No axiomatic contradictions triggered a revision graft in this session.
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
                    borderLeft: '3px solid #b85d3b',
                  }}
                >
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#b85d3b' }}>
                    Triggered by: “{ev.triggered_by_choice}”
                  </div>
                  <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>{ev.description}</p>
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

      {/* 3. Closest Thinkers & Anchors + 6-Axis Spider Profile */}
      <div className="oa-grid-2" style={{ marginBottom: '1.5rem', alignItems: 'start' }}>
        <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '24px' }}>
            Closest Thinkers &amp; Anchors
          </h3>

          {rankedAnchors.slice(0, 5).map((match, idx) => (
            <div
              key={match.anchor.anchor_id}
              style={{
                padding: '0.85rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                border:
                  idx === 0
                    ? '1.5px solid var(--ink)'
                    : '1px solid var(--hair)',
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

                <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '0.2rem' }}>
                  {match.anchor.primary_texts[0]}
                </div>
              </div>
            </div>
          ))}
        </div>

        <SpiderTopology positions={positions} doubt={doubt} />
      </div>

      {/* 4. Shareable Result Card (PNG) */}
      <ShareResultCard
        modeLabel={modeCfg.label}
        positions={positions}
        doubt={doubt}
        rankedAnchors={rankedAnchors}
        graftCount={recalibrationEvents.length}
        responses={responses}
        recalibrationEvents={recalibrationEvents}
      />
    </Shell>
  );
}
