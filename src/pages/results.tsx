import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FileDown } from 'lucide-react';
import { CompassProjection } from '@/components/canvas/CompassProjection';
import { ExploreAffinities } from '@/components/canvas/ExploreAffinities';
import { FullDossierPanel } from '@/components/canvas/FullDossierPanel';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { SpiderTopology } from '@/components/canvas/SpiderTopology';
import { TreeTopology } from '@/components/canvas/TreeTopology';
import { UncertaintyBoundary } from '@/components/canvas/UncertaintyBoundary';
import { Shell } from '@/components/layout/Shell';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { RecalibrationEvent, ResponseRecord, TheoreticalAnchor } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import {
  computeStructuralTraits,
  projectToCompass,
  rankTheoreticalAnchors,
} from '@/engine/math/projection';
import { vectorToRecord } from '@/engine/math/vector';
import {
  ArchivedTestResult,
  loadArchiveTestResults,
} from '@/engine/catalog/history';
import { buildFullMarkdownReport } from '@/engine/exportReport';
import { openAndPrintPdfReport } from '@/engine/exportPdfReport';
import { useOpenAxesStore } from '@/engine/state/store';
import { RECAL_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];

/** Non-destructive sample profile used when visiting /results?demo=1 */
const DEMO_POSITIONS = new Float64Array([74, -68, 70, 18, 86, 72]);
const DEMO_DOUBT = new Float64Array([16, 18, 18, 24, 14, 16]);
const DEMO_RESPONSES: ResponseRecord[] = [
  { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 1 },
  { node_id: 'ECO_ROOT_001', tier: 1, category: 'Economy', choice_id: 'A', choice_label: 'Public & cooperative commons', timestamp: 2 },
  { node_id: 'CUL_ROOT_001', tier: 1, category: 'Culture', choice_id: 'C', choice_label: 'Open civic pluralism', timestamp: 3 },
  { node_id: 'PRG_ROOT_001', tier: 1, category: 'Progress', choice_id: 'B', choice_label: 'Precautionary public science', timestamp: 4 },
  { node_id: 'ECL_ROOT_001', tier: 1, category: 'Ecology', choice_id: 'A', choice_label: 'Binding planetary limits', timestamp: 5 },
  { node_id: 'JUS_ROOT_001', tier: 1, category: 'Justice', choice_id: 'A', choice_label: 'Restorative mediation', timestamp: 6 },
  { node_id: 'ECL_BR_002', tier: 2, category: 'Ecology', choice_id: 'A', choice_label: 'Watershed commons governance', timestamp: 7 },
  { node_id: 'SOV_BR_002', tier: 2, category: 'Sovereignty', choice_id: 'C', choice_label: 'Recallable municipal delegates', timestamp: 8 },
];
const DEMO_GRAFTS: RecalibrationEvent[] = [
  {
    rule_id: 'GRAFT_GEO_ECL_03',
    description: 'Adjusts Ecology toward Human Utility when climate responses rely on centralized mega-infrastructure.',
    triggered_by_node: 'ECL_BR_002',
    triggered_by_choice: 'Watershed commons governance',
    applied_updates: [
      { axis: 'Ecology', recalibration_factor: -0.05, uncertainty_penalty: 5 },
      { axis: 'Progress', recalibration_factor: 0.08, uncertainty_penalty: 4 },
    ],
  },
];

export default function ResultsPage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;
  const [manualDemo, setManualDemo] = useState(false);
  const [archiveResults, setArchiveResults] = useState<ArchivedTestResult[]>([]);
  const [pdfBusy, setPdfBusy] = useState(false);

  const {
    mode: storeMode,
    status,
    positions: storePositions,
    doubt: storeDoubt,
    responses: storeResponses,
    recalibrationEvents: storeGrafts,
    conflictOverrides,
    setConflictOverride,
    resetSession,
    hydrateCheckpoint,
  } = useOpenAxesStore();

  useEffect(() => {
    hydrateCheckpoint();
    setArchiveResults(loadArchiveTestResults());
  }, [hydrateCheckpoint]);

  const queryDemo = router.isReady && router.query.demo === '1';
  const isDemo = queryDemo || manualDemo || (status === 'idle' && storeResponses.length === 0);

  const mode = isDemo ? 'yggdrasil' : storeMode;
  const positions = isDemo ? DEMO_POSITIONS : storePositions;
  const doubt = isDemo ? DEMO_DOUBT : storeDoubt;
  const responses = isDemo ? DEMO_RESPONSES : storeResponses;
  const recalibrationEvents = isDemo ? DEMO_GRAFTS : storeGrafts;

  const rankedAnchors = rankTheoreticalAnchors(positions, doubt, ANCHORS);
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);
  const modeCfg = MODE_CONFIGS[mode];
  const deepCount = responses.filter((r) => r.tier >= 2).length;
  const traits = computeStructuralTraits(
    doubt,
    responses.length,
    deepCount,
    recalibrationEvents.length
  );

  const handleExportJson = () => {
    const payload = {
      framework: 'OpenAxes',
      mode: modeCfg.label,
      nodesEvaluated: responses.length,
      trunkCoherencePct: Number(coherence.toFixed(1)),
      meanDoubtPct: Number(meanDoubt.toFixed(1)),
      canopyCompass: compass,
      positionVector: vectorToRecord(positions),
      doubtVector: vectorToRecord(doubt),
      responses,
      revisionGrafts: recalibrationEvents,
      topAnchors: rankedAnchors.slice(0, 5).map((m) => ({
        label: m.anchor.label,
        thinker: m.anchor.thinker_name,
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
    a.download = `openaxes-${mode}-tree.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    setPdfBusy(true);
    try {
      await openAndPrintPdfReport(
        {
          locale,
          mode,
          positions,
          doubt,
          coherence,
          compass,
          rankedAnchors,
          traits,
          responses,
          recalibrationEvents,
          conflictOverrides,
          archiveResults,
        },
        process.env.NEXT_PUBLIC_BASE_PATH || ''
      );
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportReport = () => {
    const markdown = buildFullMarkdownReport({
      locale,
      mode,
      positions,
      doubt,
      coherence,
      compass,
      rankedAnchors,
      traits,
      responses,
      recalibrationEvents,
      conflictOverrides,
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${mode}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const topAnchor = rankedAnchors[0];
  const topThinkerPct = topAnchor ? Math.round(topAnchor.confidenceScore) : 0;

  return (
    <Shell flushBottom>
      {isDemo && (
        <div
          className="oa-card"
          style={{
            marginBottom: '1.25rem',
            padding: '13px 18px',
            background: '#15251e',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '14px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '0.9rem' }}>
            <strong>{locale === 'it' ? 'Anteprima di esempio.' : 'Sample preview.'}</strong>{' '}
            {locale === 'it'
              ? 'Profilo dimostrativo per esplorare la pagina completa senza rifare il test.'
              : 'Showing a sample profile so you can inspect the full results page without retaking the test.'}
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!queryDemo && storeResponses.length > 0 && (
              <button
                type="button"
                className="oa-btn"
                style={{ padding: '6px 14px', fontSize: '12.5px', background: 'rgba(255,255,255,0.14)', color: '#FFFFFF' }}
                onClick={() => setManualDemo(false)}
              >
                {locale === 'it' ? 'Torna al mio risultato' : 'Back to my result'}
              </button>
            )}
            <Link
              href="/evaluate"
              className="oa-btn"
              style={{ padding: '6px 15px', fontSize: '12.5px', background: '#FFFFFF', color: '#15251e', fontWeight: 700 }}
            >
              {locale === 'it' ? 'Fai il tuo test →' : 'Take your own test →'}
            </Link>
          </div>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        <div>
          <h1
            className="oa-serif"
            style={{ margin: '0 0 0.35rem', fontSize: 'clamp(32px, 4.2vw, 46px)', lineHeight: 1.05 }}
          >
            {t.titleStart}
            <em>{t.titleEm}</em>.
          </h1>
          {topAnchor && (
            <div style={{ fontSize: '0.96rem', fontWeight: 600, color: '#17221D', marginBottom: '0.2rem' }}>
              {topAnchor.anchor.label} · {topAnchor.anchor.thinker_name} ({topThinkerPct}%)
            </div>
          )}
          <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
            {modeCfg.label} · {responses.length} {t.nodes} · {t.coherence}: {coherence.toFixed(0)}% ·{' '}
            {t.grafts}: {recalibrationEvents.length}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="oa-btn oa-btn-primary"
            style={{ background: '#1D4B3B', borderColor: '#1D4B3B', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            onClick={() => void handleExportPdf()}
            disabled={pdfBusy}
          >
            <FileDown size={15} aria-hidden="true" />
            {pdfBusy
              ? locale === 'it' ? 'Preparazione PDF…' : 'Preparing PDF…'
              : t.exportReport}
          </button>
          <button
            type="button"
            className="oa-btn oa-btn-secondary"
            style={{ background: '#FFFFFF', borderColor: 'rgba(23, 34, 29, 0.14)' }}
            onClick={handleExportReport}
          >
            {t.exportMarkdown}
          </button>
          <button
            type="button"
            className="oa-btn oa-btn-secondary"
            style={{ background: '#FFFFFF', borderColor: 'rgba(23, 34, 29, 0.14)' }}
            onClick={handleExportJson}
          >
            {t.exportJson}
          </button>
          <Link
            href="/"
            className="oa-btn oa-btn-secondary"
            style={{ background: '#FFFFFF', borderColor: 'rgba(23, 34, 29, 0.14)' }}
            onClick={() => resetSession()}
          >
            {t.newEval}
          </Link>
        </div>
      </div>

      {/* Quick-Jump Section Bar */}
      <nav
        aria-label={locale === 'it' ? 'Sezioni del risultato' : 'Result sections'}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '1.75rem',
        }}
      >
        {(
          [
            ['#posters', locale === 'it' ? 'Poster & Export' : 'Posters & Export'],
            ['#compass', locale === 'it' ? 'Bussola & Assi' : 'Compass & Axes'],
            ['#dossier', locale === 'it' ? 'Profilo Completo' : 'Full Profile'],
            ['#affinities', locale === 'it' ? 'Affinità & Confronto' : 'Affinities & Compare'],
            ['#reasoning-tree', locale === 'it' ? 'Albero del Ragionamento' : 'Reasoning Tree'],
          ] as [string, string][]
        ).map(([href, label], idx) => (
          <a
            key={href}
            href={href}
            className="oa-pill"
            style={{
              background: idx === 0 ? '#1D4B3B' : '#FFFFFF',
              color: idx === 0 ? '#FFFFFF' : '#17221D',
              borderColor: idx === 0 ? '#1D4B3B' : 'rgba(23, 34, 29, 0.14)',
              fontWeight: 600,
              fontSize: '0.78rem',
              padding: '6px 14px',
            }}
          >
            {label}
          </a>
        ))}
      </nav>

      {/* 1. Primary Export Hub: Shareable Posters right beneath the top export bar */}
      <section id="posters" style={{ marginBottom: '2.5rem', scrollMarginTop: '92px' }}>
        <ShareResultCard
          modeLabel={modeCfg.label}
          positions={positions}
          doubt={doubt}
          rankedAnchors={rankedAnchors}
          graftCount={recalibrationEvents.length}
          responses={responses}
          recalibrationEvents={recalibrationEvents}
          conflictOverrides={conflictOverrides}
          defaultFormat="compact"
        />
      </section>

      {/* 2. Core Quantitative Snapshot: Compass + 6 Axes */}
      <section
        id="compass"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '2.5rem',
          scrollMarginTop: '92px',
        }}
      >
        <h2 className="oa-serif" style={{ margin: '0 0 18px', fontSize: 'clamp(24px, 3vw, 32px)' }}>
          {locale === 'it' ? 'Bussola e assi principali' : 'Compass and core axes'}
        </h2>
        <div className="oa-grid-2">
          <CompassProjection positions={positions} doubt={doubt} topAnchors={rankedAnchors} />
          <UncertaintyBoundary positions={positions} doubt={doubt} />
        </div>
      </section>

      {/* 3. Full Dossier Panel */}
      <section
        id="dossier"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '2.5rem',
          scrollMarginTop: '92px',
        }}
      >
        <h2 className="oa-serif" style={{ margin: '0 0 18px', fontSize: 'clamp(24px, 3vw, 32px)' }}>
          {locale === 'it' ? 'Profilo completo' : 'Full profile'}
        </h2>
        <FullDossierPanel
          positions={positions}
          doubt={doubt}
          responses={responses}
          rankedAnchors={rankedAnchors}
          conflictOverrides={conflictOverrides}
          onSetConflictOverride={setConflictOverride}
        />
      </section>

      {/* 4. Tabbed Affinities & Comparisons */}
      <section
        id="affinities"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '2.5rem',
          scrollMarginTop: '92px',
        }}
      >
        <h2 className="oa-serif" style={{ margin: '0 0 18px', fontSize: 'clamp(24px, 3vw, 32px)' }}>
          {locale === 'it' ? 'Affinità e confronto' : 'Affinities and compare'}
        </h2>
        <ExploreAffinities
          mode={modeCfg.label}
          positions={positions}
          doubt={doubt}
          rankedAnchors={rankedAnchors}
        />
      </section>

      {/* 5. Reasoning Tree & Revisions */}
      <section
        id="reasoning-tree"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          scrollMarginTop: '92px',
        }}
      >
        <h2 className="oa-serif" style={{ margin: '0 0 18px', fontSize: 'clamp(24px, 3vw, 32px)' }}>
          {locale === 'it' ? 'Albero del ragionamento e revisioni' : 'Reasoning tree and revisions'}
        </h2>

        <article
          className="oa-card"
          style={{
            marginBottom: '1.5rem',
            background: '#FFFFFF',
            border: '1px solid rgba(23, 34, 29, 0.12)',
          }}
        >
          <header
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '1rem',
            }}
          >
            <h3 className="oa-serif" style={{ margin: 0, fontSize: '22px' }}>
              {t.treeTitleStart}
              <em>{t.treeTitleEm}</em>
            </h3>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '14px',
                fontSize: '0.8rem',
                color: 'var(--quiet)',
              }}
            >
              <span><span style={{ color: '#26342e' }}>●</span> {t.confirmed}</span>
              <span><span style={{ color: '#b85d3b' }}>●</span> {t.revisedGraft}</span>
              <span><span style={{ color: '#d69e36' }}>●</span> {t.openTension}</span>
            </div>
          </header>

          <TreeTopology
            responses={responses}
            recalibrationEvents={recalibrationEvents}
            positions={positions}
            doubt={doubt}
          />
        </article>

        <div className="oa-grid-2" style={{ alignItems: 'start' }}>
          <SpiderTopology positions={positions} doubt={doubt} />

          <div
            className="oa-card"
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(23, 34, 29, 0.12)',
            }}
          >
            <h3 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '22px' }}>
              {t.grafts}
            </h3>
            {recalibrationEvents.length === 0 ? (
              <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                {t.noGrafts}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recalibrationEvents.map((ev) => (
                  <div
                    key={ev.rule_id}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: '12px',
                      background: '#F6F8F5',
                      borderLeft: '3px solid var(--accent-crimson)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: 'var(--accent-crimson)',
                      }}
                    >
                      {t.triggeredBy} “{ev.triggered_by_choice}”
                    </div>
                    <p style={{ margin: '0.25rem 0', fontSize: '0.88rem' }}>
                      {locale === 'it' ? RECAL_IT[ev.rule_id] ?? ev.description : ev.description}
                    </p>
                    <div className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--quiet)' }}>
                      {ev.applied_updates
                        .map(
                          (u) =>
                            `${u.axis}: ${(u.recalibration_factor * 100).toFixed(0)}, +${u.uncertainty_penalty.toFixed(0)}% ${locale === 'it' ? 'dubbio' : 'doubt'}`
                        )
                        .join(' | ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Full-Bleed Dark Forest Band (flush above dark footer) */}
      <section className="oa-band-full-dark" style={{ marginTop: '56px' }}>
        <div className="oa-band-full-inner">
          <h2 className="oa-serif" style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 3.6vw, 40px)', color: '#FFFFFF' }}>
            {locale === 'it' ? (
              <>
                Continua a <em>esplorare</em>.
              </>
            ) : (
              <>
                Continue <em>exploring</em>.
              </>
            )}
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 26px', maxWidth: '540px', fontSize: '15.5px', lineHeight: 1.55 }}>
            {locale === 'it'
              ? 'Avvia una nuova valutazione, prova un test tematico nell’Archivio oppure ispeziona tutti i pensatori nell’Atlante.'
              : 'Start a fresh evaluation, try a focused test in the Archive, or inspect every theorist in the Atlas.'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <button
              type="button"
              className="oa-btn"
              style={{ background: '#FFFFFF', color: '#15251E', fontWeight: 700 }}
              onClick={() => {
                resetSession();
                void router.push('/evaluate');
              }}
            >
              {locale === 'it' ? 'Nuova valutazione →' : 'New Evaluation →'}
            </button>
            <Link href="/tests" className="oa-footer-pill">
              {locale === 'it' ? 'Esplora l’Archivio' : 'Browse Archive'}
            </Link>
            <Link href="/atlas" className="oa-footer-pill">
              {locale === 'it' ? 'Apri Atlante' : 'Inspect Atlas'}
            </Link>
          </div>
        </div>
      </section>
    </Shell>
  );
}
