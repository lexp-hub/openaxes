import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { Shell } from '@/components/layout/Shell';
import { BranchIndicator } from '@/components/questionnaire/BranchIndicator';
import { QuestionCard } from '@/components/questionnaire/QuestionCard';
import { CORE_AXES_ORDER } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { useOpenAxesStore } from '@/engine/state/store';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

export default function EvaluatePage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].evaluate;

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
    hydrateCheckpoint,
  } = useOpenAxesStore();

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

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
          <h1 style={{ marginTop: 0 }}>{t.startTitle}</h1>
          <p className="oa-muted">{t.startSubtitle}</p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '1.25rem' }}>
            <button type="button" className="oa-btn oa-btn-primary" onClick={() => startSession('bodhi')}>
              Bodhi (30)
            </button>
            <button type="button" className="oa-btn oa-btn-secondary" onClick={() => startSession('irminsul')}>
              Irminsul (72)
            </button>
            <button type="button" className="oa-btn oa-btn-secondary" onClick={() => startSession('yggdrasil')}>
              Yggdrasil (135)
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

          <div className="oa-eval-grid">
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
                <strong style={{ fontSize: '0.92rem' }}>{t.liveTitle}</strong>
                <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-primary)' }}>
                  {t.coherence} {coherence.toFixed(0)}%
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {CORE_AXES_ORDER.map((axis, idx) => {
                  const p = positions[idx] ?? 0;
                  const d = doubt[idx] ?? 100;
                  const axisLabel = locale === 'it' ? AXIS_IT[axis].name : axis;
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
                      <span className="oa-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <AxisIcon axis={axis} size={14} color={AXIS_COLORS[axis]} />
                        {axisLabel}
                      </span>
                      <span className="oa-mono">
                        {p >= 0 ? `+${p.toFixed(0)}` : p.toFixed(0)}{' '}
                        <span style={{ color: 'var(--text-muted)' }}>({d.toFixed(0)}% {t.doubt})</span>
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: '1rem' }}>
                <Link href="/results" className="oa-btn oa-btn-secondary" style={{ width: '100%', fontSize: '0.82rem' }}>
                  {t.viewTree}
                </Link>
              </div>
            </aside>
          </div>
        </div>
      )}
    </Shell>
  );
}
