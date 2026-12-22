import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Check, Clock, HelpCircle, RotateCcw } from 'lucide-react';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { Shell } from '@/components/layout/Shell';
import { BranchIndicator } from '@/components/questionnaire/BranchIndicator';
import { QuestionCard } from '@/components/questionnaire/QuestionCard';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import { CORE_AXES_ORDER } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { useOpenAxesStore } from '@/engine/state/store';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

export default function EvaluatePage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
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
    deferredNodeIds,
    historyStack,
    recalibrationEvents,
    startSession,
    reshuffleIfUnstarted,
    submitChoice,
    deferCurrentNode,
    undoLastChoice,
    finishEarly,
    hydrateCheckpoint,
  } = useOpenAxesStore();
  const [asideOpen, setAsideOpen] = useState(true);

  useEffect(() => {
    hydrateCheckpoint();
    reshuffleIfUnstarted();
    if (typeof window !== 'undefined' && window.innerWidth <= 860) {
      setAsideOpen(false);
    }
  }, [hydrateCheckpoint, reshuffleIfUnstarted]);

  useEffect(() => {
    if (status === 'completed') {
      void router.push('/results');
    }
  }, [status, router]);

  const currentNode = currentNodeId ? dag.nodeMap.get(currentNodeId) : undefined;
  const coherence = Math.max(0, 100 - computeAggregateMeanDoubt(doubt));
  const targetNodes = MODE_CONFIGS[mode].targetNodes;
  const remainingCount = Math.max(1, targetNodes - visitedNodeIds.length);
  const canDefer = remainingCount > 1;
  // True when every remaining unvisited eligible card is in the deferred queue
  const nonDeferredRemaining = Math.max(
    0,
    targetNodes - visitedNodeIds.length - deferredNodeIds.length - (currentNodeId ? 1 : 0)
  );
  const reviewingDeferred =
    deferredNodeIds.length > 0 && nonDeferredRemaining === 0 && Boolean(currentNodeId);

  return (
    <Shell>
      {status === 'idle' || !currentNode ? (
        <div
          className="oa-card"
          style={{
            maxWidth: '680px',
            margin: '1.5rem auto',
            textAlign: 'center',
            background: 'rgba(255, 255, 255, 0.86)',
            border: '1px solid var(--hair-strong)',
            boxShadow: '0 8px 24px rgba(23, 34, 29, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.1rem',
          }}
        >
          <div>
            <span
              className="oa-mono"
              style={{
                display: 'inline-block',
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#1D4B3B',
                marginBottom: '6px',
              }}
            >
              {isIt ? '— VALUTAZIONE RAMIFICATA' : '— BRANCHING EVALUATION'}
            </span>
            <h1 className="oa-serif" style={{ margin: '0 0 8px', fontSize: 'clamp(26px, 4vw, 36px)' }}>
              {t.startTitle}
            </h1>
            <p className="oa-muted" style={{ margin: 0 }}>{t.startSubtitle}</p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '14px',
              background: '#F4F6F3',
              fontSize: '0.82rem',
              color: '#374151',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <RotateCcw size={14} color="#92400E" aria-hidden="true" />
              {isIt ? 'Rimanda in fondo le domande difficili' : 'Send tricky cards to the back'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <HelpCircle size={14} color="#1D4B3B" aria-hidden="true" />
              {isIt ? 'Tocca i termini sottolineati per la spiegazione' : 'Tap underlined terms for plain definitions'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Check size={14} color="#16A34A" aria-hidden="true" />
              {isIt ? 'Mazzo mescolato e salvato in automatico' : 'Shuffled deck & auto-saved progress'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
            {(
              [
                ['bodhi', 'Bodhi', 30, '~5 min', false],
                ['irminsul', 'Irminsul', 72, '~12 min', true],
                ['yggdrasil', 'Yggdrasil', 135, '~25 min', false],
              ] as const
            ).map(([mKey, lbl, count, time, primary]) => (
              <button
                key={mKey}
                type="button"
                className={primary ? 'oa-btn oa-btn-primary' : 'oa-btn oa-btn-secondary'}
                style={{
                  flexDirection: 'column',
                  gap: '4px',
                  padding: '14px 16px',
                  borderRadius: '14px',
                }}
                onClick={() => startSession(mKey)}
              >
                <strong style={{ fontSize: '1rem' }}>
                  {lbl} ({count})
                </strong>
                <span style={{ fontSize: '0.76rem', opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} aria-hidden="true" />
                  {time}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <BranchIndicator
            mode={mode}
            tier={currentNode.tier}
            visitedCount={visitedNodeIds.length}
            branchQueueLength={branchQueue.length}
            recalibrationCount={recalibrationEvents.length}
            deferredCount={deferredNodeIds.length}
            remainingCount={remainingCount}
            isReviewingDeferred={reviewingDeferred}
          />

          <div className="oa-eval-grid">
            <QuestionCard
              node={currentNode}
              onSubmit={submitChoice}
              onDefer={deferCurrentNode}
              onUndo={undoLastChoice}
              canDefer={canDefer}
              canUndo={historyStack.length > 0}
              remainingCount={remainingCount}
              isDeferredReview={reviewingDeferred}
            />

            <aside className="oa-card" style={{ padding: '1rem 1.15rem' }}>
              <button
                type="button"
                className="oa-eval-aside-summary"
                onClick={() => setAsideOpen((v) => !v)}
                style={{
                  width: '100%',
                  border: 'none',
                  background: 'transparent',
                  padding: 0,
                  marginBottom: asideOpen ? '0.8rem' : 0,
                  textAlign: 'left',
                  color: 'inherit',
                }}
              >
                <strong style={{ fontSize: '0.92rem' }}>{t.liveTitle}</strong>
                <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-primary)' }}>
                  {t.coherence} {coherence.toFixed(0)}% {asideOpen ? '▾' : '▸'}
                </span>
              </button>

              {asideOpen && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {CORE_AXES_ORDER.map((axis, idx) => {
                      const p = positions[idx] ?? 0;
                      const d = doubt[idx] ?? 100;
                      const axisLabel = isIt ? AXIS_IT[axis].name : axis;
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

                  <div style={{ marginTop: '0.85rem' }}>
                    <Link href="/results" className="oa-btn oa-btn-secondary" style={{ width: '100%', fontSize: '0.82rem' }}>
                      {t.viewTree}
                    </Link>
                  </div>
                </>
              )}

              {visitedNodeIds.length >= 12 && (
                <div style={{ marginTop: asideOpen ? '8px' : '10px' }}>
                  <button
                    type="button"
                    className="oa-btn oa-btn-primary"
                    style={{ width: '100%', fontSize: '0.82rem', background: '#1D4B3B', borderColor: '#1D4B3B' }}
                    onClick={finishEarly}
                  >
                    {isIt
                      ? `Vai al risultato ora (${visitedNodeIds.length} risp.) →`
                      : `View result now (${visitedNodeIds.length} ans.) →`}
                  </button>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </Shell>
  );
}
