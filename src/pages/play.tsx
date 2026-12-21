import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, Clock, RotateCcw } from 'lucide-react';
import { Shell } from '@/components/layout/Shell';
import { GlossaryText, GlossaryTooltip } from '@/components/questionnaire/GlossaryText';
import catalogData from '@/data/catalog/tests.json';
import type { GlossaryEntry } from '@/data/glossary/terms';
import { saveArchiveTestResult } from '@/engine/catalog/history';
import { getQuestionsForLengthMode, scoreCatalogTest } from '@/engine/catalog/runner';
import type { CatalogLengthMode, CatalogTestDef } from '@/engine/catalog/types';
import { useLocaleStore } from '@/i18n/useLocale';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];

const LENGTH_META: Record<CatalogLengthMode, { label: string; en: string; it: string }> = {
  bodhi: { label: 'Bodhi', en: 'Short', it: 'Breve' },
  irminsul: { label: 'Irminsul', en: 'Standard', it: 'Standard' },
  yggdrasil: { label: 'Yggdrasil', en: 'Deep', it: 'Lungo' },
};

const LENGTH_MODES: CatalogLengthMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

export default function PlayCatalogTestPage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const testId = typeof router.query.id === 'string' ? router.query.id : '';
  const queryMode =
    typeof router.query.mode === 'string' &&
    LENGTH_MODES.includes(router.query.mode as CatalogLengthMode)
      ? (router.query.mode as CatalogLengthMode)
      : 'irminsul';

  const test = STANDALONE_TESTS.find((t) => t.id === testId);

  const [lengthMode, setLengthMode] = useState<CatalogLengthMode>(queryMode);
  const [deckQueue, setDeckQueue] = useState<string[]>([]);
  const [deferredIds, setDeferredIds] = useState<string[]>([]);
  const [answeredOrder, setAnsweredOrder] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [completed, setCompleted] = useState(false);
  const [activeTerm, setActiveTerm] = useState<GlossaryEntry | null>(null);
  const [largeText, setLargeText] = useState(false);
  const [isDeferring, setIsDeferring] = useState(false);

  const activeQuestions = useMemo(
    () => (test ? getQuestionsForLengthMode(test, lengthMode) : []),
    [test, lengthMode]
  );

  const questionMap = useMemo(
    () => new Map(activeQuestions.map((q) => [q.id, q])),
    [activeQuestions]
  );

  // Sync mode when URL query changes
  useEffect(() => {
    setLengthMode(queryMode);
  }, [testId, queryMode]);

  // Reset the card deck cleanly whenever test or lengthMode changes
  useEffect(() => {
    setDeckQueue(activeQuestions.map((q) => q.id));
    setDeferredIds([]);
    setAnsweredOrder([]);
    setAnswers({});
    setCompleted(false);
    setActiveTerm(null);
    setIsDeferring(false);
  }, [testId, lengthMode, activeQuestions]);

  if (!router.isReady) {
    return (
      <Shell>
        <div className="oa-card" style={{ background: '#FFFFFF', textAlign: 'center', padding: '2rem' }}>
          {isIt ? 'Caricamento test…' : 'Loading test…'}
        </div>
      </Shell>
    );
  }

  if (!test) {
    return (
      <Shell>
        <div className="oa-card" style={{ background: '#FFFFFF', maxWidth: '600px', margin: '2rem auto', textAlign: 'center' }}>
          <h1 className="oa-serif" style={{ marginTop: 0 }}>
            {isIt ? 'Test non trovato' : 'Test not found'}
          </h1>
          <p className="oa-muted">
            {isIt
              ? 'Scegli un test dall’Archivio.'
              : 'Pick a test from the Archive.'}
          </p>
          <Link href="/tests" className="oa-btn oa-btn-primary">
            {isIt ? 'Vai all’Archivio →' : 'Open Archive →'}
          </Link>
        </div>
      </Shell>
    );
  }

  const handleSwitchMode = (nextMode: CatalogLengthMode) => {
    if (nextMode === lengthMode) return;
    setLengthMode(nextMode);
  };

  const currentQuestionId = deckQueue[0];
  const currentQuestion = currentQuestionId ? questionMap.get(currentQuestionId) : undefined;
  const totalCount = Math.max(1, activeQuestions.length);
  const answeredCount = answeredOrder.length;
  const progressPct = completed ? 100 : Math.round((answeredCount / totalCount) * 100);
  const estMinutes = Math.ceil((Math.max(0, deckQueue.length) * 10) / 60);
  const isCurrentDeferred = Boolean(currentQuestionId && deferredIds.includes(currentQuestionId));

  const handleSelect = (choiceId: string) => {
    if (!currentQuestion || isDeferring) return;
    const nextAnswers = { ...answers, [currentQuestion.id]: choiceId };
    const nextQueue = deckQueue.slice(1);
    const nextAnswered = [...answeredOrder, currentQuestion.id];
    const nextDeferred = deferredIds.filter((id) => id !== currentQuestion.id);

    setAnswers(nextAnswers);
    setDeckQueue(nextQueue);
    setAnsweredOrder(nextAnswered);
    setDeferredIds(nextDeferred);
    setActiveTerm(null);

    if (nextQueue.length === 0) {
      const scored = scoreCatalogTest(test, nextAnswers, activeQuestions);
      const top = scored.rankedArchetypes[0];
      if (top) {
        saveArchiveTestResult({
          testId: test.id,
          title_en: test.title_en,
          title_it: test.title_it,
          mode: lengthMode,
          accent: test.accent,
          completedAt: new Date().toISOString(),
          questionCount: activeQuestions.length,
          topArchetype: {
            title_en: top.archetype.title_en,
            title_it: top.archetype.title_it,
            summary_en: top.archetype.summary_en,
            summary_it: top.archetype.summary_it,
            fitPct: Math.round(top.fitPct),
          },
          axes: scored.axisScores.map((s) => ({
            id: s.axis.id,
            name_en: s.axis.name_en,
            name_it: s.axis.name_it,
            neg_en: s.axis.neg_en,
            neg_it: s.axis.neg_it,
            pos_en: s.axis.pos_en,
            pos_it: s.axis.pos_it,
            color: s.axis.color,
            score: Number(s.score.toFixed(1)),
            pct: s.pct,
          })),
        });
      }
      setCompleted(true);
    }
  };

  const handleDefer = () => {
    if (!currentQuestionId || deckQueue.length <= 1 || isDeferring) return;
    setIsDeferring(true);
    setActiveTerm(null);
    setTimeout(() => {
      setDeckQueue((prev) => (prev.length <= 1 ? prev : [...prev.slice(1), prev[0]!]));
      setDeferredIds((prev) => (prev.includes(currentQuestionId) ? prev : [...prev, currentQuestionId]));
      setIsDeferring(false);
    }, 180);
  };

  const handleBack = () => {
    if (answeredOrder.length === 0) return;
    const prevId = answeredOrder[answeredOrder.length - 1]!;
    setAnsweredOrder((prev) => prev.slice(0, -1));
    setDeckQueue((prev) => [prevId, ...prev.filter((id) => id !== prevId)]);
    setCompleted(false);
    setActiveTerm(null);
  };

  const handleRestart = () => {
    setDeckQueue(activeQuestions.map((q) => q.id));
    setDeferredIds([]);
    setAnsweredOrder([]);
    setAnswers({});
    setCompleted(false);
    setActiveTerm(null);
    setIsDeferring(false);
  };

  const result = completed ? scoreCatalogTest(test, answers, activeQuestions) : null;
  const topArchetype = result?.rankedArchetypes[0];

  const handleExportJson = () => {
    if (!result) return;
    const payload = {
      framework: 'OpenAxes Archive',
      testId: test.id,
      mode: lengthMode,
      title: test.title_en,
      questionCount: activeQuestions.length,
      topArchetype: topArchetype
        ? { title: topArchetype.archetype.title_en, fitPct: Math.round(topArchetype.fitPct) }
        : null,
      axes: result.axisScores.map((s) => ({
        id: s.axis.id,
        score: Number(s.score.toFixed(1)),
        pct: s.pct,
      })),
      answers,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${test.id}-${lengthMode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!result || !topArchetype) return;
    const canvas = canvasRef.current ?? document.createElement('canvas');
    const W = 960;
    const H = 680;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sans = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#ECEEEB';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = test.accent;
    ctx.fillRect(0, 0, W, 146);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 18px ${sans}`;
    ctx.fillText(
      `OpenAxes · ${isIt ? test.title_it : test.title_en} · ${LENGTH_META[lengthMode].label}`,
      36,
      42
    );
    ctx.font = `800 38px ${sans}`;
    ctx.fillText(isIt ? topArchetype.archetype.title_it : topArchetype.archetype.title_en, 36, 108);
    ctx.textAlign = 'right';
    ctx.font = `800 34px ${sans}`;
    ctx.fillText(`${Math.round(topArchetype.fitPct)}%`, W - 36, 106);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(36, 174, W - 72, 110);
    ctx.fillStyle = '#374151';
    ctx.font = `500 16px ${sans}`;
    const summary = isIt ? topArchetype.archetype.summary_it : topArchetype.archetype.summary_en;
    ctx.fillText(summary.slice(0, 86), 56, 220);
    if (summary.length > 86) ctx.fillText(summary.slice(86, 172), 56, 246);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(36, 304, W - 72, 316);
    result.axisScores.forEach((s, i) => {
      const y = 346 + i * 68;
      const domPos = s.score >= 0;
      const domPct = domPos ? s.pct : 100 - s.pct;
      const pole = domPos
        ? isIt ? s.axis.pos_it : s.axis.pos_en
        : isIt ? s.axis.neg_it : s.axis.neg_en;
      ctx.fillStyle = '#111827';
      ctx.font = `700 15px ${sans}`;
      ctx.fillText(`${isIt ? s.axis.name_it : s.axis.name_en} — ${pole}`, 56, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${domPct}%`, W - 56, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(56, y + 12, W - 112, 14);
      ctx.fillStyle = s.axis.color;
      ctx.fillRect(56, y + 12, Math.max(8, ((W - 112) * domPct) / 100), 14);
    });

    ctx.fillStyle = '#4B5563';
    ctx.font = `700 12px ${sans}`;
    ctx.fillText('lexp-hub.github.io/openaxes', 36, H - 22);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${test.id}-${lengthMode}-result.png`;
    a.click();
  };

  return (
    <Shell>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <Link href="/tests" className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--quiet)' }}>
              ← {isIt ? 'Torna all’Archivio' : 'Back to Archive'}
            </Link>
            <h1 className="oa-serif" style={{ margin: '4px 0 0', fontSize: 'clamp(26px, 3.8vw, 38px)' }}>
              {isIt ? test.title_it : test.title_en}
            </h1>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {answeredOrder.length > 0 && (
              <button type="button" className="oa-btn oa-btn-secondary" onClick={handleBack} style={{ padding: '7px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <ArrowLeft size={14} aria-hidden="true" />
                {isIt ? 'Indietro' : 'Back'}
              </button>
            )}
            <button type="button" className="oa-btn oa-btn-secondary" onClick={handleRestart} style={{ padding: '7px 14px', fontSize: '13px' }}>
              {isIt ? 'Ricomincia' : 'Restart'}
            </button>
          </div>
        </div>

        {/* Universal Depth Mode Selector (Bodhi / Irminsul / Yggdrasil) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          <span className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>
            {isIt ? 'Lunghezza:' : 'Length:'}
          </span>
          {LENGTH_MODES.map((m) => {
            const active = lengthMode === m;
            const qCount = getQuestionsForLengthMode(test, m).length;
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleSwitchMode(m)}
                className="oa-pill"
                style={{
                  cursor: 'pointer',
                  background: active ? test.accent : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#374151',
                  borderColor: active ? test.accent : '#CFD5CC',
                  fontWeight: active ? 700 : 500,
                }}
              >
                {LENGTH_META[m].label} · {isIt ? LENGTH_META[m].it : LENGTH_META[m].en} ({qCount})
              </button>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div style={{ background: '#D8DFD5', height: '8px', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPct}%`, height: '100%', background: test.accent, transition: 'width 0.2s ease' }} />
        </div>

        {!completed && currentQuestion && (
          <div className="oa-deck-wrap">
            {deckQueue.length > 2 && <div className="oa-deck-peek oa-deck-peek-2" aria-hidden="true" />}
            {deckQueue.length > 1 && <div className="oa-deck-peek oa-deck-peek-1" aria-hidden="true" />}

            <section
              key={currentQuestion.id}
              className={`oa-card oa-deck-front${isDeferring ? ' oa-card-deferring' : ''}`}
              style={{
                background: '#FFFFFF',
                border: isCurrentDeferred ? '1.5px solid #D97706' : '1px solid #D4DAD1',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.95rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                  <span className="oa-mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: test.accent }}>
                    {LENGTH_META[lengthMode].label.toUpperCase()} ·{' '}
                    {isIt ? `${answeredCount} / ${totalCount}` : `${answeredCount} / ${totalCount}`}
                  </span>
                  {deferredIds.length > 0 && (
                    <span
                      className="oa-pill"
                      style={{ background: '#FEF3C7', borderColor: '#F59E0B', color: '#92400E', fontWeight: 700 }}
                    >
                      {deferredIds.length} {isIt ? 'rimandate' : 'deferred'}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', color: '#6B7280' }}>
                    <Clock size={12} aria-hidden="true" />
                    {deckQueue.length <= 3 ? '< 1 min' : `~${estMinutes} min`}
                  </span>
                  <button
                    type="button"
                    className="oa-btn oa-btn-secondary"
                    style={{ padding: '0.26rem 0.62rem', fontSize: '0.74rem', fontWeight: largeText ? 700 : 500 }}
                    onClick={() => setLargeText((v) => !v)}
                  >
                    {largeText ? 'A−' : 'A+'}
                  </button>
                </div>
              </div>

              <h2
                className="oa-serif"
                style={{
                  margin: 0,
                  fontSize: largeText ? 'clamp(24px, 3.2vw, 31px)' : 'clamp(21px, 2.8vw, 27px)',
                  lineHeight: 1.25,
                  color: '#111827',
                }}
              >
                <GlossaryText
                  text={isIt ? currentQuestion.prompt_it : currentQuestion.prompt_en}
                  locale={locale}
                  onSelectTerm={setActiveTerm}
                />
              </h2>

              <p style={{ margin: 0, fontSize: largeText ? '1rem' : '0.92rem', color: '#4B5563', lineHeight: 1.48 }}>
                <GlossaryText
                  text={isIt ? currentQuestion.context_it : currentQuestion.context_en}
                  locale={locale}
                  onSelectTerm={setActiveTerm}
                />
              </p>

              {activeTerm && (
                <GlossaryTooltip entry={activeTerm} locale={locale} onClose={() => setActiveTerm(null)} />
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' }}>
                {currentQuestion.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelect(ch.id)}
                    className="oa-card-hover"
                    style={{
                      textAlign: 'left',
                      padding: '1rem 1.15rem',
                      borderRadius: '14px',
                      background: answers[currentQuestion.id] === ch.id ? '#ECFDF5' : '#F6F7F5',
                      border: answers[currentQuestion.id] === ch.id ? `2px solid ${test.accent}` : '1.5px solid #CFD5CC',
                      color: '#111827',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <strong style={{ fontSize: largeText ? '1.08rem' : '0.98rem' }}>
                      <GlossaryText
                        text={isIt ? ch.label_it : ch.label_en}
                        locale={locale}
                        onSelectTerm={setActiveTerm}
                      />
                    </strong>
                    <span style={{ fontSize: largeText ? '0.96rem' : '0.86rem', color: '#4B5563', lineHeight: 1.45 }}>
                      <GlossaryText
                        text={isIt ? ch.reasoning_it : ch.reasoning_en}
                        locale={locale}
                        onSelectTerm={setActiveTerm}
                      />
                    </span>
                  </button>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  paddingTop: '0.55rem',
                  borderTop: '1px solid #E5E7EB',
                }}
              >
                {deckQueue.length > 1 ? (
                  <button
                    type="button"
                    className="oa-btn oa-btn-secondary"
                    style={{
                      padding: '0.46rem 0.9rem',
                      fontSize: '0.8rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: '#FFFBEB',
                      borderColor: '#F59E0B',
                      color: '#92400E',
                      fontWeight: 600,
                    }}
                    onClick={handleDefer}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    {isIt ? 'Rimanda in fondo' : 'Send to back'}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.76rem', color: '#6B7280' }}>
                    {isIt ? 'Ultima carta rimasta' : 'Last remaining card'}
                  </span>
                )}

                <span style={{ fontSize: '0.74rem', color: '#6B7280' }}>
                  {isIt ? 'Tocca le parole sottolineate per il significato' : 'Tap underlined terms for plain meanings'}
                </span>
              </div>
            </section>
          </div>
        )}

        {completed && result && topArchetype && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <section
              style={{
                background: test.accent,
                color: '#FFFFFF',
                borderRadius: '20px',
                padding: 'clamp(22px, 4vw, 34px)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', opacity: 0.85 }}>
                {LENGTH_META[lengthMode].label.toUpperCase()} · {isIt ? 'PROFILO PIÙ AFFINE' : 'CLOSEST ARCHETYPE MATCH'} · {Math.round(topArchetype.fitPct)}%
              </span>
              <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', color: '#FFFFFF' }}>
                {isIt ? topArchetype.archetype.title_it : topArchetype.archetype.title_en}
              </h2>
              <p style={{ margin: 0, fontSize: '1rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.55 }}>
                {isIt ? topArchetype.archetype.summary_it : topArchetype.archetype.summary_en}
              </p>
            </section>

            <section className="oa-card" style={{ background: '#FFFFFF', border: '1px solid #D4DAD1', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#111827' }}>
                {isIt ? 'Scomposizione sugli Assi' : 'Axis Breakdown'}
              </h3>
              {result.axisScores.map((s) => {
                const domPos = s.score >= 0;
                const domPct = domPos ? s.pct : 100 - s.pct;
                const domLabel = domPos
                  ? isIt ? s.axis.pos_it : s.axis.pos_en
                  : isIt ? s.axis.neg_it : s.axis.neg_en;
                return (
                  <div key={s.axis.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '0.9rem', marginBottom: '5px' }}>
                      <strong style={{ color: '#111827' }}>{isIt ? s.axis.name_it : s.axis.name_en}</strong>
                      <span className="oa-mono" style={{ fontWeight: 700, color: s.axis.color }}>
                        {domPct}% {domLabel}
                      </span>
                    </div>
                    <div style={{ height: '10px', borderRadius: '999px', background: '#E5E7EB', position: 'relative', overflow: 'hidden' }}>
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          left: domPos ? '50%' : `${s.pct}%`,
                          width: `${Math.abs(s.pct - 50)}%`,
                          background: s.axis.color,
                        }}
                      />
                      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '2px', background: '#111827' }} />
                    </div>
                    <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#6B7280', marginTop: '4px' }}>
                      <span>{isIt ? s.axis.neg_it : s.axis.neg_en}</span>
                      <span>{isIt ? s.axis.pos_it : s.axis.pos_en}</span>
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="oa-card" style={{ background: '#FFFFFF', border: '1px solid #D4DAD1' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: '#111827' }}>
                {isIt ? 'Altri profili vicini' : 'Runner-up archetypes'}
              </h3>
              <div className="oa-grid-2" style={{ gap: '10px' }}>
                {result.rankedArchetypes.slice(1, 3).map((m) => (
                  <div key={m.archetype.id} style={{ padding: '10px 12px', borderRadius: '10px', background: '#F6F7F5', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ fontSize: '0.9rem' }}>{isIt ? m.archetype.title_it : m.archetype.title_en}</strong>
                    <span className="oa-mono" style={{ fontWeight: 700 }}>{Math.round(m.fitPct)}%</span>
                  </div>
                ))}
              </div>
            </section>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <button type="button" className="oa-btn oa-btn-primary" onClick={handleDownloadPng}>
                {isIt ? 'Scarica PNG ↓' : 'Download PNG ↓'}
              </button>
              <button type="button" className="oa-btn oa-btn-secondary" onClick={handleExportJson}>
                {isIt ? 'Esporta JSON' : 'Export JSON'}
              </button>
              <button type="button" className="oa-btn oa-btn-secondary" onClick={handleRestart}>
                {isIt ? 'Ripeti test' : 'Retake'}
              </button>
              <Link href="/tests" className="oa-btn oa-btn-secondary">
                {isIt ? 'Altri test nell’Archivio →' : 'More tests in Archive →'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
