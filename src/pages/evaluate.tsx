import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Clock, RotateCcw, Scale } from 'lucide-react';
import { Shell } from '@/components/layout/Shell';
import { BranchIndicator } from '@/components/questionnaire/BranchIndicator';
import { QuestionCard } from '@/components/questionnaire/QuestionCard';
import conflictsData from '@/data/values/conflicts.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { ConflictDef, ConflictSide } from '@/engine/math/projectionsExtended';
import { clearAllSiteData } from '@/engine/state/clearSiteData';
import { useOpenAxesStore } from '@/engine/state/store';
import { L, UI_COPY } from '@/i18n/translations';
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
    dag,
    currentNodeId,
    visitedNodeIds,
    deferredNodeIds,
    historyStack,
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
      <Head>
        <title key="title">
          {L(locale, 'Evaluation — OpenAxes', 'Valutazione — OpenAxes', 'Ocena — OpenAxes')}
        </title>
        <meta
          key="description"
          name="description"
          content={L(
            locale,
            'Take the branching OpenAxes evaluation across six political axes and reasoning tree.',
            'Rispondi al percorso ramificato OpenAxes sui sei assi politici e albero delle risposte.',
            'Przejdź rozgałęziony test OpenAxes na sześciu osiach politycznych z drzewem rozumowania.'
          )}
        />
        <meta
          key="og:title"
          property="og:title"
          content={L(locale, 'Evaluation — OpenAxes', 'Valutazione — OpenAxes', 'Ocena — OpenAxes')}
        />
      </Head>
      {showConflictsStep && CURATED_CONFLICTS[conflictIdx] ? (() => {
        const currentConflict = CURATED_CONFLICTS[conflictIdx]!;
        const selectedSide = conflictOverrides[currentConflict.id];
        const progressPct = Math.round(((conflictIdx + 1) / CURATED_CONFLICTS.length) * 100);
        const catLabel =
          currentConflict.category === 'modern'
            ? L(locale, 'Modern conflict', 'Conflitto moderno', 'Współczesny konflikt')
            : L(locale, 'Historical conflict', 'Conflitto storico', 'Historyczny konflikt');

        return (
          <div style={{ maxWidth: '720px', margin: '1.5rem auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <span className="oa-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Scale size={14} color="var(--accent-em)" aria-hidden="true" />
                {L(
                  locale,
                  `Optional dilemmas · ${conflictIdx + 1} / ${CURATED_CONFLICTS.length}`,
                  `Dilemmi facoltativi · ${conflictIdx + 1} / ${CURATED_CONFLICTS.length}`,
                  `Opcjonalne dylematy · ${conflictIdx + 1} / ${CURATED_CONFLICTS.length}`
                )}
              </span>
              <button
                type="button"
                className="oa-ghost-btn"
                style={{ fontSize: '0.84rem', color: 'var(--accent-em)', fontWeight: 600 }}
                onClick={handleSkipToResults}
              >
                {L(locale, 'Skip to results →', 'Salta ai risultati →', 'Przejdź do wyników →')}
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
                <h1 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(24px, 3.4vw, 32px)', lineHeight: 1.18 }}>
                  {isIt ? currentConflict.title_it : currentConflict.title_en}
                </h1>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(
                  [
                    ['A', isIt ? currentConflict.side_a_it : currentConflict.side_a_en],
                    ['neutral', L(locale, 'Neutral / Balanced stance', 'Neutrale / Posizione mista', 'Neutralne / Wyważone')],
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
                  ← {L(locale, 'Back', 'Indietro', 'Wstecz')}
                </button>
                <button
                  type="button"
                  className="oa-ghost-btn"
                  style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}
                  onClick={handleSkipToResults}
                >
                  {L(locale, 'Go straight to results', 'Vai subito ai risultati', 'Idź od razu do wyników')}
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
        </div>
      ) : (
        <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <BranchIndicator
            mode={mode}
            visitedCount={visitedNodeIds.length}
            isReviewingDeferred={reviewingDeferred}
          />

          <QuestionCard
            node={currentNode}
            onSubmit={submitChoice}
            onDefer={deferCurrentNode}
            onUndo={undoLastChoice}
            canDefer={canDefer}
            canUndo={historyStack.length > 0}
            isDeferredReview={reviewingDeferred}
          />

          {(visitedNodeIds.length > 0 || visitedNodeIds.length >= 12) && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              {visitedNodeIds.length > 0 ? (
                <button
                  type="button"
                  className="oa-ghost-btn"
                  style={{
                    fontSize: '0.82rem',
                    color: confirmReset ? 'var(--accent-crimson)' : 'var(--quiet)',
                    fontWeight: confirmReset ? 600 : 500,
                  }}
                  onClick={handleResetTest}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>
                    {confirmReset
                      ? L(locale, 'Confirm reset', 'Conferma azzeramento', 'Potwierdź reset')
                      : L(locale, 'Reset test', 'Azzera test', 'Resetuj test')}
                  </span>
                </button>
              ) : (
                <span />
              )}

              {visitedNodeIds.length >= 12 && (
                <button
                  type="button"
                  className="oa-btn oa-btn-primary"
                  style={{ fontSize: '0.82rem', padding: '7px 15px' }}
                  onClick={finishEarly}
                >
                  {L(locale, 'Finish now →', 'Termina ora →', 'Zakończ teraz →')}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Shell>
  );
}
