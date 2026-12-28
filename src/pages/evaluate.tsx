import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Clock, RotateCcw, Scale } from 'lucide-react';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { Shell } from '@/components/layout/Shell';
import { BranchIndicator } from '@/components/questionnaire/BranchIndicator';
import { QuestionCard } from '@/components/questionnaire/QuestionCard';
import conflictsData from '@/data/values/conflicts.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import { AxisName, CORE_AXES_ORDER } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import type { ConflictDef, ConflictSide } from '@/engine/math/projectionsExtended';
import { clearAllSiteData } from '@/engine/state/clearSiteData';
import { useOpenAxesStore } from '@/engine/state/store';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const CURATED_CONFLICT_IDS = [
  'mod_trade',
  'mod_ai_open',
  'mod_energy',
  'hist_french_rev',
  'hist_spain_1936',
  'hist_industrial',
] as const;

const CURATED_CONFLICTS: ConflictDef[] = CURATED_CONFLICT_IDS.map((id) =>
  (conflictsData as ConflictDef[]).find((c) => c.id === id)
).filter((c): c is ConflictDef => Boolean(c));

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
    responses,
    recalibrationEvents,
    conflictOverrides,
    setConflictOverride,
    startSession,
    reshuffleIfUnstarted,
    submitChoice,
    deferCurrentNode,
    undoLastChoice,
    finishEarly,
    hydrateCheckpoint,
  } = useOpenAxesStore();
  const [asideOpen, setAsideOpen] = useState(false);
  const [showConflictsStep, setShowConflictsStep] = useState(false);
  const [conflictIdx, setConflictIdx] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const prevStatusRef = useRef(status);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  const handleResetTest = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearAllSiteData();
    setShowConflictsStep(false);
    setAsideOpen(false);
    setConflictIdx(0);
    setConfirmReset(false);
  };

  useEffect(() => {
    hydrateCheckpoint();
    reshuffleIfUnstarted();
  }, [hydrateCheckpoint, reshuffleIfUnstarted]);

  useEffect(() => {
    if (router.isReady && router.query.step === 'conflicts') {
      setShowConflictsStep(true);
      setConflictIdx(0);
    }
  }, [router.isReady, router.query.step]);

  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = status;

    if (router.isReady && router.query.step === 'conflicts') {
      return;
    }

    if (prev === 'in_progress' && status === 'completed') {
      const hasUnanswered = CURATED_CONFLICTS.some((c) => !conflictOverrides[c.id]);
      if (hasUnanswered) {
        setShowConflictsStep(true);
        setConflictIdx(0);
        return;
      }
      void router.push('/results');
      return;
    }

    if (status === 'completed' && !showConflictsStep) {
      void router.push('/results');
    }
  }, [status, router, showConflictsStep, conflictOverrides]);

  const handleAnswerConflict = (conflictId: string, side: ConflictSide) => {
    setConflictOverride(conflictId, side);
    if (conflictIdx + 1 < CURATED_CONFLICTS.length) {
      setConflictIdx((i) => i + 1);
    } else {
      setShowConflictsStep(false);
      void router.push('/results');
    }
  };

  const handleSkipToResults = () => {
    setShowConflictsStep(false);
    void router.push('/results');
  };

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

  const axisCounts: Partial<Record<AxisName, number>> = {};
  for (const r of responses) {
    axisCounts[r.category] = (axisCounts[r.category] ?? 0) + 1;
  }

  return (
    <Shell>
      <Head>
        <title key="title">
          {isIt ? 'Valutazione — OpenAxes' : 'Evaluation — OpenAxes'}
        </title>
        <meta
          key="description"
          name="description"
          content={
            isIt
              ? 'Rispondi al percorso ramificato OpenAxes sui sei assi politici con innesti di revisione.'
              : 'Take the branching OpenAxes evaluation across six political axes with revision grafts.'
          }
        />
        <meta
          key="og:title"
          property="og:title"
          content={isIt ? 'Valutazione — OpenAxes' : 'Evaluation — OpenAxes'}
        />
      </Head>
      {showConflictsStep && CURATED_CONFLICTS[conflictIdx] ? (() => {
        const currentConflict = CURATED_CONFLICTS[conflictIdx]!;
        const selectedSide = conflictOverrides[currentConflict.id];
        const progressPct = Math.round(((conflictIdx + 1) / CURATED_CONFLICTS.length) * 100);
        const catLabel =
          currentConflict.category === 'modern'
            ? isIt ? 'Conflitto moderno' : 'Modern conflict'
            : isIt ? 'Conflitto storico' : 'Historical conflict';

        return (
          <div style={{ maxWidth: '720px', margin: '1.5rem auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <span className="oa-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Scale size={14} color="var(--accent-em)" aria-hidden="true" />
                {isIt
                  ? `Dilemmi facoltativi · ${conflictIdx + 1} / ${CURATED_CONFLICTS.length}`
                  : `Optional dilemmas · ${conflictIdx + 1} / ${CURATED_CONFLICTS.length}`}
              </span>
              <button
                type="button"
                className="oa-ghost-btn"
                style={{ fontSize: '0.84rem', color: 'var(--accent-em)', fontWeight: 600 }}
                onClick={handleSkipToResults}
              >
                {isIt ? 'Salta ai risultati →' : 'Skip to results →'}
              </button>
            </div>

            <div className="oa-progress-rail" aria-hidden="true">
              <div style={{ width: `${progressPct}%`, height: '100%', background: 'var(--accent-em)', transition: 'width 0.2s ease' }} />
            </div>

            <section
              className="oa-card"
              style={{
                padding: 'clamp(24px, 4vw, 36px)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
              }}
            >
              <div>
                <div className="oa-mono" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                  {catLabel}
                </div>
                <h1 className="oa-serif" style={{ margin: '0 0 8px', fontSize: 'clamp(24px, 3.4vw, 32px)', lineHeight: 1.18 }}>
                  {isIt ? currentConflict.title_it : currentConflict.title_en}
                </h1>
                <p className="oa-muted" style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5 }}>
                  {isIt
                    ? 'Scegli la posizione più vicina alla tua visione. Le risposte aggiornano subito la sezione Conflitti e i poster esportabili.'
                    : 'Choose the stance closest to your view. Your answers update both the Conflicts section and your exported posters.'}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(
                  [
                    ['A', isIt ? currentConflict.side_a_it : currentConflict.side_a_en],
                    ['neutral', isIt ? 'Neutrale / Posizione mista' : 'Neutral / Balanced stance'],
                    ['B', isIt ? currentConflict.side_b_it : currentConflict.side_b_en],
                  ] as [ConflictSide, string][]
                ).map(([sideKey, label]) => {
                  const isActive = selectedSide === sideKey;
                  return (
                    <button
                      key={sideKey}
                      type="button"
                      onClick={() => handleAnswerConflict(currentConflict.id, sideKey)}
                      className="oa-card-hover"
                      style={{
                        textAlign: 'left',
                        padding: '15px 18px',
                        borderRadius: '10px',
                        border: isActive ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
                        background: isActive ? 'var(--brand-soft)' : 'var(--card-soft)',
                        color: 'var(--ink-strong)',
                        fontSize: '0.98rem',
                        fontWeight: 600,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span>{label}</span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                        {sideKey === 'neutral' ? '—' : sideKey}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid var(--hair)' }}>
                <button
                  type="button"
                  className="oa-btn oa-btn-secondary"
                  style={{ padding: '7px 14px', fontSize: '0.82rem', visibility: conflictIdx > 0 ? 'visible' : 'hidden' }}
                  onClick={() => setConflictIdx((i) => Math.max(0, i - 1))}
                >
                  ← {isIt ? 'Indietro' : 'Back'}
                </button>
                <button
                  type="button"
                  className="oa-ghost-btn"
                  style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}
                  onClick={handleSkipToResults}
                >
                  {isIt ? 'Vai subito ai risultati' : 'Go straight to results'}
                </button>
              </div>
            </section>
          </div>
        );
      })() : status === 'idle' || !currentNode ? (
        <div
          className="oa-card"
          style={{
            maxWidth: '660px',
            margin: '2rem auto',
            textAlign: 'center',
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            padding: 'clamp(28px, 4vw, 40px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          <div>
            <h1 className="oa-serif" style={{ margin: '0 0 10px', fontSize: 'clamp(26px, 4vw, 36px)' }}>
              {t.startTitle}
            </h1>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.96rem' }}>{t.startSubtitle}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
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
                  padding: '16px',
                  borderRadius: '12px',
                }}
                onClick={() => startSession(mKey)}
              >
                <strong style={{ fontSize: '1rem' }}>
                  {lbl} ({count})
                </strong>
                <span style={{ fontSize: '0.78rem', opacity: 0.8, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} aria-hidden="true" />
                  {time}
                </span>
              </button>
            ))}
          </div>

          <p className="oa-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
            {isIt
              ? 'Mazzo mescolato e salvato sul dispositivo · puoi rimandare le domande difficili in fondo.'
              : 'Shuffled deck saved on your device · send tricky questions to the back anytime.'}
          </p>
        </div>
      ) : (
        <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <BranchIndicator
            mode={mode}
            tier={currentNode.tier}
            visitedCount={visitedNodeIds.length}
            branchQueueLength={branchQueue.length}
            recalibrationCount={recalibrationEvents.length}
            deferredCount={deferredNodeIds.length}
            remainingCount={remainingCount}
            isReviewingDeferred={reviewingDeferred}
            axisCounts={axisCounts}
            doubt={doubt}
          />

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

          {/* Quiet utility row: Live Readout toggle + Finish Early button */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              onClick={() => setAsideOpen((v) => !v)}
              style={{ fontSize: '0.82rem', padding: '7px 14px' }}
            >
              <span>{t.liveTitle}</span>
              <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-em)', fontWeight: 700 }}>
                {coherence.toFixed(0)}% {asideOpen ? '▾' : '▸'}
              </span>
            </button>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              {visitedNodeIds.length > 0 && (
                <button
                  type="button"
                  className="oa-btn oa-btn-secondary"
                  style={{
                    fontSize: '0.82rem',
                    padding: '7px 13px',
                    borderColor: confirmReset ? 'var(--accent-crimson)' : undefined,
                    color: confirmReset ? 'var(--accent-crimson)' : undefined,
                    fontWeight: confirmReset ? 600 : undefined,
                  }}
                  onClick={handleResetTest}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>
                    {confirmReset
                      ? isIt ? 'Conferma azzeramento' : 'Confirm reset'
                      : isIt ? 'Azzera test' : 'Reset test'}
                  </span>
                </button>
              )}
              {asideOpen && (
                <Link href="/results" className="oa-btn oa-btn-secondary" style={{ fontSize: '0.82rem', padding: '7px 14px' }}>
                  {t.viewTree}
                </Link>
              )}
              {visitedNodeIds.length >= 12 && (
                <button
                  type="button"
                  className="oa-btn oa-btn-primary"
                  style={{ fontSize: '0.82rem', padding: '7px 15px' }}
                  onClick={finishEarly}
                >
                  {isIt
                    ? `Vai al risultato ora (${visitedNodeIds.length} risp.) →`
                    : `View result now (${visitedNodeIds.length} ans.) →`}
                </button>
              )}
            </div>
          </div>

          {asideOpen && (
            <aside className="oa-card" style={{ padding: '1rem 1.2rem' }}>
              <div className="oa-grid-2" style={{ gap: '0.55rem 1.25rem' }}>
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
                        fontSize: '0.82rem',
                        borderBottom: '1px solid var(--card-border)',
                        paddingBottom: '0.35rem',
                      }}
                    >
                      <span className="oa-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <AxisIcon axis={axis} size={14} color={AXIS_COLORS[axis]} />
                        {axisLabel}
                      </span>
                      <span className="oa-mono">
                        {p >= 0 ? `+${p.toFixed(0)}` : p.toFixed(0)}{' '}
                        <span style={{ color: 'var(--quiet)' }}>({d.toFixed(0)}% {t.doubt})</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      )}
    </Shell>
  );
}
