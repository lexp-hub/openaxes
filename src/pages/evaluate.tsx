import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { BranchIndicator } from '@/components/questionnaire/BranchIndicator';
import { QuestionCard } from '@/components/questionnaire/QuestionCard';
import { CORE_AXES_ORDER } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { useOpenAxesStore } from '@/engine/state/store';

export default function EvaluatePage() {
  const router = useRouter();
  const {
    mode,
    status,
    positions,
    doubt,
    dag,
    currentNodeId,
    visitedNodeIds,
    branchQueue,
    recalibrationEvents,
    lastTransitionMs,
    startSession,
    submitResponse,
  } = useOpenAxesStore();

  useEffect(() => {
    if (status === 'completed') {
      void router.push('/results');
    }
  }, [status, router]);

  const currentNode = currentNodeId ? dag.nodeMap.get(currentNodeId) : undefined;
  const meanDoubt = computeAggregateMeanDoubt(doubt);

  return (
    <Shell>
      {status === 'idle' || !currentNode ? (
        <div className="oa-card" style={{ maxWidth: '640px', margin: '2rem auto', textAlign: 'center' }}>
          <h1 style={{ marginTop: 0 }}>No Active Diagnostic Session</h1>
          <p className="oa-muted">
            Start a new Bodhi (24-node), Irminsul (60-node), or Yggdrasil (120-node)
            epistemic traversal locally in your browser.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '1.25rem' }}>
            <button type="button" className="oa-btn oa-btn-primary" onClick={() => startSession('bodhi')}>
              Start Bodhi (24)
            </button>
            <button type="button" className="oa-btn oa-btn-secondary" onClick={() => startSession('irminsul')}>
              Start Irminsul (60)
            </button>
            <button type="button" className="oa-btn oa-btn-secondary" onClick={() => startSession('yggdrasil')}>
              Start Yggdrasil (120)
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <BranchIndicator
            mode={mode}
            tier={currentNode.tier}
            visitedCount={visitedNodeIds.length}
            branchQueueLength={branchQueue.length}
            recalibrationCount={recalibrationEvents.length}
            lastTransitionMs={lastTransitionMs}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)',
              gap: '1.25rem',
              alignItems: 'start',
            }}
          >
            <QuestionCard node={currentNode} onSubmit={submitResponse} />

            <aside className="oa-card" style={{ padding: '1.15rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.8rem',
                }}
              >
                <strong style={{ fontSize: '0.92rem' }}>Live Vector Telemetry</strong>
                <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-secondary)' }}>
                  D̄={meanDoubt.toFixed(1)}%
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {CORE_AXES_ORDER.map((axis, idx) => {
                  const p = positions[idx] ?? 0;
                  const d = doubt[idx] ?? 100;
                  return (
                    <div
                      key={axis}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.78rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        paddingBottom: '0.35rem',
                      }}
                    >
                      <span className="oa-muted">{axis}</span>
                      <span className="oa-mono">
                        {p >= 0 ? `+${p.toFixed(1)}` : p.toFixed(1)}{' '}
                        <span style={{ color: 'var(--text-muted)' }}>({d.toFixed(0)}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                <Link href="/results" className="oa-btn oa-btn-secondary" style={{ width: '100%', fontSize: '0.82rem' }}>
                  Inspect Interim Topology
                </Link>
              </div>
            </aside>
          </div>
        </div>
      )}
    </Shell>
  );
}
