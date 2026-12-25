import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowRight, FileDown, FolderArchive, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { CompassProjection } from '@/components/canvas/CompassProjection';
import { DistinctionPanel } from '@/components/canvas/DistinctionPanel';
import { ExploreAffinities } from '@/components/canvas/ExploreAffinities';
import { FullDossierPanel } from '@/components/canvas/FullDossierPanel';
import { ReadingListPanel } from '@/components/canvas/ReadingListPanel';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { SpectraRoseChart } from '@/components/canvas/SpectraRoseChart';
import { SpiderTopology } from '@/components/canvas/SpiderTopology';
import { TreeTopology } from '@/components/canvas/TreeTopology';
import { UncertaintyBoundary } from '@/components/canvas/UncertaintyBoundary';
import { Shell } from '@/components/layout/Shell';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { RecalibrationEvent, ResponseRecord, TestMode, TheoreticalAnchor } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import {
  projectToCompass,
  rankTheoreticalAnchors,
} from '@/engine/math/projection';
import { classifyAnchorFamily, SPECTRUM_FAMILIES } from '@/engine/math/projectionsExtended';
import { vectorToRecord } from '@/engine/math/vector';
import {
  ArchivedTestResult,
  loadArchiveTestResults,
} from '@/engine/catalog/history';
import { exportBinaryPdf, exportCarouselZip } from '@/engine/export/carouselRenderer';
import { DEFAULT_EXPORT_OPTIONS, ExportOptions } from '@/engine/export/types';
import { buildFullMarkdownReport } from '@/engine/exportReport';
import { useOpenAxesStore } from '@/engine/state/store';
import { RECAL_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const RECOMMENDED_ARCHIVE_TESTS = [
  { id: 'openvalues_tree', href: '/values', title_en: 'OpenValues', title_it: 'OpenValues', desc_en: 'Fast branching value tree', desc_it: 'Albero decisionale rapido sui valori' },
  { id: 'econ_architecture', href: '/play?test=econ_architecture', title_en: 'Economic Architecture', title_it: 'Architettura Economica', desc_en: 'Property, credit, labor & trade', desc_it: 'Proprietà, credito, lavoro e commercio' },
  { id: 'moral_ethics', href: '/play?test=moral_ethics', title_en: 'Moral Foundations & Ethics', title_it: 'Etica e Fondamenti Morali', desc_en: 'Duty, outcomes & virtue', desc_it: 'Dovere, conseguenze e virtù' },
  { id: 'democracy_design', href: '/play?test=democracy_design', title_en: 'Democracy & Constitutional Design', title_it: 'Democrazia e Costituzione', desc_en: 'Referenda, sortition & federalism', desc_it: 'Referendum, sorteggio e federalismo' },
];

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
  const [zipBusy, setZipBusy] = useState(false);
  const [activeSection, setActiveSection] = useState('#posters');
  const [exportOptions, setExportOptions] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [simPositions, setSimPositions] = useState<Float64Array | null>(null);

  const toggleExportOption = (key: keyof ExportOptions) => {
    setExportOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const {
    mode: storeMode,
    positions: storePositions,
    doubt: storeDoubt,
    responses: storeResponses,
    recalibrationEvents: storeGrafts,
    conflictOverrides,
    setConflictOverride,
    extendSession,
    resetSession,
    hydrateCheckpoint,
  } = useOpenAxesStore();

  useEffect(() => {
    hydrateCheckpoint();
    setArchiveResults(loadArchiveTestResults());
  }, [hydrateCheckpoint]);

  const queryDemo = router.isReady && router.query.demo === '1';
  const isDemo = queryDemo || manualDemo || storeResponses.length === 0;

  const mode = isDemo ? 'yggdrasil' : storeMode;
  const basePositions = isDemo ? DEMO_POSITIONS : storePositions;
  const positions = simPositions ?? basePositions;
  const doubt = isDemo ? DEMO_DOUBT : storeDoubt;
  const responses = isDemo ? DEMO_RESPONSES : storeResponses;
  const recalibrationEvents = isDemo ? DEMO_GRAFTS : storeGrafts;
  const simulating = simPositions !== null;

  const handleToggleSimulate = () => {
    setSimPositions((prev) => (prev ? null : new Float64Array(basePositions)));
  };
  const handleChangeSimAxis = (idx: number, val: number) => {
    setSimPositions((prev) => {
      const next = new Float64Array(prev ?? basePositions);
      next[idx] = val;
      return next;
    });
  };
  const handleResetSimulation = () => {
    setSimPositions(new Float64Array(basePositions));
  };

  const nextExtendMode: TestMode | null =
    !isDemo && mode === 'bodhi' ? 'irminsul' : !isDemo && mode === 'irminsul' ? 'yggdrasil' : null;

  const handleExtend = (target: TestMode) => {
    extendSession(target);
    void router.push('/evaluate');
  };

  const tocSections = [
    { href: '#posters', en: 'Posters & Export', it: 'Poster & Export' },
    { href: '#reasoning-tree', en: 'Reasoning Tree', it: 'Albero & Revisioni' },
    { href: '#compass', en: 'Compass & Axes', it: 'Bussola & Assi' },
    { href: '#distinction', en: 'Distinction & Spectra', it: 'Distinzione & Spettri' },
    { href: '#dossier', en: 'Full Profile', it: 'Profilo Completo' },
    { href: '#readings', en: 'Further Reading', it: 'Letture' },
    { href: '#affinities', en: 'Affinities & Compare', it: 'Affinità & Confronto' },
  ];

  // Scrollspy for sticky right TOC
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const ids = ['#posters', '#reasoning-tree', '#compass', '#distinction', '#dossier', '#readings', '#affinities'];
    const els = ids.map((sel) => document.querySelector(sel)).filter((el): el is Element => Boolean(el));
    if (els.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-18% 0px -60% 0px', threshold: 0 }
    );
    for (const el of els) obs.observe(el);
    return () => obs.disconnect();
  }, [isDemo]);

  const rankedAnchors = rankTheoreticalAnchors(positions, doubt, ANCHORS);
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);
  const modeCfg = MODE_CONFIGS[mode];
  const topAnchor = rankedAnchors[0];
  const topFamily = topAnchor
    ? SPECTRUM_FAMILIES.find((f) => f.id === classifyAnchorFamily(topAnchor.anchor)) ?? SPECTRUM_FAMILIES[2]!
    : SPECTRUM_FAMILIES[2]!;
  const activeTocIndex = Math.max(0, tocSections.findIndex((s) => s.href === activeSection));
  const tocProgressPct = Math.round(((activeTocIndex + 1) / tocSections.length) * 100);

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
      await exportBinaryPdf({
        locale,
        modeLabel: modeCfg.label,
        positions,
        doubt,
        rankedAnchors,
        responses,
        recalibrationEvents,
        archiveResults,
        options: exportOptions,
        basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportCarouselZip = async () => {
    setZipBusy(true);
    try {
      await exportCarouselZip({
        locale,
        modeLabel: modeCfg.label,
        positions,
        doubt,
        rankedAnchors,
        responses,
        recalibrationEvents,
        archiveResults,
        options: exportOptions,
        basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
      });
    } finally {
      setZipBusy(false);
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
      traits: [],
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

  const topThinkerPct = topAnchor ? Math.round(topAnchor.confidenceScore) : 0;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

  return (
    <Shell flushBottom>
      {simulating && (
        <div
          className="oa-card"
          data-tone="dark"
          style={{
            marginBottom: '1rem',
            padding: '11px 16px',
            background: '#1D4B3B',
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
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.88rem' }}>
            <SlidersHorizontal size={15} aria-hidden="true" />
            <strong>{locale === 'it' ? 'Modalità simulazione attiva.' : 'Live simulation active.'}</strong>{' '}
            {locale === 'it' ? 'Le modifiche non sovrascrivono il test salvato.' : 'Changes do not overwrite your saved test.'}
          </span>
          <button
            type="button"
            className="oa-btn"
            style={{ padding: '5px 12px', fontSize: '12px', background: '#FFFFFF', color: '#15251E', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            onClick={() => setSimPositions(null)}
          >
            <RotateCcw size={12} aria-hidden="true" />
            {locale === 'it' ? 'Ripristina il mio risultato' : 'Restore my result'}
          </button>
        </div>
      )}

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
              ? 'Stai visualizzando un profilo di esempio per esplorare la pagina dei risultati prima di fare il test.'
              : 'Showing a sample profile so you can explore the full results page before taking the test.'}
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

      {/* Upgraded Spectrum-Tinted Result Hero Card */}
      <div
        className="oa-card"
        data-tone="dark"
        style={{
          marginBottom: '1.25rem',
          padding: 'clamp(18px, 3vw, 26px)',
          background: '#15251E',
          color: '#FFFFFF',
          border: 'none',
          borderRadius: '20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '18px 24px',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 10px',
                borderRadius: '999px',
                background: topFamily.color,
                color: '#FFFFFF',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}
            >
              {locale === 'it' ? topFamily.title_it : topFamily.title_en}
            </span>
            <span style={{ fontSize: '0.78rem', color: '#B0BCB3' }}>
              {modeCfg.label} · {responses.length} {t.nodes} · {t.coherence} {coherence.toFixed(0)}% · {t.grafts}: {recalibrationEvents.length}
            </span>
          </div>

          <h1
            className="oa-serif"
            style={{ margin: '0 0 8px', fontSize: 'clamp(28px, 3.8vw, 42px)', lineHeight: 1.06, color: '#FFFFFF' }}
          >
            {topAnchor ? topAnchor.anchor.label : `${t.titleStart}${t.titleEm}.`}
          </h1>

          {topAnchor && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <img
                src={`${basePath}/portraits/${topAnchor.anchor.anchor_id}.jpg`}
                alt={topAnchor.anchor.thinker_name}
                width={40}
                height={40}
                style={{ width: '40px', height: '40px', borderRadius: '10px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
              />
              <div style={{ fontSize: '0.88rem', lineHeight: 1.3 }}>
                <div style={{ fontWeight: 700, color: '#F4F7F5' }}>
                  {topAnchor.anchor.thinker_name}{' '}
                  <span style={{ color: '#A7F3D0' }}>({topThinkerPct}%)</span>
                </div>
                <div style={{ color: '#B0BCB3', fontSize: '0.78rem' }}>{topAnchor.anchor.school_of_thought}</div>
              </div>
            </div>
          )}

          {/* Export action row */}
          <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="oa-btn"
              style={{
                background: '#FFFFFF',
                color: '#15251E',
                padding: '7px 13px',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
              onClick={() => void handleExportPdf()}
              disabled={pdfBusy}
            >
              <FileDown size={14} aria-hidden="true" />
              {pdfBusy ? 'PDF…' : 'PDF'}
            </button>
            <button
              type="button"
              className="oa-btn"
              style={{
                background: 'rgba(255,255,255,0.12)',
                color: '#FFFFFF',
                border: '1px solid rgba(255,255,255,0.2)',
                padding: '7px 13px',
                fontSize: '12.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
              onClick={() => void handleExportCarouselZip()}
              disabled={zipBusy}
            >
              <FolderArchive size={14} aria-hidden="true" />
              {zipBusy ? 'ZIP…' : locale === 'it' ? 'Carosello ZIP' : 'Carousel ZIP'}
            </button>
            <button
              type="button"
              className="oa-btn"
              style={{
                background: 'rgba(255,255,255,0.1)',
                color: '#E8ECE6',
                border: '1px solid rgba(255,255,255,0.16)',
                padding: '7px 12px',
                fontSize: '12.5px',
              }}
              onClick={handleExportReport}
            >
              Markdown
            </button>
            <button
              type="button"
              className="oa-btn"
              style={{
                background: 'rgba(255,255,255,0.1)',
                color: '#E8ECE6',
                border: '1px solid rgba(255,255,255,0.16)',
                padding: '7px 12px',
                fontSize: '12.5px',
              }}
              onClick={handleExportJson}
            >
              JSON
            </button>
            <Link
              href="/"
              className="oa-btn"
              style={{
                background: 'transparent',
                color: '#B0BCB3',
                border: '1px solid rgba(255,255,255,0.16)',
                padding: '7px 12px',
                fontSize: '12.5px',
              }}
              onClick={() => resetSession()}
            >
              {t.newEval}
            </Link>
          </div>
        </div>

        {/* Progressive Depth Extension Box (or quick jump to simulation when on Yggdrasil/demo) */}
        <div
          style={{
            padding: '15px 16px',
            borderRadius: '14px',
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(167, 243, 208, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {nextExtendMode ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                <strong style={{ fontSize: '0.94rem', color: '#FFFFFF' }}>
                  {locale === 'it'
                    ? `Approfondisci fino a ${MODE_CONFIGS[nextExtendMode].label}`
                    : `Deepen your result with ${MODE_CONFIGS[nextExtendMode].label}`}
                </strong>
                <span className="oa-mono" style={{ fontSize: '0.78rem', color: '#A7F3D0', fontWeight: 700 }}>
                  {responses.length}/{MODE_CONFIGS[nextExtendMode].targetNodes}
                </span>
              </div>
              <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, Math.round((responses.length / MODE_CONFIGS[nextExtendMode].targetNodes) * 100))}%`,
                    height: '100%',
                    background: '#34D399',
                    borderRadius: '999px',
                  }}
                />
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#B0BCB3', lineHeight: 1.45 }}>
                {locale === 'it'
                  ? 'Le tue risposte restano salvate: rispondi solo alle domande aggiuntive per ridurre il dubbio.'
                  : 'Keep all answers you already gave — only answer the additional questions to sharpen accuracy.'}
              </p>
              <button
                type="button"
                className="oa-btn"
                style={{
                  background: '#A7F3D0',
                  color: '#15251E',
                  fontWeight: 700,
                  fontSize: '13px',
                  justifyContent: 'space-between',
                }}
                onClick={() => handleExtend(nextExtendMode)}
              >
                <span>
                  {locale === 'it'
                    ? `Continua verso ${MODE_CONFIGS[nextExtendMode].label} (${MODE_CONFIGS[nextExtendMode].targetNodes})`
                    : `Continue to ${MODE_CONFIGS[nextExtendMode].label} (${MODE_CONFIGS[nextExtendMode].targetNodes})`}
                </span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#FFFFFF' }}>
                {locale === 'it' ? 'Esplora gli scenari "cosa succede se…"' : 'Explore “what if” scenarios'}
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#B0BCB3', lineHeight: 1.45 }}>
                {locale === 'it'
                  ? 'Attiva gli slider liberi sui 6 assi per vedere come cambiano pensatori, spettri e poster in tempo reale.'
                  : 'Turn on live sliders across all 6 axes to watch thinkers, spectra, and posters react instantly.'}
              </p>
              <button
                type="button"
                className="oa-btn"
                style={{
                  background: simulating ? '#A7F3D0' : 'rgba(255,255,255,0.14)',
                  color: simulating ? '#15251E' : '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '13px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  justifyContent: 'center',
                }}
                onClick={() => {
                  handleToggleSimulate();
                  document.querySelector('#compass')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                {simulating
                  ? locale === 'it' ? 'Esci dalla simulazione' : 'Exit simulation'
                  : locale === 'it' ? 'Simula liberamente' : 'Simulate freely'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Quick-Jump Pills (hidden on desktop where sticky TOC is shown) */}
      <nav
        className="oa-quick-jump-mobile"
        aria-label={locale === 'it' ? 'Sezioni del risultato' : 'Result sections'}
        style={{ marginBottom: '1.25rem' }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            gap: '4px',
            padding: '5px',
            borderRadius: '16px',
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
          }}
        >
          {tocSections.map((sec) => {
            const active = activeSection === sec.href;
            return (
              <a
                key={sec.href}
                href={sec.href}
                onClick={() => setActiveSection(sec.href)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  borderRadius: '11px',
                  background: active ? '#1D4B3B' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--quiet)',
                  fontWeight: active ? 600 : 500,
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  transition: 'background-color 0.15s ease, color 0.15s ease',
                }}
              >
                {locale === 'it' ? sec.it : sec.en}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Main 2-column Results Body with Sticky Right TOC */}
      <div className="oa-results-layout">
        <div style={{ minWidth: 0 }}>

      {/* 1. Primary Export Hub: Shareable Posters right beneath the top export bar */}
      <section id="posters" style={{ marginBottom: '1.5rem', scrollMarginTop: '92px' }}>
        <ShareResultCard
          modeLabel={modeCfg.label}
          positions={positions}
          doubt={doubt}
          rankedAnchors={rankedAnchors}
          graftCount={recalibrationEvents.length}
          responses={responses}
          recalibrationEvents={recalibrationEvents}
          conflictOverrides={conflictOverrides}
          archiveResults={archiveResults}
          exportOptions={exportOptions}
          onToggleOption={toggleExportOption}
          onDownloadCarouselZip={() => void handleExportCarouselZip()}
          zipBusy={zipBusy}
          defaultFormat="compact"
        />
      </section>

      {/* Enrich posters with additional Archive & OpenValues tests */}
      <section
        className="oa-card"
        style={{
          marginBottom: '2.5rem',
          background: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '20px',
          padding: 'clamp(16px, 2.5vw, 22px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <div>
            <h3 className="oa-serif" style={{ margin: 0, fontSize: '20px', color: 'var(--ink-strong)' }}>
              {locale === 'it' ? 'Arricchisci i tuoi poster con altri test' : 'Add more tests to your exports'}
            </h3>
            <p className="oa-muted" style={{ margin: '2px 0 0', fontSize: '13.5px' }}>
              {locale === 'it'
                ? 'Ogni test completato viene salvato sul dispositivo e aggiunto automaticamente a poster, carosello ZIP e PDF.'
                : 'Every completed test stays saved locally and is automatically added to your posters, Carousel ZIP, and PDF.'}
            </p>
          </div>
          <Link href="/tests" className="oa-btn oa-btn-secondary" style={{ padding: '7px 14px', fontSize: '12.5px', background: 'var(--card-soft)' }}>
            {locale === 'it' ? 'Apri Archivio →' : 'Open Archive →'}
          </Link>
        </div>

        <div className="oa-grid-4" style={{ gap: '10px' }}>
          {RECOMMENDED_ARCHIVE_TESTS.map((rec) => {
            const done = archiveResults.find((a) => a.testId === rec.id);
            return (
              <Link
                key={rec.id}
                href={rec.href}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '13px 14px',
                  borderRadius: '14px',
                  background: done ? 'rgba(29, 75, 59, 0.08)' : '#F6F8F5',
                  border: done ? '1px solid rgba(29, 75, 59, 0.3)' : '1px solid rgba(23, 34, 29, 0.1)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <strong style={{ fontSize: '13.5px', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                      {locale === 'it' ? rec.title_it : rec.title_en}
                    </strong>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--quiet)', lineHeight: 1.4 }}>
                    {done
                      ? locale === 'it'
                        ? `Esito: ${done.topArchetype.title_it} (${Math.round(done.topArchetype.fitPct)}%)`
                        : `Result: ${done.topArchetype.title_en} (${Math.round(done.topArchetype.fitPct)}%)`
                      : locale === 'it'
                      ? rec.desc_it
                      : rec.desc_en}
                  </div>
                </div>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#1D4B3B' }}>
                  {done
                    ? locale === 'it' ? '✓ Incluso nei poster' : '✓ Included in exports'
                    : locale === 'it' ? 'Fai il test →' : 'Take test →'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2. Reasoning Tree & Revisions (top of analytical hierarchy) */}
      <section
        id="reasoning-tree"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '2.5rem',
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
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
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

        <div className="oa-grid-2" style={{ alignItems: 'stretch' }}>
          <SpiderTopology positions={positions} doubt={doubt} />

          <div
            className="oa-card"
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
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
                      background: 'var(--card-soft)',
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

      {/* 3. Core Quantitative Snapshot: Compass + 6 Axes */}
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
        <div className="oa-grid-2" style={{ alignItems: 'stretch' }}>
          <CompassProjection positions={positions} doubt={doubt} topAnchors={rankedAnchors} />
          <UncertaintyBoundary
            positions={positions}
            doubt={doubt}
            simulating={simulating}
            onToggleSimulate={handleToggleSimulate}
            onChangeAxis={handleChangeSimAxis}
            onResetSimulation={handleResetSimulation}
          />
        </div>
      </section>

      {/* 3b. What Sets You Apart & Political Spectra Rose */}
      <section
        id="distinction"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '2.5rem',
          scrollMarginTop: '92px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 32px)' }}>
          {locale === 'it' ? 'Cosa ti distingue e spettri politici' : 'What sets you apart & political spectra'}
        </h2>
        <DistinctionPanel
          positions={positions}
          doubt={doubt}
          recalibrationEvents={recalibrationEvents}
        />
        <SpectraRoseChart positions={positions} doubt={doubt} />
      </section>

      {/* 4. Full Dossier Panel */}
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

      {/* 4b. Further Reading */}
      <section
        id="readings"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '2.5rem',
          scrollMarginTop: '92px',
        }}
      >
        <ReadingListPanel rankedAnchors={rankedAnchors} limit={4} />
      </section>

      {/* 5. Tabbed Affinities & Comparisons */}
      <section
        id="affinities"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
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
        </div>

        {/* Sticky Right TOC (desktop >= 1060px) */}
        <aside className="oa-toc-sticky" aria-label={locale === 'it' ? 'Indice della pagina' : 'On this page'}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', paddingInline: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--quiet)', letterSpacing: '0.04em' }}>
              {locale === 'it' ? 'In questa pagina' : 'On this page'}
            </span>
            <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--brand)' }}>
              {activeTocIndex + 1}/{tocSections.length}
            </span>
          </div>
          <div style={{ height: '3px', borderRadius: '999px', background: 'rgba(125,139,130,0.2)', margin: '0 8px 10px', overflow: 'hidden' }}>
            <div style={{ width: `${tocProgressPct}%`, height: '100%', background: '#1D4B3B', transition: 'width 0.25s ease' }} />
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {tocSections.map((sec) => {
              const active = activeSection === sec.href;
              return (
                <a
                  key={sec.href}
                  href={sec.href}
                  onClick={() => setActiveSection(sec.href)}
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: active ? 700 : 500,
                    color: active ? 'var(--ink-strong)' : 'var(--quiet)',
                    padding: '7px 10px',
                    borderRadius: '10px',
                    background: active ? 'var(--brand-soft)' : 'transparent',
                    borderLeft: active ? '2.5px solid #1D4B3B' : '2.5px solid transparent',
                    transition: 'background-color 0.14s ease, color 0.14s ease',
                  }}
                >
                  {locale === 'it' ? sec.it : sec.en}
                </a>
              );
            })}
          </nav>
        </aside>
      </div>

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
