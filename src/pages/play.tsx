import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Shell } from '@/components/layout/Shell';
import catalogData from '@/data/catalog/tests.json';
import { scoreCatalogTest } from '@/engine/catalog/runner';
import type { CatalogTestDef } from '@/engine/catalog/types';
import { useLocaleStore } from '@/i18n/useLocale';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];

export default function PlayCatalogTestPage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const testId = typeof router.query.id === 'string' ? router.query.id : '';
  const test = STANDALONE_TESTS.find((t) => t.id === testId);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [completed, setCompleted] = useState(false);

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
              ? 'Scegli un test o un mini-gioco dal Catalogo.'
              : 'Pick a test or mini-game from the Test Hub.'}
          </p>
          <Link href="/tests" className="oa-btn oa-btn-primary">
            {isIt ? 'Vai al Catalogo →' : 'Browse Test Hub →'}
          </Link>
        </div>
      </Shell>
    );
  }

  const currentQuestion = test.questions[step];
  const progressPct = completed
    ? 100
    : Math.round(((step + 1) / test.questions.length) * 100);

  const handleSelect = (choiceId: string) => {
    if (!currentQuestion) return;
    const nextAnswers = { ...answers, [currentQuestion.id]: choiceId };
    setAnswers(nextAnswers);
    if (step + 1 >= test.questions.length) {
      setCompleted(true);
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (completed) {
      setCompleted(false);
      setStep(test.questions.length - 1);
    } else if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setStep(0);
    setCompleted(false);
  };

  const result = completed ? scoreCatalogTest(test, answers) : null;
  const topArchetype = result?.rankedArchetypes[0];

  const handleExportJson = () => {
    if (!result) return;
    const payload = {
      framework: 'OpenAxes Test Hub',
      testId: test.id,
      title: test.title_en,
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
    a.download = `openaxes-${test.id}.json`;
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

    const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#ECEEEB';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = test.accent;
    ctx.fillRect(0, 0, W, 146);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 18px ${sans}`;
    ctx.fillText(`OpenAxes · ${isIt ? test.title_it : test.title_en}`, 36, 42);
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
    a.download = `openaxes-${test.id}-result.png`;
    a.click();
  };

  return (
    <Shell>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <Link href="/tests" className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--quiet)' }}>
              ← {isIt ? 'Torna al Catalogo' : 'Back to Test Hub'}
            </Link>
            <h1 className="oa-serif" style={{ margin: '4px 0 0', fontSize: 'clamp(26px, 3.8vw, 38px)' }}>
              {isIt ? test.title_it : test.title_en}
            </h1>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {(step > 0 || completed) && (
              <button type="button" className="oa-btn oa-btn-secondary" onClick={handleBack} style={{ padding: '7px 14px', fontSize: '13px' }}>
                ← {isIt ? 'Indietro' : 'Back'}
              </button>
            )}
            <button type="button" className="oa-btn oa-btn-secondary" onClick={handleRestart} style={{ padding: '7px 14px', fontSize: '13px' }}>
              {isIt ? 'Ricomincia' : 'Restart'}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div style={{ background: '#D8DFD5', height: '8px', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPct}%`, height: '100%', background: test.accent, transition: 'width 0.2s ease' }} />
        </div>

        {!completed && currentQuestion && (
          <section
            className="oa-card"
            style={{ background: '#FFFFFF', border: '1px solid #D4DAD1', display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="oa-mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: test.accent }}>
                {isIt ? `DOMANDA ${step + 1} DI ${test.questions.length}` : `QUESTION ${step + 1} OF ${test.questions.length}`}
              </span>
              <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#6B7280' }}>
                {progressPct}%
              </span>
            </div>

            <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(22px, 3vw, 29px)', lineHeight: 1.25, color: '#111827' }}>
              {isIt ? currentQuestion.prompt_it : currentQuestion.prompt_en}
            </h2>

            <p style={{ margin: 0, fontSize: '0.94rem', color: '#4B5563' }}>
              {isIt ? currentQuestion.context_it : currentQuestion.context_en}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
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
                  <strong style={{ fontSize: '1rem' }}>{isIt ? ch.label_it : ch.label_en}</strong>
                  <span style={{ fontSize: '0.88rem', color: '#4B5563', lineHeight: 1.45 }}>
                    {isIt ? ch.reasoning_it : ch.reasoning_en}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {completed && result && topArchetype && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Top Archetype Solid Card */}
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
                {isIt ? 'PROFILO PIÙ AFFINE' : 'CLOSEST ARCHETYPE MATCH'} · {Math.round(topArchetype.fitPct)}%
              </span>
              <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', color: '#FFFFFF' }}>
                {isIt ? topArchetype.archetype.title_it : topArchetype.archetype.title_en}
              </h2>
              <p style={{ margin: 0, fontSize: '1rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.55 }}>
                {isIt ? topArchetype.archetype.summary_it : topArchetype.archetype.summary_en}
              </p>
            </section>

            {/* Axes Breakdown */}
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

            {/* Runner-ups */}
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

            {/* Actions */}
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
                {isIt ? 'Altri test nel Catalogo →' : 'More tests in Hub →'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
