import Link from 'next/link';
import { CompassProjection } from '@/components/canvas/CompassProjection';
import { SpiderTopology } from '@/components/canvas/SpiderTopology';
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
  const compass = projectToCompass(positions);
  const modeCfg = MODE_CONFIGS[mode];

  const handleExportJson = () => {
    const payload = {
      framework: 'OpenAxes',
      version: '0.1.0',
      mode: modeCfg.label,
      nodesEvaluated: responses.length,
      aggregateMeanDoubt: Number(meanDoubt.toFixed(2)),
      compassProjection: compass,
      positionVector: vectorToRecord(positions),
      doubtVector: vectorToRecord(doubt),
      recalibrationEvents,
      topAnchors: rankedAnchors.slice(0, 5).map((m) => ({
        anchor_id: m.anchor.anchor_id,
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
    a.download = `openaxes-${mode}-profile.json`;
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
          <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.8rem' }}>
            Epistemic Topology &amp; Anchor Classification
          </h1>
          <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Mode: {modeCfg.label} · Nodes Evaluated: {responses.length} · Aggregate Doubt D̄:{' '}
            {meanDoubt.toFixed(1)}%
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="oa-btn oa-btn-secondary" onClick={handleExportJson}>
            Export Client JSON
          </button>
          <Link
            href="/"
            className="oa-btn oa-btn-primary"
            onClick={() => resetSession()}
          >
            New Evaluation
          </Link>
        </div>
      </div>

      <div className="oa-grid-2" style={{ marginBottom: '1.5rem' }}>
        <CompassProjection positions={positions} doubt={doubt} topAnchors={rankedAnchors} />
        <SpiderTopology positions={positions} doubt={doubt} />
      </div>

      <div className="oa-grid-2" style={{ marginBottom: '1.5rem' }}>
        <UncertaintyBoundary positions={positions} doubt={doubt} />

        <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>
            Closest Theoretical &amp; Academic Anchors
          </h3>

          {rankedAnchors.slice(0, 5).map((match, idx) => (
            <div
              key={match.anchor.anchor_id}
              style={{
                padding: '0.9rem',
                borderRadius: '8px',
                background: 'var(--bg-elevated)',
                border:
                  idx === 0
                    ? '1px solid var(--accent-primary)'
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
                  d={match.distance.toFixed(1)} · {match.confidenceScore.toFixed(0)}% fit
                </span>
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                {match.anchor.school_of_thought}
              </div>

              <div className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {match.anchor.primary_texts.join(' · ')}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="oa-card">
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
          Retroactive Recalibration Audit Log
        </h3>
        {recalibrationEvents.length === 0 ? (
          <p className="oa-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            No retroactive recalibration rules were triggered during this session (recalibration is
            disabled in Bodhi mode and activates on deep-branch tensions in Irminsul and Yggdrasil).
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {recalibrationEvents.map((ev) => (
              <div
                key={ev.rule_id}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  background: 'var(--bg-elevated)',
                  borderLeft: '3px solid var(--accent-amber)',
                }}
              >
                <div className="oa-mono" style={{ fontSize: '0.78rem', color: 'var(--accent-amber)' }}>
                  {ev.rule_id} (triggered by {ev.triggered_by_node})
                </div>
                <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>{ev.description}</p>
                <div className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {ev.applied_updates
                    .map(
                      (u) =>
                        `${u.axis}: shift ${(u.recalibration_factor * 100).toFixed(0)}, +${u.uncertainty_penalty.toFixed(0)}% doubt`
                    )
                    .join(' | ')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
