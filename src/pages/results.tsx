import Link from 'next/link';
import { CompassProjection } from '@/components/canvas/CompassProjection';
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

export default function ResultsPage() {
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
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.85rem' }}>
            Your Epistemic Tree &amp; Canopy Synthesis
          </h1>
          <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {modeCfg.label} · {responses.length} Nodes · Trunk Coherence: {coherence.toFixed(0)}% ·{' '}
            Revision Grafts: {recalibrationEvents.length}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="oa-btn oa-btn-secondary" onClick={handleExportJson}>
            Export Tree JSON
          </button>
          <Link href="/" className="oa-btn oa-btn-primary" onClick={() => resetSession()}>
            New Evaluation
          </Link>
        </div>
      </div>

      {/* Primary Focus: Navigable Tree + Canopy Compass Synthesis */}
      <div className="oa-grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="oa-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Navigable Epistemic Tree</h3>
            <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Click any node to inspect
            </span>
          </div>
          <TreeTopology
            responses={responses}
            recalibrationEvents={recalibrationEvents}
            positions={positions}
            doubt={doubt}
          />
        </div>

        <CompassProjection positions={positions} doubt={doubt} topAnchors={rankedAnchors} />
      </div>

      {/* Canopy Breakdown & Academic Anchors */}
      <div className="oa-grid-2" style={{ marginBottom: '1.5rem' }}>
        <UncertaintyBoundary positions={positions} doubt={doubt} />
        <SpiderTopology positions={positions} doubt={doubt} />
      </div>

      <div className="oa-grid-2">
        <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Closest Theoretical Anchors</h3>

          {rankedAnchors.slice(0, 5).map((match, idx) => (
            <div
              key={match.anchor.anchor_id}
              style={{
                padding: '0.9rem',
                borderRadius: '10px',
                background: 'var(--bg-elevated)',
                border:
                  idx === 0
                    ? '1.5px solid var(--accent-primary)'
                    : '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.25rem',
                }}
              >
                <strong>
                  #{idx + 1} {match.anchor.label}
                </strong>
                <span
                  className="oa-mono"
                  style={{
                    fontSize: '0.78rem',
                    color: match.withinThreshold ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                  }}
                >
                  {match.confidenceScore.toFixed(0)}% fit
                </span>
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                {match.anchor.school_of_thought}
              </div>

              <div className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {match.anchor.primary_texts.join(' · ')}
              </div>
            </div>
          ))}
        </div>

        <div className="oa-card">
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
            Revision Grafts (Retroactive Recalibration)
          </h3>
          {recalibrationEvents.length === 0 ? (
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              No axiomatic contradictions triggered a revision graft in this session.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {recalibrationEvents.map((ev) => (
                <div
                  key={ev.rule_id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    background: 'var(--bg-elevated)',
                    borderLeft: '3px solid var(--accent-crimson)',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-crimson)' }}>
                    Triggered by: “{ev.triggered_by_choice}”
                  </div>
                  <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>{ev.description}</p>
                  <div className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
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
