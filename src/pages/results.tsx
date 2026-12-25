import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowRight, FileDown, FolderArchive, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { SpectrumIcon } from '@/components/icons/SubAxisIcon';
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
  computePodiumResolution,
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
  const [activeSection, setActiveSection] = useState('#reasoning-tree');
  const [profileTab, setProfileTab] = useState<
    'emblems_values' | 'conflicts_policy' | 'government_cabinet' | 'thinkers_compare'
  >('emblems_values');
  const [podiumMode, setPodiumMode] = useState<'auto' | 'dual' | string>('auto');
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
    { href: '#reasoning-tree', en: 'Reasoning Tree', it: 'Albero & Revisioni' },
    { href: '#posters', en: 'Posters & Export', it: 'Poster & Export' },
    { href: '#compass', en: 'Compass & Axes', it: 'Bussola & Assi' },
    { href: '#distinction', en: 'Distinction & Spectra', it: 'Distinzione & Spettri' },
    { href: '#deep-profile', en: 'Deep Profile', it: 'Profilo Completo' },
    { href: '#more-tests', en: 'More Tests', it: 'Altri Test' },
  ];

  // Scrollspy for sticky horizontal subnav
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const ids = ['#reasoning-tree', '#posters', '#compass', '#distinction', '#deep-profile', '#more-tests'];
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
  const podium = computePodiumResolution(rankedAnchors);
  const effectiveRankedAnchors = (() => {
    if (podiumMode === 'auto' || podiumMode === 'dual') return rankedAnchors;
    const pickedIdx = rankedAnchors.findIndex((m) => m.anchor.anchor_id === podiumMode);
    if (pickedIdx <= 0) return rankedAnchors;
    const copy = [...rankedAnchors];
    const [picked] = copy.splice(pickedIdx, 1);
    return picked ? [picked, ...copy] : rankedAnchors;
  })();
  const headlineOverride =
    podiumMode === 'dual' && podium.dualLabel ? podium.dualLabel : undefined;
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);
  const modeCfg = MODE_CONFIGS[mode];
  const topAnchor = effectiveRankedAnchors[0];
  const topFamily = topAnchor
    ? SPECTRUM_FAMILIES.find((f) => f.id === classifyAnchorFamily(topAnchor.anchor)) ?? SPECTRUM_FAMILIES[2]!
    : SPECTRUM_FAMILIES[2]!;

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
      topAnchors: effectiveRankedAnchors.slice(0, 5).map((m) => ({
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
        rankedAnchors: effectiveRankedAnchors,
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
        rankedAnchors: effectiveRankedAnchors,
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
      rankedAnchors: effectiveRankedAnchors,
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
    <Shell wide flushBottom>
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

      {/* Streamlined Dark Pine Hero Card */}
      <div
        className="oa-card"
        data-tone="dark"
        style={{
          marginBottom: '0.85rem',
          padding: 'clamp(18px, 3vw, 28px)',
          background: '#15251E',
          color: '#FFFFFF',
          border: '1px solid rgba(167, 243, 208, 0.14)',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {isDemo && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              paddingBottom: '12px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              fontSize: '0.82rem',
              color: '#C7D3CA',
            }}
          >
            <span>
              <strong style={{ color: '#FFFFFF' }}>{locale === 'it' ? 'Anteprima di esempio:' : 'Sample preview:'}</strong>{' '}
              {locale === 'it'
                ? 'profilo dimostrativo per esplorare la pagina prima di fare il test.'
                : 'sample profile so you can explore the results page before taking the test.'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {!queryDemo && storeResponses.length > 0 && (
                <button
                  type="button"
                  className="oa-btn"
                  style={{ padding: '4px 12px', fontSize: '12px', background: 'rgba(255,255,255,0.12)', color: '#FFFFFF' }}
                  onClick={() => setManualDemo(false)}
                >
                  {locale === 'it' ? 'Torna al mio risultato' : 'Back to my result'}
                </button>
              )}
              <Link
                href="/evaluate"
                className="oa-btn"
                style={{ padding: '4px 13px', fontSize: '12px', background: '#A7F3D0', color: '#15251E', fontWeight: 700 }}
              >
                {locale === 'it' ? 'Fai il tuo test →' : 'Take your own test →'}
              </Link>
            </div>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: nextExtendMode
              ? 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))'
              : 'minmax(0, 1fr)',
            gap: '18px 28px',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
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
                <SpectrumIcon id={topFamily.id} size={13} color="#FFFFFF" />
                {locale === 'it' ? topFamily.title_it : topFamily.title_en}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#B0BCB3' }}>
                {modeCfg.label} · {responses.length} {t.nodes} · {t.coherence} {coherence.toFixed(0)}% · {t.grafts}: {recalibrationEvents.length}
              </span>
            </div>

            <h1
              className="oa-serif"
              style={{ margin: '0 0 10px', fontSize: 'clamp(30px, 4vw, 44px)', lineHeight: 1.05, color: '#FFFFFF' }}
            >
              {headlineOverride ?? (topAnchor ? topAnchor.anchor.label : `${t.titleStart}${t.titleEm}.`)}
            </h1>

            {topAnchor && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <img
                  src={`${basePath}/portraits/${topAnchor.anchor.anchor_id}.jpg`}
                  alt={topAnchor.anchor.thinker_name}
                  width={44}
                  height={44}
                  style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
                />
                <div style={{ fontSize: '0.9rem', lineHeight: 1.3 }}>
                  <div style={{ fontWeight: 700, color: '#F4F7F5' }}>
                    {topAnchor.anchor.thinker_name}{' '}
                    <span style={{ color: '#A7F3D0' }}>({topThinkerPct}%)</span>
                  </div>
                  <div style={{ color: '#B0BCB3', fontSize: '0.8rem' }}>{topAnchor.anchor.school_of_thought}</div>
                </div>
              </div>
            )}

            {/* Export action row */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="oa-btn"
                style={{
                  background: '#FFFFFF',
                  color: '#15251E',
                  padding: '8px 15px',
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
                  padding: '8px 14px',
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
                  background: 'rgba(255,255,255,0.08)',
                  color: '#E8ECE6',
                  border: '1px solid rgba(255,255,255,0.16)',
                  padding: '8px 13px',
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
                  background: 'rgba(255,255,255,0.08)',
                  color: '#E8ECE6',
                  border: '1px solid rgba(255,255,255,0.16)',
                  padding: '8px 13px',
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
                  padding: '8px 13px',
                  fontSize: '12.5px',
                }}
                onClick={() => resetSession()}
              >
                {t.newEval}
              </Link>
            </div>

            {podium.isCloseCall && (
              <div
                style={{
                  marginTop: '16px',
                  padding: '12px 14px',
                  borderRadius: '14px',
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(167, 243, 208, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '9px',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#A7F3D0' }}>
                    {locale === 'it'
                      ? 'Podio ravvicinato — scegli la corrente più vicina a te o combinale'
                      : 'Close podium match — choose your closest tradition or show both'}
                  </span>
                  <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#B0BCB3' }}>
                    {locale === 'it' ? `Δ ${podium.gapPct.toFixed(1)}% tra #1 e #2` : `Δ ${podium.gapPct.toFixed(1)}% between #1 & #2`}
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                  {podium.contenders.map((c) => {
                    const active =
                      podiumMode === c.match.anchor.anchor_id ||
                      (podiumMode === 'auto' && c.rank === 1);
                    const prevTag =
                      c.prevalence === 'mainstream'
                        ? locale === 'it' ? 'Diffusa' : 'Mainstream'
                        : c.prevalence === 'established'
                        ? locale === 'it' ? 'Classica' : 'Established'
                        : locale === 'it' ? 'Di nicchia' : 'Niche';
                    return (
                      <button
                        key={c.match.anchor.anchor_id}
                        type="button"
                        onClick={() => setPodiumMode(c.rank === 1 ? 'auto' : c.match.anchor.anchor_id)}
                        aria-pressed={active}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          padding: '6px 11px',
                          borderRadius: '10px',
                          fontSize: '0.78rem',
                          fontWeight: active ? 700 : 500,
                          border: active ? '1px solid #A7F3D0' : '1px solid rgba(255,255,255,0.16)',
                          background: active ? 'rgba(167, 243, 208, 0.16)' : 'rgba(255,255,255,0.04)',
                          color: active ? '#FFFFFF' : '#D5DFD8',
                          cursor: 'pointer',
                        }}
                      >
                        <span className="oa-mono" style={{ opacity: 0.72 }}>#{c.rank}</span>
                        <span>{c.match.anchor.label}</span>
                        <span className="oa-mono" style={{ color: '#A7F3D0', fontWeight: 700 }}>
                          {Math.round(c.match.confidenceScore)}%
                        </span>
                        <span
                          style={{
                            fontSize: '0.66rem',
                            padding: '1px 6px',
                            borderRadius: '999px',
                            background: 'rgba(255,255,255,0.1)',
                            color: '#C7D3CA',
                          }}
                        >
                          {prevTag} · ~{c.likelihoodPct}% prob.
                        </span>
                      </button>
                    );
                  })}
                  {podium.dualLabel && (
                    <button
                      type="button"
                      onClick={() => setPodiumMode(podiumMode === 'dual' ? 'auto' : 'dual')}
                      aria-pressed={podiumMode === 'dual'}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 11px',
                        borderRadius: '10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        border: podiumMode === 'dual' ? '1px solid #FFFFFF' : '1px solid rgba(167, 243, 208, 0.3)',
                        background: podiumMode === 'dual' ? '#FFFFFF' : 'transparent',
                        color: podiumMode === 'dual' ? '#15251E' : '#A7F3D0',
                        cursor: 'pointer',
                      }}
                    >
                      {locale === 'it' ? 'Mostra entrambe (#1 × #2)' : 'Show both (#1 × #2)'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {nextExtendMode && (
            <div
              style={{
                padding: '15px 16px',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(167, 243, 208, 0.2)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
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
            </div>
          )}
        </div>
      </div>

      {/* Full-Width Sticky Horizontal Sub-Navigation Bar */}
      <nav
        className="oa-results-subnav"
        aria-label={locale === 'it' ? 'Sezioni del risultato' : 'Result sections'}
      >
        <div className="oa-subnav-strip">
          {tocSections.map((sec) => {
            const active = activeSection === sec.href;
            return (
              <a
                key={sec.href}
                href={sec.href}
                data-active={active}
                onClick={() => setActiveSection(sec.href)}
                className="oa-subnav-link"
              >
                {locale === 'it' ? sec.it : sec.en}
              </a>
            );
          })}
        </div>
      </nav>

      {/* 1. Reasoning Tree & Revisions (Full 1240px width, zero double-box matryoshka) */}
      <section
        id="reasoning-tree"
        style={{
          paddingTop: '28px',
          marginBottom: '3rem',
          scrollMarginTop: '132px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h2 className="oa-serif" style={{ margin: '0 0 4px', fontSize: 'clamp(26px, 3vw, 34px)' }}>
              {t.treeTitleStart}
              <em>{t.treeTitleEm}</em>
            </h2>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              {locale === 'it'
                ? 'Usa lo zoom o apri a schermo intero per esplorare ogni ramo e innesto di revisione.'
                : 'Use zoom or open fullscreen to inspect every branch and revision graft.'}
            </p>
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '14px',
              fontSize: '0.8rem',
              color: 'var(--quiet)',
            }}
          >
            <span><span style={{ color: '#26694E' }}>●</span> {t.confirmed}</span>
            <span><span style={{ color: '#D97757' }}>●</span> {t.revisedGraft}</span>
            <span><span style={{ color: '#D69E36' }}>●</span> {t.openTension}</span>
          </div>
        </div>

        <TreeTopology
          responses={responses}
          recalibrationEvents={recalibrationEvents}
          positions={positions}
          doubt={doubt}
        />

        <div className="oa-grid-2" style={{ alignItems: 'stretch', marginTop: '1.5rem' }}>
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

      {/* 2. Shareable Posters & Export Customizer */}
      <section
        id="posters"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '3rem',
          scrollMarginTop: '132px',
        }}
      >
        <ShareResultCard
          modeLabel={modeCfg.label}
          positions={positions}
          doubt={doubt}
          rankedAnchors={effectiveRankedAnchors}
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
          headlineOverride={headlineOverride}
        />
      </section>

      {/* 3. Core Quantitative Snapshot: Compass + 6 Axes (with Simulate Freely) */}
      <section
        id="compass"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '3rem',
          scrollMarginTop: '132px',
        }}
      >
        <h2 className="oa-serif" style={{ margin: '0 0 18px', fontSize: 'clamp(24px, 3vw, 32px)' }}>
          {locale === 'it' ? 'Bussola e assi principali' : 'Compass and core axes'}
        </h2>
        <div className="oa-grid-2" style={{ alignItems: 'stretch' }}>
          <CompassProjection positions={positions} doubt={doubt} topAnchors={effectiveRankedAnchors} />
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

      {/* 4. What Sets You Apart & Political Spectra Rose */}
      <section
        id="distinction"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '3rem',
          scrollMarginTop: '132px',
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

      {/* 5. Unified Tabbed Deep Profile (zero duplicate thinkers/states/movements!) */}
      <section
        id="deep-profile"
        style={{
          paddingTop: '36px',
          borderTop: '1px solid var(--hair)',
          marginBottom: '3rem',
          scrollMarginTop: '132px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '14px',
            marginBottom: '20px',
          }}
        >
          <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 32px)' }}>
            {locale === 'it' ? 'Profilo approfondito' : 'Deep profile'}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {(
              [
                ['emblems_values', locale === 'it' ? 'Emblemi e Valori' : 'Emblems & Values'],
                ['conflicts_policy', locale === 'it' ? 'Conflitti e Policy' : 'Conflicts & Policy'],
                ['government_cabinet', locale === 'it' ? 'Governo e Gabinetto' : 'Government & Cabinet'],
                ['thinkers_compare', locale === 'it' ? 'Pensatori, Sistemi e Confronto' : 'Thinkers, Systems & Compare'],
              ] as const
            ).map(([tabKey, tabLabel]) => {
              const active = profileTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setProfileTab(tabKey)}
                  className="oa-subnav-link"
                  data-active={active}
                  style={{
                    cursor: 'pointer',
                    background: active ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                    borderColor: active ? 'var(--btn-primary-bg)' : 'var(--card-border)',
                    color: active ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                  }}
                >
                  {tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {profileTab !== 'thinkers_compare' ? (
          <FullDossierPanel
            section={profileTab}
            positions={positions}
            doubt={doubt}
            responses={responses}
            rankedAnchors={effectiveRankedAnchors}
            conflictOverrides={conflictOverrides}
            onSetConflictOverride={setConflictOverride}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <ReadingListPanel rankedAnchors={effectiveRankedAnchors} limit={4} />
            <ExploreAffinities
              mode={modeCfg.label}
              positions={positions}
              doubt={doubt}
              rankedAnchors={effectiveRankedAnchors}
            />
          </div>
        )}
      </section>

      {/* 6. Enrich posters with additional Archive & OpenValues tests */}
      <section
        id="more-tests"
        className="oa-card"
        style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '20px',
          padding: 'clamp(18px, 2.5vw, 24px)',
          scrollMarginTop: '132px',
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
            <h3 className="oa-serif" style={{ margin: 0, fontSize: '22px', color: 'var(--ink-strong)' }}>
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
                  padding: '14px',
                  borderRadius: '14px',
                  background: done ? 'var(--brand-soft)' : 'var(--card-soft)',
                  border: done ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                }}
              >
                <div>
                  <strong style={{ display: 'block', fontSize: '13.5px', color: 'var(--ink-strong)', lineHeight: 1.25, marginBottom: '4px' }}>
                    {locale === 'it' ? rec.title_it : rec.title_en}
                  </strong>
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
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--accent-em)' }}>
                  {done
                    ? locale === 'it' ? '✓ Incluso nei poster' : '✓ Included in exports'
                    : locale === 'it' ? 'Fai il test →' : 'Take test →'}
                </span>
              </Link>
            );
          })}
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
