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
    startSession,
    submitChoice,
  } = useOpenAxesStore();

  useEffect(() => {
    if (status === 'completed') {
      void router.push('/results');
    }
  }, [status, router]);

  const currentNode = currentNodeId ? dag.nodeMap.get(currentNodeId) : undefined;
  const coherence = Math.max(0, 100 - computeAggregateMeanDoubt(doubt));

  return (
    <Shell>
      {status === 'idle' || !currentNode ? (
        <div className="oa-card" style={{ maxWidth: '640px', margin: '2rem auto', textAlign: 'center' }}>
          <h1 style={{ marginTop: 0 }}>Start a Diagnostic Tree</h1>
          <p className="oa-muted">
            Choose a depth below. Every answer selects a philosophical premise and shapes the
            branches ahead.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '1.25rem' }}>
            <button type="button" className="oa-btn oa-btn-primary" onClick={() => startSession('bodhi')}>
              Bodhi (18 Nodes)
            </button>
            <button type="button" className="oa-btn oa-btn-secondary" onClick={() => startSession('irminsul')}>
              Irminsul (30 Nodes)
            </button>
            <button type="button" className="oa-btn oa-btn-secondary" onClick={() => startSession('yggdrasil')}>
              Yggdrasil (48 Nodes)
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
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 2fr) minmax(250px, 1fr)',
              gap: '1.25rem',
              alignItems: 'start',
            }}
          >
            <QuestionCard node={currentNode} onSubmit={submitChoice} />

            <aside className="oa-card" style={{ padding: '1.2rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.8rem',
                }}
              >
                <strong style={{ fontSize: '0.92rem' }}>Live Canopy &amp; Trunk</strong>
                <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-primary)' }}>
                  Coherence {coherence.toFixed(0)}%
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
                        fontSize: '0.8rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        paddingBottom: '0.35rem',
                      }}
                    >
                      <span className="oa-muted">{axis}</span>
                      <span className="oa-mono">
                        {p >= 0 ? `+${p.toFixed(0)}` : p.toFixed(0)}{' '}
                        <span style={{ color: 'var(--text-muted)' }}>({d.toFixed(0)}% doubt)</span>
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: '1rem' }}>
                <Link href="/results" className="oa-btn oa-btn-secondary" style={{ width: '100%', fontSize: '0.82rem' }}>
                  View Tree So Far
                </Link>
              </div>
            </aside>
          </div>
        </div>
      )}
    </Shell>
  );
}
