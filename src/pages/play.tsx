import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  ArrowLeft,
  Clock,
  Coins,
  Compass,
  Cpu,
  Flame,
  Globe,
  Landmark,
  RotateCcw,
  Scale,
  Shield,
  Sprout,
  Users,
} from 'lucide-react';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { GlossaryText, GlossaryTooltip } from '@/components/questionnaire/GlossaryText';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import catalogData from '@/data/catalog/tests.json';
import type { GlossaryEntry } from '@/data/glossary/terms';
import { saveArchiveTestResult } from '@/engine/catalog/history';
import {
  getAxisPlainInsight,
  getQuestionsForLengthMode,
  scoreCatalogTest,
} from '@/engine/catalog/runner';
import type { CatalogLengthMode, CatalogTestDef } from '@/engine/catalog/types';
import type { TheoreticalAnchor } from '@/engine/dag/types';
import { useLocaleStore } from '@/i18n/useLocale';
import { useThemeStore } from '@/engine/state/useTheme';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const TEST_THINKER_MAP: Record<string, string[]> = {
  econ_architecture: ['CLASS_LIB', 'ORDOLIB', 'MUTUALISM', 'MARXISM', 'CHESTERTON_DIST', 'SOC_DEM'],
  moral_ethics: ['SMITH_MORAL', 'RAWLS_SOC_LIB', 'REST_ABOL', 'TRAD_CON', 'STIRNER_EGO'],
  trolley_minigame: ['RAWLS_SOC_LIB', 'SEN_CAPAB', 'MACHIAVELLI_REAL', 'NOZICK_MIN'],
  geopolitics_order: ['DEGAULLE_SOV', 'HABERMAS_DELIB', 'SCHMITT_DEC', 'SPINELLI_EURO'],
  tech_future: ['LEFT_ACCEL', 'TECHNO_CAP', 'SCHUMACHER_SMALL', 'DEGROWTH'],
  philosophy_worldview: ['GRAMSCI_HEG', 'CLASS_LIB', 'PRAG_DEM', 'PARETO_ELITE'],
  ecology_planet: ['SAITO_ECOCOM', 'SOC_ECO', 'DEGROWTH', 'SHIVA_ECOFEM'],
  statecraft_minigame: ['MACHIAVELLI_REAL', 'LKY_DEV', 'OLIVETTI_COM', 'BERNSTEIN_SOCDEM'],
  left_spectrum: ['BERNSTEIN_SOCDEM', 'LUXEMBURG_COUNCIL', 'LIB_SOC', 'SAITO_ECOCOM', 'KROPOTKIN_ANCOM'],
  right_spectrum: ['EINAUDI_LIBCON', 'ORDOLIB', 'CHESTERTON_DIST', 'PRIMO_NATSYND', 'TRAD_CON'],
  liberty_spectrum: ['MUTUALISM', 'TUCKER_INDANARCH', 'ANARCHO_CAP', 'STIRNER_EGO', 'LIB_SOC'],
  democracy_design: ['HABERMAS_DELIB', 'OSTROM_COMMONS', 'LUXEMBURG_COUNCIL', 'PRAG_DEM'],
  europe_identity: ['EINAUDI_LIBCON', 'HABERMAS_DELIB', 'DEGAULLE_SOV', 'ORDOLIB'],
  cultural_spectrum: ['TRAD_CON', 'RAWLS_SOC_LIB', 'GRAMSCI_HEG', 'WEIL_ROOTS'],
  reform_vs_revolution: ['BERNSTEIN_SOCDEM', 'LUXEMBURG_COUNCIL', 'GRAMSCI_HEG', 'LIB_SOC'],
  unorthodox_econ_minigame: ['GEOLIB', 'MUTUALISM', 'CHESTERTON_DIST', 'PRIMO_NATSYND'],
};

const LENGTH_META: Record<CatalogLengthMode, { label: string; en: string; it: string }> = {
  bodhi: { label: 'Bodhi', en: 'Short', it: 'Breve' },
  irminsul: { label: 'Irminsul', en: 'Standard', it: 'Standard' },
  yggdrasil: { label: 'Yggdrasil', en: 'Deep', it: 'Lungo' },
};

const LENGTH_MODES: CatalogLengthMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

function shuffleIds(ids: readonly string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function TestTopicIcon({ icon, category, color }: { icon?: string; category?: string; color: string }) {
  const key = (icon || category || '').toLowerCase();
  const props = { size: 14, color, strokeWidth: 2.1, 'aria-hidden': true as const };
  if (key.includes('econ') || key.includes('coin')) return <Coins {...props} />;
  if (key.includes('ethic') || key.includes('moral') || key.includes('scale') || key.includes('just')) return <Scale {...props} />;
  if (key.includes('geo') || key.includes('globe') || key.includes('world') || key.includes('euro')) return <Globe {...props} />;
  if (key.includes('tech') || key.includes('cpu') || key.includes('ai')) return <Cpu {...props} />;
  if (key.includes('eco') || key.includes('sprout') || key.includes('planet')) return <Sprout {...props} />;
  if (key.includes('dem') || key.includes('state') || key.includes('landmark') || key.includes('gov')) return <Landmark {...props} />;
  if (key.includes('cult') || key.includes('user') || key.includes('left') || key.includes('right')) return <Users {...props} />;
  if (key.includes('shield') || key.includes('lib')) return <Shield {...props} />;
  if (key.includes('flame') || key.includes('change') || key.includes('scen')) return <Flame {...props} />;
  return <Compass {...props} />;
}

export default function PlayCatalogTestPage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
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

  // Reset and shuffle the card deck cleanly whenever test or lengthMode changes
  useEffect(() => {
    setDeckQueue(shuffleIds(activeQuestions.map((q) => q.id)));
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
        <div className="oa-card" style={{ background: 'var(--card-bg)', textAlign: 'center', padding: '2rem' }}>
          {isIt ? 'Caricamento test…' : 'Loading test…'}
        </div>
      </Shell>
    );
  }

  if (!test) {
    return (
      <Shell>
        <div className="oa-card" style={{ background: 'var(--card-bg)', maxWidth: '600px', margin: '2rem auto', textAlign: 'center' }}>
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
    setDeckQueue(shuffleIds(activeQuestions.map((q) => q.id)));
    setDeferredIds([]);
    setAnsweredOrder([]);
    setAnswers({});
    setCompleted(false);
    setActiveTerm(null);
    setIsDeferring(false);
  };

  const result = completed ? scoreCatalogTest(test, answers, activeQuestions) : null;
  const topArchetype = result?.rankedArchetypes[0];

  const sortedByStrength = result
    ? [...result.axisScores].sort((a, b) => Math.abs(b.score) - Math.abs(a.score))
    : [];
  const strongestAxis = sortedByStrength[0];
  const secondStrongestAxis = sortedByStrength[1];
  const mostBalancedAxis = sortedByStrength[sortedByStrength.length - 1];

  const relatedThinkers = useMemo(() => {
    const preferredIds = TEST_THINKER_MAP[test.id] ?? [];
    const found: TheoreticalAnchor[] = [];
    for (const id of preferredIds) {
      const a = ANCHORS.find((item) => item.anchor_id === id);
      if (a && !found.some((x) => x.anchor_id === a.anchor_id)) found.push(a);
      if (found.length === 3) break;
    }
    if (found.length < 3) {
      for (const a of ANCHORS) {
        if (!found.some((x) => x.anchor_id === a.anchor_id)) found.push(a);
        if (found.length === 3) break;
      }
    }
    return found;
  }, [test.id]);

  const relatedTests = useMemo(
    () =>
      STANDALONE_TESTS.filter((t) => t.id !== test.id && t.category === test.category)
        .concat(STANDALONE_TESTS.filter((t) => t.id !== test.id && t.category !== test.category))
        .slice(0, 2),
    [test.id, test.category]
  );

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
      rankedArchetypes: result.rankedArchetypes.map((m) => ({
        id: m.archetype.id,
        title: m.archetype.title_en,
        fitPct: Math.round(m.fitPct),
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
    const H = 780;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sans = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, sans-serif';
    const round = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // Dark matte slate card
    ctx.fillStyle = '#2F353E';
    round(0, 0, W, H, 28);
    ctx.fill();

    // Accent top stripe
    ctx.save();
    round(0, 0, W, 178, 28);
    ctx.clip();
    ctx.fillStyle = test.accent;
    ctx.fillRect(0, 0, W, 178);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 146, W, 32);
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `700 14px ${sans}`;
    ctx.textAlign = 'left';
    ctx.fillText(
      `OPENAXES  ·  ${(isIt ? test.title_it : test.title_en).toUpperCase()}  ·  ${LENGTH_META[lengthMode].label.toUpperCase()}`,
      40,
      44
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 38px ${sans}`;
    ctx.fillText(isIt ? topArchetype.archetype.title_it : topArchetype.archetype.title_en, 40, 108);
    ctx.textAlign = 'right';
    ctx.font = `800 42px ${sans}`;
    ctx.fillText(`${Math.round(topArchetype.fitPct)}%`, W - 40, 108);
    ctx.font = `700 11px ${sans}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(isIt ? 'AFFINITÀ' : 'MATCH FIT', W - 40, 128);
    ctx.textAlign = 'left';

    // Summary line inside bottom strip
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `500 14px ${sans}`;
    const summary = isIt ? topArchetype.archetype.summary_it : topArchetype.archetype.summary_en;
    ctx.fillText(summary.length > 98 ? `${summary.slice(0, 97)}…` : summary, 40, 168);

    // Axis Breakdown card
    ctx.fillStyle = '#3A414C';
    round(40, 206, W - 80, 320, 18);
    ctx.fill();
    ctx.fillStyle = '#C5CCD4';
    ctx.font = `700 12px ${sans}`;
    ctx.fillText(isIt ? 'I TUOI ASSI' : 'YOUR AXES', 64, 238);

    const axStep = Math.min(68, 250 / Math.max(1, result.axisScores.length));
    result.axisScores.forEach((s, i) => {
      const y = 276 + i * axStep;
      const domPos = s.score >= 0;
      const domPct = domPos ? s.pct : 100 - s.pct;
      const pole = domPos
        ? isIt ? s.axis.pos_it : s.axis.pos_en
        : isIt ? s.axis.neg_it : s.axis.neg_en;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 15px ${sans}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${isIt ? s.axis.name_it : s.axis.name_en} · ${pole}`, 64, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${domPct}%`, W - 64, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      round(64, y + 10, W - 128, 10, 5);
      ctx.fill();
      ctx.fillStyle = s.axis.color;
      round(64, y + 10, Math.max(10, ((W - 128) * domPct) / 100), 10, 5);
      ctx.fill();
    });

    // Runner-up archetypes panel
    ctx.fillStyle = '#3A414C';
    round(40, 550, W - 80, 146, 18);
    ctx.fill();
    ctx.fillStyle = '#C5CCD4';
    ctx.font = `700 12px ${sans}`;
    ctx.fillText(isIt ? 'CLASSIFICA PROFILI' : 'ARCHETYPE RANKING', 64, 582);

    const runnerCols = Math.min(3, Math.max(1, result.rankedArchetypes.length - 1));
    const chipW = (W - 128 - 16 * (runnerCols - 1)) / runnerCols;
    result.rankedArchetypes.slice(1, 1 + runnerCols).forEach((m, i) => {
      const cx = 64 + i * (chipW + 16);
      ctx.fillStyle = '#2F353E';
      round(cx, 602, chipW, 70, 12);
      ctx.fill();
      ctx.fillStyle = '#C5CCD4';
      ctx.font = `700 11px ${sans}`;
      ctx.fillText(`#${i + 2}`, cx + 16, 628);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 15px ${sans}`;
      const lbl = isIt ? m.archetype.title_it : m.archetype.title_en;
      ctx.fillText(lbl.length > 22 ? `${lbl.slice(0, 21)}…` : lbl, cx + 16, 652);
      ctx.textAlign = 'right';
      ctx.fillStyle = test.accent;
      ctx.font = `800 16px ${sans}`;
      ctx.fillText(`${Math.round(m.fitPct)}%`, cx + chipW - 16, 632);
      ctx.textAlign = 'left';
    });

    // Footer
    ctx.fillStyle = '#C5CCD4';
    ctx.font = `700 13px ${sans}`;
    ctx.fillText('LEXP-HUB.GITHUB.IO/OPENAXES ↗', 40, H - 30);
    ctx.textAlign = 'right';
    ctx.font = `600 12px ${sans}`;
    ctx.fillText(`${activeQuestions.length} ${isIt ? 'domande' : 'questions'}`, W - 40, H - 30);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${test.id}-${lengthMode}-result.png`;
    a.click();
  };

  return (
    <Shell>
      <Head>
        <title key="title">
          {`${isIt ? test.title_it : test.title_en} — OpenAxes`}
        </title>
        <meta
          key="og:title"
          property="og:title"
          content={`${isIt ? test.title_it : test.title_en} — OpenAxes`}
        />
      </Head>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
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
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div className="oa-segmented" role="group" aria-label={isIt ? 'Lunghezza' : 'Length'}>
            {LENGTH_MODES.map((m) => {
              const active = lengthMode === m;
              const qCount = getQuestionsForLengthMode(test, m).length;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSwitchMode(m)}
                  className="oa-seg-btn"
                  data-active={active}
                >
                  <span>{isIt ? LENGTH_META[m].it : LENGTH_META[m].en}</span>
                  <span className="oa-mono" style={{ opacity: 0.6, fontSize: '11px' }}>({qCount})</span>
                </button>
              );
            })}
          </div>
          <span className="oa-mono" style={{ fontSize: '0.8rem', color: 'var(--quiet)' }}>
            {answeredCount} / {totalCount}
          </span>
        </div>

        {/* Thin Progress Rail */}
        <div className="oa-progress-rail">
          <div style={{ width: `${progressPct}%`, height: '100%', background: 'var(--accent-em)', transition: 'width 0.2s ease' }} />
        </div>

        {!completed && currentQuestion && (
          <div className="oa-deck-wrap">
            {deckQueue.length > 2 && <div className="oa-deck-peek oa-deck-peek-2" aria-hidden="true" />}
            {deckQueue.length > 1 && <div className="oa-deck-peek oa-deck-peek-1" aria-hidden="true" />}

            <section
              key={currentQuestion.id}
              className={`oa-card oa-deck-front${isDeferring ? ' oa-card-deferring' : ''}`}
              style={{
                background: 'var(--card-bg)',
                border: isCurrentDeferred ? '1.5px solid #D97706' : '1px solid var(--card-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.95rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '8px',
                      background: `${test.accent}18`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <TestTopicIcon icon={test.icon} category={test.category} color={test.accent} />
                  </span>
                  <span className="oa-mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {LENGTH_META[lengthMode].label.toUpperCase()} · {answeredCount} / {totalCount}
                  </span>
                  {deferredIds.length > 0 && (
                    <span
                      className="oa-pill"
                      style={{
                        background: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
                        borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : '#F59E0B',
                        color: isDark ? '#FCD34D' : '#92400E',
                        fontWeight: 700,
                      }}
                    >
                      {deferredIds.length} {isIt ? 'rimandate' : 'deferred'}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', color: 'var(--quiet)' }}>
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
                  color: 'var(--ink-strong)',
                }}
              >
                <GlossaryText
                  text={isIt ? currentQuestion.prompt_it : currentQuestion.prompt_en}
                  locale={locale}
                  onSelectTerm={setActiveTerm}
                />
              </h2>

              <p style={{ margin: 0, fontSize: largeText ? '1rem' : '0.92rem', color: 'var(--quiet)', lineHeight: 1.48 }}>
                <GlossaryText
                  text={isIt ? currentQuestion.context_it : currentQuestion.context_en}
                  locale={locale}
                  onSelectTerm={setActiveTerm}
                />
              </p>

              {activeTerm && (
                <GlossaryTooltip entry={activeTerm} locale={locale} onClose={() => setActiveTerm(null)} />
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '2px' }}>
                {currentQuestion.choices.map((ch) => {
                  const selected = answers[currentQuestion.id] === ch.id;
                  const chLabel = isIt ? ch.label_it : ch.label_en;
                  return (
                    <div
                      key={ch.id}
                      className="oa-card-hover oa-option-btn"
                      style={{
                        position: 'relative',
                        textAlign: 'left',
                        borderRadius: '12px',
                        background: selected ? 'var(--brand-soft)' : 'var(--card-soft)',
                        border: selected ? `2px solid ${test.accent}` : '1px solid var(--card-border)',
                        color: 'var(--ink-strong)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px',
                      }}
                    >
                      <button
                        type="button"
                        className="oa-option-hit"
                        aria-pressed={selected}
                        aria-label={chLabel}
                        onClick={() => handleSelect(ch.id)}
                      />
                      <div style={{ position: 'relative', zIndex: 1, pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <strong style={{ fontSize: largeText ? '1.08rem' : '0.98rem' }}>
                          <GlossaryText
                            text={chLabel}
                            locale={locale}
                            onSelectTerm={setActiveTerm}
                          />
                        </strong>
                        <span style={{ fontSize: largeText ? '0.96rem' : '0.86rem', color: 'var(--quiet)', lineHeight: 1.45 }}>
                          <GlossaryText
                            text={isIt ? ch.reasoning_it : ch.reasoning_en}
                            locale={locale}
                            onSelectTerm={setActiveTerm}
                          />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  paddingTop: '0.55rem',
                  borderTop: '1px solid var(--hair)',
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
                      fontWeight: 500,
                    }}
                    onClick={handleDefer}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    {isIt ? 'Rimanda in fondo' : 'Send to back'}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                    {isIt ? 'Ultima carta rimasta' : 'Last remaining card'}
                  </span>
                )}

                <span className="oa-hide-mobile" style={{ fontSize: '0.74rem', color: 'var(--quiet)' }}>
                  {isIt ? 'Tocca le parole sottolineate per il significato' : 'Tap underlined terms for plain meanings'}
                </span>
              </div>
            </section>
          </div>
        )}

        {completed && result && topArchetype && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Hero Archetype Card */}
            <ScrollReveal>
            <section
              className="oa-card"
              style={{
                background: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderTop: `3px solid ${test.accent}`,
                borderRadius: '20px',
                padding: 'clamp(22px, 4vw, 34px)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
                {LENGTH_META[lengthMode].label.toUpperCase()} · {activeQuestions.length} {isIt ? 'DOMANDE' : 'QUESTIONS'} · {isIt ? 'PROFILO PIÙ AFFINE' : 'CLOSEST ARCHETYPE MATCH'} · <strong style={{ color: 'var(--accent-em)' }}>{Math.round(topArchetype.fitPct)}%</strong>
              </span>
              <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', color: 'var(--ink-strong)' }}>
                {isIt ? topArchetype.archetype.title_it : topArchetype.archetype.title_en}
              </h2>
              <p style={{ margin: 0, fontSize: '1rem', color: 'var(--quiet)', lineHeight: 1.55 }}>
                {isIt ? topArchetype.archetype.summary_it : topArchetype.archetype.summary_en}
              </p>
            </section>
            </ScrollReveal>

            {/* In Practice / Key Tensions */}
            {strongestAxis && mostBalancedAxis && (
              <ScrollReveal>
              <section className="oa-grid-2" style={{ gap: '12px' }}>
                <div className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-em)', fontWeight: 700 }}>
                    {isIt ? 'Cosa ti guida di più' : 'What drives your profile'}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: '0.92rem', color: 'var(--ink-strong)', lineHeight: 1.5 }}>
                    {isIt ? (
                      <>
                        I tuoi pilastri più chiari sono{' '}
                        <strong>
                          {strongestAxis.score >= 0 ? strongestAxis.axis.pos_it : strongestAxis.axis.neg_it}
                        </strong>
                        {secondStrongestAxis && secondStrongestAxis.axis.id !== strongestAxis.axis.id && (
                          <>
                            {' '}e{' '}
                            <strong>
                              {secondStrongestAxis.score >= 0
                                ? secondStrongestAxis.axis.pos_it
                                : secondStrongestAxis.axis.neg_it}
                            </strong>
                          </>
                        )}
                        . Quando le scelte diventano difficili, tendi a difendere questi principi per primi.
                      </>
                    ) : (
                      <>
                        Your clearest anchors are{' '}
                        <strong>
                          {strongestAxis.score >= 0 ? strongestAxis.axis.pos_en : strongestAxis.axis.neg_en}
                        </strong>
                        {secondStrongestAxis && secondStrongestAxis.axis.id !== strongestAxis.axis.id && (
                          <>
                            {' '}and{' '}
                            <strong>
                              {secondStrongestAxis.score >= 0
                                ? secondStrongestAxis.axis.pos_en
                                : secondStrongestAxis.axis.neg_en}
                            </strong>
                          </>
                        )}
                        . Under pressure, you prioritize these commitments first.
                      </>
                    )}
                  </p>
                </div>

                <div className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
                  <div style={{ fontSize: '0.78rem', color: isDark ? '#FCD34D' : '#B45309', fontWeight: 700 }}>
                    {isIt ? 'Dove resti più aperto' : 'Where you stay flexible'}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: '0.92rem', color: 'var(--ink-strong)', lineHeight: 1.5 }}>
                    {isIt ? (
                      <>
                        Su <strong>{mostBalancedAxis.axis.name_it}</strong> mostri la posizione più aperta tra{' '}
                        {mostBalancedAxis.axis.neg_it.toLowerCase()} e {mostBalancedAxis.axis.pos_it.toLowerCase()}: è il punto in cui valuti di più caso per caso.
                      </>
                    ) : (
                      <>
                        On <strong>{mostBalancedAxis.axis.name_en}</strong> you stay most open between{' '}
                        {mostBalancedAxis.axis.neg_en.toLowerCase()} and {mostBalancedAxis.axis.pos_en.toLowerCase()}: this is where you weigh context most carefully.
                      </>
                    )}
                  </p>
                </div>
              </section>
              </ScrollReveal>
            )}

            {/* Plain-Language Axis Breakdown */}
            <ScrollReveal>
            <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--ink-strong)' }}>
                {isIt ? 'I Tuoi Assi Spiegati in Breve' : 'Your Axes in Plain Language'}
              </h3>
              {result.axisScores.map((s) => {
                const domPos = s.score >= 0;
                const domPct = domPos ? s.pct : 100 - s.pct;
                const domLabel = domPos
                  ? isIt ? s.axis.pos_it : s.axis.pos_en
                  : isIt ? s.axis.neg_it : s.axis.neg_en;
                return (
                  <div key={s.axis.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '0.92rem', marginBottom: '5px', gap: '8px' }}>
                      <strong style={{ color: 'var(--ink-strong)' }}>{isIt ? s.axis.name_it : s.axis.name_en}</strong>
                      <span className="oa-mono" style={{ fontWeight: 700, color: s.axis.color }}>
                        {domPct}% {domLabel}
                      </span>
                    </div>
                    <div style={{ height: '10px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', position: 'relative', overflow: 'hidden' }}>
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
                      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '2px', background: 'var(--ink-strong)' }} />
                    </div>
                    <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--quiet)', marginTop: '4px' }}>
                      <span>{isIt ? s.axis.neg_it : s.axis.neg_en}</span>
                      <span>{isIt ? s.axis.pos_it : s.axis.pos_en}</span>
                    </div>
                    <p style={{ margin: '5px 0 0', fontSize: '0.84rem', color: 'var(--quiet)', lineHeight: 1.45 }}>
                      {getAxisPlainInsight(s, locale)}
                    </p>
                  </div>
                );
              })}
            </section>
            </ScrollReveal>

            {/* Full Archetype Ranking */}
            <ScrollReveal>
            <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--ink-strong)' }}>
                {isIt ? 'Classifica Completa dei Profili' : 'Full Archetype Spectrum'}
              </h3>
              {result.rankedArchetypes.map((m, idx) => {
                const pct = Math.round(m.fitPct);
                const isWinner = idx === 0;
                return (
                  <div
                    key={m.archetype.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: isWinner ? 'var(--brand-soft)' : 'var(--card-soft)',
                      border: isWinner ? '1.5px solid var(--accent-em)' : 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                      <strong style={{ fontSize: '0.94rem', color: 'var(--ink-strong)' }}>
                        #{idx + 1} · {isIt ? m.archetype.title_it : m.archetype.title_en}
                      </strong>
                      <span className="oa-mono" style={{ fontWeight: 700, color: isWinner ? 'var(--accent-em)' : 'var(--quiet)' }}>
                        {pct}%
                      </span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: isWinner ? test.accent : '#6B7280' }} />
                    </div>
                    <span style={{ fontSize: '0.82rem', color: 'var(--quiet)', lineHeight: 1.4 }}>
                      {isIt ? m.archetype.summary_it : m.archetype.summary_en}
                    </span>
                  </div>
                );
              })}
            </section>
            </ScrollReveal>

            {/* Related Thinkers */}
            <ScrollReveal>
            <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', color: 'var(--ink-strong)' }}>
                {isIt ? 'Autori da approfondire su questo tema' : 'Thinkers to explore on this topic'}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '10px' }}>
                {relatedThinkers.map((th) => (
                  <div
                    key={th.anchor_id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px',
                      borderRadius: '12px',
                      background: 'var(--card-soft)',
                    }}
                  >
                    <img
                      src={`${BASE_PATH}/portraits/${th.anchor_id}.jpg`}
                      alt={th.thinker_name}
                      style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, background: 'var(--card-soft)' }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {th.thinker_name}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--quiet)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {th.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
            </ScrollReveal>

            {/* Next Recommended Tests */}
            <ScrollReveal>
            <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.02rem', color: 'var(--ink-strong)' }}>
                {isIt ? 'Prossimi test consigliati' : 'Suggested next tests'}
              </h3>
              <div className="oa-grid-2" style={{ gap: '10px' }}>
                {relatedTests.map((rt) => (
                  <Link
                    key={rt.id}
                    href={`/play?id=${rt.id}&mode=${lengthMode}`}
                    className="oa-card-hover"
                    style={{
                      display: 'block',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: 'var(--card-soft)',
                    }}
                  >
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--ink-strong)' }}>
                      {isIt ? rt.title_it : rt.title_en}
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--quiet)' }}>
                      {isIt ? rt.subtitle_it : rt.subtitle_en}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
            </ScrollReveal>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <button type="button" className="oa-btn oa-btn-primary" onClick={handleDownloadPng}>
                {isIt ? 'Scarica Poster PNG ↓' : 'Download PNG Poster ↓'}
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
