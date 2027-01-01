import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Download,
  FileDown,
  FolderArchive,
  GitBranch,
  Image as ImageIcon,
  LayoutGrid,
  Landmark,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import {
  GOV_CATEGORY_MAP,
  GovernmentCategoryBadge,
  SpectrumIcon,
  classifyGovernmentCategory,
} from '@/components/icons/SubAxisIcon';
import { CompassProjection } from '@/components/canvas/CompassProjection';
import { DistinctionPanel } from '@/components/canvas/DistinctionPanel';
import { ExploreAffinities } from '@/components/canvas/ExploreAffinities';
import { FullDossierPanel } from '@/components/canvas/FullDossierPanel';
import { IdentityEmblemBadge, MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import { ReadingListPanel } from '@/components/canvas/ReadingListPanel';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { SpectraRoseChart } from '@/components/canvas/SpectraRoseChart';
import { SpiderTopology } from '@/components/canvas/SpiderTopology';
import { TreeTopology } from '@/components/canvas/TreeTopology';
import { UncertaintyBoundary } from '@/components/canvas/UncertaintyBoundary';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import decisionTreeData from '@/data/values/decision_tree.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import { CORE_AXES_ORDER, type RecalibrationEvent, type ResponseRecord, type TensionType, type TestMode, type TheoreticalAnchor } from '@/engine/dag/types';
import { computeAggregateMeanDoubt, computeSubjectiveCertainty } from '@/engine/math/doubt';
import {
  computePodiumResolution,
  computeVectorMatchPct,
  projectToCompass,
  rankTheoreticalAnchors,
} from '@/engine/math/projection';
import {
  FormOfGovernment,
  SPECTRUM_FAMILIES,
  SystemVectorRef,
  classifyAnchorFamily,
  computeIdentityEmblems,
  matchOpenValuesLeaf,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { vectorToRecord } from '@/engine/math/vector';
import {
  ArchivedTestResult,
  loadArchiveTestResults,
} from '@/engine/catalog/history';
import { exportBinaryPdf, exportCarouselZip } from '@/engine/export/carouselRenderer';
import { DEFAULT_EXPORT_OPTIONS, ExportOptions } from '@/engine/export/types';
import { buildFullMarkdownReport } from '@/engine/exportReport';
import { clearAllSiteData } from '@/engine/state/clearSiteData';
import { useOpenAxesStore } from '@/engine/state/store';
import { SPECTRUM_PL, pickText } from '@/i18n/pl_labels';
import { AXIS_IT, AXIS_PL, L, RECAL_IT, RECAL_PL, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];

/** Non-destructive sample profile used when visiting /results?demo=1 */
const DEMO_POSITIONS = new Float64Array([74, -68, 70, 18, 86, 72]);
const DEMO_DOUBT = new Float64Array([16, 18, 18, 24, 14, 16]);
const DEMO_RESPONSES: ResponseRecord[] = [
  { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 1 },
  { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker & community cooperatives', timestamp: 2 },
  { node_id: 'CUL_ROOT_003', tier: 1, category: 'Culture', choice_id: 'C', choice_label: 'Active structural pluralism', timestamp: 3 },
  { node_id: 'PRG_ROOT_004', tier: 1, category: 'Progress', choice_id: 'B', choice_label: 'Open public-interest oversight', timestamp: 4 },
  { node_id: 'ECL_ROOT_005', tier: 1, category: 'Ecology', choice_id: 'D', choice_label: 'Bioregional commons', timestamp: 5 },
  { node_id: 'JUS_ROOT_006', tier: 1, category: 'Justice', choice_id: 'D', choice_label: 'Community repair', timestamp: 6 },
  { node_id: 'SOV_SORT_025', tier: 2, category: 'Sovereignty', choice_id: 'A', choice_label: 'Yes, replace upper chambers with sortition', timestamp: 7 },
  { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Enforce binding state quotas', timestamp: 8 },
  { node_id: 'ECL_WORK_030', tier: 2, category: 'Ecology', choice_id: 'B', choice_label: 'Choose shorter hours & sufficiency', timestamp: 9 },
  { node_id: 'SOV_CONF_032', tier: 3, category: 'Sovereignty', choice_id: 'B', choice_label: 'Yes, via federated mutual-aid compacts', timestamp: 10 },
];
const DEMO_GRAFTS: RecalibrationEvent[] = [
  {
    rule_id: 'GRAFT_PLAN_SOV_02',
    tension_type: 'institutional_tradeoff',
    description: 'Adjusts Sovereignty toward Centralized Authority when egalitarian distribution relies on binding national quotas.',
    triggered_by_node: 'ECO_PLAN_015',
    triggered_by_choice: 'Enforce binding state quotas',
    applied_updates: [
      { axis: 'Sovereignty', recalibration_factor: -0.25, uncertainty_penalty: 12 },
    ],
  },
];

const TENSION_TYPE_LABELS: Record<TensionType, { en: string; it: string; pl: string }> = {
  institutional_tradeoff: { en: 'Institutional trade-off', it: 'Compromesso istituzionale', pl: 'Kompromis instytucjonalny' },
  normative_tension: { en: 'Normative tension', it: 'Tensione normativa', pl: 'Napięcie normatywne' },
  potential_inconsistency: { en: 'Potential inconsistency', it: 'Possibile incoerenza', pl: 'Potencjalna niespójność' },
  logical_contradiction: { en: 'Logical contradiction', it: 'Contraddizione logica', pl: 'Sprzeczność logiczna' },
};

export default function ResultsPage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;
  const [manualDemo, setManualDemo] = useState(false);
  const [archiveResults, setArchiveResults] = useState<ArchivedTestResult[]>([]);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'tree' | 'profile' | 'posters'>('overview');
  const [profileTab, setProfileTab] = useState<
    'emblems_values' | 'government_cabinet' | 'distinction'
  >('emblems_values');
  const [podiumMode, setPodiumMode] = useState<'auto' | 'dual' | string>('auto');
  const [exportOptions, setExportOptions] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [simPositions, setSimPositions] = useState<Float64Array | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [navStuck, setNavStuck] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const heroView = useInView<HTMLDivElement>();

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  const handleResetAll = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearAllSiteData();
    setArchiveResults([]);
    setSimPositions(null);
    setManualDemo(false);
    setConfirmReset(false);
    void router.push('/evaluate');
  };

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setNavStuck(!entry.isIntersecting);
      },
      { rootMargin: '-68px 0px 0px 0px', threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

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

  const mainTabs = [
    { key: 'overview' as const, en: 'Overview', it: 'Panoramica', pl: 'Przegląd', Icon: Compass },
    { key: 'tree' as const, en: 'Reasoning Tree', it: 'Albero', pl: 'Drzewo', Icon: GitBranch },
    { key: 'profile' as const, en: 'Deep Profile', it: 'Profilo', pl: 'Profil', Icon: Shield },
    { key: 'posters' as const, en: 'Posters & Compare', it: 'Poster e Confronto', pl: 'Plakaty i porównanie', Icon: ImageIcon },
  ];

  // Hash-aware initial jump + live scroll-spy across all 4 zones
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const zones: Array<{ id: string; key: 'overview' | 'tree' | 'profile' | 'posters' }> = [
      { id: 'compass', key: 'overview' },
      { id: 'reasoning-tree', key: 'tree' },
      { id: 'deep-profile', key: 'profile' },
      { id: 'posters', key: 'posters' },
    ];

    const applyHash = () => {
      const h = window.location.hash;
      if (h === '#reasoning-tree') setActiveTab('tree');
      else if (h === '#posters') setActiveTab('posters');
      else if (h === '#deep-profile') setActiveTab('profile');
      else if (h === '#distinction') {
        setActiveTab('profile');
        setProfileTab('distinction');
        const target = document.getElementById('deep-profile');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      } else if (h === '#compass') {
        setActiveTab('overview');
      }
      if (h) {
        const el = document.getElementById(h.slice(1));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    let raf = 0;
    const updateActiveZone = () => {
      raf = 0;
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActiveTab('posters');
        return;
      }
      let current: 'overview' | 'tree' | 'profile' | 'posters' = 'overview';
      for (const z of zones) {
        const el = document.getElementById(z.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 185) {
          current = z.key;
        }
      }
      setActiveTab(current);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActiveZone);
    };

    applyHash();
    updateActiveZone();
    window.addEventListener('hashchange', applyHash);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('hashchange', applyHash);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const selectMainTab = (next: 'overview' | 'tree' | 'profile' | 'posters') => {
    setActiveTab(next);
    if (typeof window !== 'undefined') {
      const hashMap = {
        overview: 'compass',
        tree: 'reasoning-tree',
        profile: 'deep-profile',
        posters: 'posters',
      } as const;
      const targetId = hashMap[next];
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${targetId}`);
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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
  const subjectiveCertainty = computeSubjectiveCertainty(responses);
  const compass = projectToCompass(positions);
  const modeCfg = MODE_CONFIGS[mode];
  const topAnchor = effectiveRankedAnchors[0];
  const topFamily = topAnchor
    ? SPECTRUM_FAMILIES.find((f) => f.id === classifyAnchorFamily(topAnchor.anchor)) ?? SPECTRUM_FAMILIES[2]!
    : SPECTRUM_FAMILIES[2]!;
  const topGov = rankFormsOfGovernment(positions, doubt, GOVERNMENTS)[0];
  const topGovCat = topGov ? classifyGovernmentCategory(topGov.government) : null;
  const topGovMeta = topGovCat ? GOV_CATEGORY_MAP[topGovCat] : null;
  const topCountry = SYSTEMS.filter((s) => (s.era ?? 'modern') !== 'historical')
    .map((s) => ({ system: s, fitPct: computeVectorMatchPct(positions, doubt, s.vector).fitPct }))
    .sort((a, b) => b.fitPct - a.fitPct)[0];
  const emblems = computeIdentityEmblems(positions);
  const openValuesMatch = matchOpenValuesLeaf(
    positions,
    doubt,
    decisionTreeData.nodes as unknown as Record<string, { type: string; [k: string]: unknown }>
  );
  const conflictAnswerCount = Object.keys(conflictOverrides).length;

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
      <Head>
        <title key="title">
          {L(locale, 'Results — OpenAxes', 'Risultati — OpenAxes', 'Wyniki — OpenAxes')}
        </title>
        <meta
          key="description"
          name="description"
          content={L(
            locale,
            'Explore your six-axis political profile, reasoning tree, compass, closest thinkers, and exportable posters.',
            'Esplora il tuo profilo politico su sei assi, albero delle risposte, bussola, pensatori e poster esportabili.',
            'Odkryj swój sześciowymiarowy profil polityczny, drzewo rozumowania, kompas, najbliższych myślicieli i plakaty.'
          )}
        />
        <meta
          key="og:title"
          property="og:title"
          content={L(locale, 'Results — OpenAxes', 'Risultati — OpenAxes', 'Wyniki — OpenAxes')}
        />
      </Head>
      {simulating && (
        <div
          className="oa-card"
          data-tone="dark"
          style={{
            marginBottom: '1rem',
            padding: '11px 16px',
            background: 'var(--dark-band)',
            color: '#FFFFFF',
            border: '1px solid rgba(255,255,255,0.12)',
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
            <strong>{L(locale, 'Live simulation active.', 'Modalità simulazione attiva.', 'Symulacja aktywna.')}</strong>{' '}
            {L(locale, 'Changes do not overwrite your saved test.', 'Le modifiche non sovrascrivono il test salvato.', 'Zmiany nie nadpisują zapisanego testu.')}
          </span>
          <button
            type="button"
            className="oa-btn"
            style={{ padding: '5px 12px', fontSize: '12px', background: '#FFFFFF', color: '#182620', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            onClick={() => setSimPositions(null)}
          >
            <RotateCcw size={12} aria-hidden="true" />
            {L(locale, 'Restore my result', 'Ripristina il mio risultato', 'Przywróć mój wynik')}
          </button>
        </div>
      )}

      {/* Open, Breathable Editorial Results Masthead */}
      <header
        ref={heroView.ref}
        data-reveal-group={heroView.state}
        className="oa-results-hero"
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
              borderBottom: '1px solid var(--hair)',
              fontSize: '0.84rem',
              color: 'var(--quiet)',
            }}
          >
            <span>
              <strong style={{ color: 'var(--ink-strong)' }}>{L(locale, 'Sample preview:', 'Anteprima di esempio:', 'Podgląd przykładowy:')}</strong>{' '}
              {L(
                locale,
                'sample profile so you can explore the results page before taking the test.',
                'profilo dimostrativo per esplorare la pagina prima di fare il test.',
                'przykładowy profil pozwalający obejrzeć wyniki przed rozpoczęciem testu.'
              )}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {!queryDemo && storeResponses.length > 0 && (
                <button
                  type="button"
                  className="oa-btn oa-btn-secondary"
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setManualDemo(false)}
                >
                  {L(locale, 'Back to my result', 'Torna al mio risultato', 'Wróć do mojego wyniku')}
                </button>
              )}
              <Link
                href="/evaluate"
                className="oa-btn oa-btn-primary"
                style={{ padding: '5px 14px', fontSize: '12px' }}
              >
                {L(locale, 'Take your own test →', 'Fai il tuo test →', 'Zrób swój test →')}
              </Link>
            </div>
          </div>
        )}

        <div className="oa-verdict-stage">
          {/* Left Column: Iconic Editorial Verdict */}
          <div style={{ minWidth: 0 }}>
            <div className="oa-kicker" style={{ marginBottom: '12px', flexWrap: 'wrap', fontSize: '0.78rem' }}>
              <SpectrumIcon id={topFamily.id} size={14} color={topFamily.color} />
              <span>{pickText(locale, topFamily.title_en, topFamily.title_it, SPECTRUM_PL[topFamily.id]?.title)}</span>
            </div>

            <h1
              className="oa-serif"
              style={{
                margin: '0 0 10px',
                fontSize: 'clamp(32px, 4.4vw, 50px)',
                lineHeight: 1.04,
                color: 'var(--ink-strong)',
              }}
            >
              {headlineOverride ?? (topAnchor ? topAnchor.anchor.label : `${t.titleStart}${t.titleEm}.`)}
            </h1>

            {topAnchor && (
              <p className="oa-muted" style={{ margin: '0 0 22px', fontSize: '0.98rem', lineHeight: 1.48, maxWidth: '580px' }}>
                {topAnchor.anchor.school_of_thought} · {topAnchor.anchor.thinker_role}
              </p>
            )}

            {/* 2 Crisp Side-by-Side Match Cards */}
            <div className="oa-grid-2" style={{ gap: '12px', marginBottom: '22px' }}>
              {topAnchor && (
                <div
                  className="oa-card"
                  style={{
                    padding: '15px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '13px',
                  }}
                >
                  <img
                    src={`${basePath}/portraits/${topAnchor.anchor.anchor_id}.jpg`}
                    alt={topAnchor.anchor.thinker_name}
                    width={52}
                    height={52}
                    style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '10px',
                      objectFit: 'cover',
                      objectPosition: 'top center',
                      border: '1px solid var(--card-border)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span className="oa-kicker" style={{ fontSize: '0.76rem', marginBottom: '2px' }}>
                      {L(locale, 'Closest Thinker', 'Pensatore più affine', 'Najbliższy myśliciel')}
                    </span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                      <strong style={{ fontSize: '0.96rem', color: 'var(--ink-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {topAnchor.anchor.thinker_name}
                      </strong>
                      <span className="oa-mono" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--accent-em)', flexShrink: 0 }}>
                        {topThinkerPct}%
                      </span>
                    </div>
                    {topAnchor.anchor.primary_texts[0] && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--quiet)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {topAnchor.anchor.primary_texts[0]}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(topCountry || topGov) && (
                <div
                  className="oa-card"
                  style={{
                    padding: '15px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: '10px',
                  }}
                >
                  {topCountry && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <MiniFlag id={topCountry.system.id} colors={topCountry.system.flag_colors} width={28} height={19} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span className="oa-kicker" style={{ fontSize: '0.76rem', display: 'block', lineHeight: 1.15 }}>
                          {L(locale, 'Closest State', 'Stato più affine', 'Najbliższe państwo')}
                        </span>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
                          <strong style={{ fontSize: '0.92rem', color: 'var(--ink-strong)', lineHeight: 1.25, overflowWrap: 'break-word' }}>
                            {pickText(locale, topCountry.system.name_en, topCountry.system.name_it)}
                          </strong>
                          <span className="oa-mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-strong)', flexShrink: 0 }}>
                            {Math.round(topCountry.fitPct)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {topGov && topGovCat && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        paddingTop: topCountry ? '10px' : 0,
                        borderTop: topCountry ? '1px solid var(--hair)' : 'none',
                      }}
                    >
                      <GovernmentCategoryBadge category={topGovCat} size={26} iconSize={13} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span className="oa-kicker" style={{ fontSize: '0.76rem', display: 'block', lineHeight: 1.15 }}>
                          {L(locale, 'Ideal Government', 'Governo ideale', 'Idealny rząd')}
                        </span>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
                          <strong style={{ fontSize: '0.9rem', color: 'var(--ink-strong)', lineHeight: 1.25, overflowWrap: 'break-word' }}>
                            {pickText(locale, topGov.government.name_en, topGov.government.name_it)}
                          </strong>
                          <span className="oa-mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-strong)', flexShrink: 0 }}>
                            {Math.round(topGov.fitPct)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Clean Action Row */}
            <div className="oa-results-actions">
              <button
                type="button"
                className="oa-btn oa-btn-primary"
                style={{ padding: '9px 18px', fontSize: '13.5px' }}
                onClick={() => selectMainTab('posters')}
              >
                {L(locale, 'Customize Poster →', 'Personalizza Poster →', 'Dostosuj plakat →')}
              </button>

              <div className="oa-dropdown-wrap">
                <button
                  type="button"
                  className="oa-btn oa-btn-secondary"
                  aria-expanded={exportMenuOpen}
                  aria-haspopup="menu"
                  style={{ padding: '9px 15px', fontSize: '13px' }}
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{L(locale, 'Export', 'Esporta', 'Eksportuj')}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </button>

                {exportMenuOpen && (
                  <div className="oa-dropdown-menu" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      className="oa-dropdown-item"
                      disabled={pdfBusy}
                      onClick={() => {
                        setExportMenuOpen(false);
                        void handleExportPdf();
                      }}
                    >
                      <FileDown size={15} aria-hidden="true" />
                      <span>{pdfBusy ? 'PDF…' : L(locale, 'PDF Report', 'Report PDF', 'Raport PDF')}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="oa-dropdown-item"
                      disabled={zipBusy}
                      onClick={() => {
                        setExportMenuOpen(false);
                        void handleExportCarouselZip();
                      }}
                    >
                      <FolderArchive size={15} aria-hidden="true" />
                      <span>{zipBusy ? 'ZIP…' : L(locale, 'Carousel ZIP', 'Carosello ZIP', 'Karuzela ZIP')}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="oa-dropdown-item"
                      onClick={() => {
                        setExportMenuOpen(false);
                        handleExportReport();
                      }}
                    >
                      <FileDown size={15} aria-hidden="true" />
                      <span>Markdown (.md)</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="oa-dropdown-item"
                      onClick={() => {
                        setExportMenuOpen(false);
                        handleExportJson();
                      }}
                    >
                      <LayoutGrid size={15} aria-hidden="true" />
                      <span>JSON</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="oa-ghost-btn"
                style={{
                  padding: '9px 12px',
                  fontSize: '13px',
                  color: confirmReset ? 'var(--accent-crimson)' : undefined,
                  fontWeight: confirmReset ? 600 : undefined,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                onClick={handleResetAll}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>
                  {confirmReset
                    ? L(locale, 'Confirm reset', 'Conferma azzeramento', 'Potwierdź reset')
                    : L(locale, 'Reset all data', 'Azzera test e dati', 'Wyczyść wszystkie dane')}
                </span>
              </button>
            </div>

            {nextExtendMode && (
              <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--hair)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                  {L(
                    locale,
                    `Next depth: ${MODE_CONFIGS[nextExtendMode].label} (${responses.length}/${MODE_CONFIGS[nextExtendMode].targetNodes})`,
                    `Prossimo livello: ${MODE_CONFIGS[nextExtendMode].label} (${responses.length}/${MODE_CONFIGS[nextExtendMode].targetNodes})`,
                    `Kolejna głębokość: ${MODE_CONFIGS[nextExtendMode].label} (${responses.length}/${MODE_CONFIGS[nextExtendMode].targetNodes})`
                  )}
                </span>
                <button
                  type="button"
                  className="oa-ghost-btn"
                  style={{ color: 'var(--accent-em)', fontWeight: 600, padding: '4px 8px' }}
                  onClick={() => handleExtend(nextExtendMode)}
                >
                  <span>{L(locale, 'Extend evaluation', 'Continua il test', 'Rozszerz test')}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Real Live Full Poster Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', width: '100%', maxWidth: '500px', margin: '0 auto' }}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => selectMainTab('posters')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectMainTab('posters');
                }
              }}
              aria-label={L(locale, 'Open poster studio', 'Apri studio poster', 'Otwórz studio plakatów')}
              style={{ width: '100%', cursor: 'pointer' }}
            >
              <ShareResultCard
                previewOnly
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
                defaultFormat="horizontal"
                headlineOverride={headlineOverride}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.8rem', color: 'var(--quiet)' }}>
              <button
                type="button"
                className="oa-ghost-btn"
                style={{ fontSize: '0.8rem', color: 'var(--accent-em)', fontWeight: 600, padding: '3px 6px' }}
                onClick={() => selectMainTab('posters')}
              >
                {L(locale, 'Open full studio →', 'Apri studio poster →', 'Otwórz studio plakatów →')}
              </button>
              <span aria-hidden="true" style={{ opacity: 0.4 }}>·</span>
              <button
                type="button"
                className="oa-ghost-btn"
                style={{ fontSize: '0.8rem', padding: '3px 6px' }}
                disabled={zipBusy}
                onClick={() => void handleExportCarouselZip()}
              >
                {zipBusy ? 'ZIP…' : L(locale, 'Carousel ZIP', 'Carosello ZIP', 'Karuzela ZIP')}
              </button>
            </div>
          </div>
        </div>

        {/* Close-call podium selector */}
        {podium.isCloseCall && (
          <div
            style={{
              padding: '13px 15px',
              borderRadius: '10px',
              background: 'var(--card-soft)',
              border: '1px solid var(--card-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '9px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
                {L(
                  locale,
                  'Close podium match — choose your closest tradition or show both',
                  'Podio ravvicinato — scegli la corrente più vicina a te o combinale',
                  'Bliskie podium — wybierz najbliższy nurt lub pokaż oba'
                )}
              </span>
              <span className="oa-mono" style={{ fontSize: '0.78rem', color: 'var(--quiet)' }}>
                {L(
                  locale,
                  `Margin Δ ${podium.classificationMargin.toFixed(1)} pt between #1 & #2`,
                  `Margine Δ ${podium.classificationMargin.toFixed(1)} pt tra #1 e #2`,
                  `Różnica Δ ${podium.classificationMargin.toFixed(1)} pkt między #1 a #2`
                )}
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
              {podium.contenders.map((c) => {
                const active =
                  podiumMode === c.match.anchor.anchor_id ||
                  (podiumMode === 'auto' && c.rank === 1);
                const prevTag =
                  c.prevalence === 'mainstream'
                    ? L(locale, 'Mainstream', 'Diffusa', 'Główny nurt')
                    : c.prevalence === 'established'
                    ? L(locale, 'Established', 'Classica', 'Ugruntowana')
                    : L(locale, 'Niche', 'Di nicchia', 'Niszowa');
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
                      fontWeight: active ? 600 : 500,
                      border: active ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                      background: active ? 'var(--brand-soft)' : 'var(--card-bg)',
                      color: active ? 'var(--ink-strong)' : 'var(--quiet)',
                      cursor: 'pointer',
                    }}
                  >
                    <span className="oa-mono" style={{ opacity: 0.72 }}>#{c.rank}</span>
                    <span>{c.match.anchor.label}</span>
                    <span className="oa-mono" style={{ color: 'var(--accent-em)', fontWeight: 700 }}>
                      {Math.round(c.match.confidenceScore)}%
                    </span>
                    <span
                      style={{
                        fontSize: '0.76rem',
                        padding: '2px 7px',
                        borderRadius: '999px',
                        background: 'var(--card-soft)',
                        color: 'var(--quiet)',
                      }}
                    >
                      {prevTag} · {c.relativeSharePct}%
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
                    fontWeight: 600,
                    border: podiumMode === 'dual' ? '1px solid var(--btn-primary-bg)' : '1px solid var(--card-border-hover)',
                    background: podiumMode === 'dual' ? 'var(--btn-primary-bg)' : 'transparent',
                    color: podiumMode === 'dual' ? 'var(--btn-primary-fg)' : 'var(--accent-em)',
                    cursor: 'pointer',
                  }}
                >
                  {L(locale, 'Show both (#1 × #2)', 'Mostra entrambe (#1 × #2)', 'Pokaż oba (#1 × #2)')}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Transparent Dynamic-Island Floating Pill Navigation */}
      <div ref={sentinelRef} aria-hidden="true" style={{ height: '1px', marginBottom: '-1px', scrollMarginTop: '68px' }} />
      <nav
        className="oa-island-sticky"
        data-stuck={navStuck}
        aria-label={L(locale, 'Result sections', 'Sezioni del risultato', 'Sekcje wyniku')}
      >
        <div className="oa-island-row">
          {mainTabs.map((tab) => {
            const active = activeTab === tab.key;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.key}
                type="button"
                aria-current={active ? 'location' : undefined}
                data-active={active}
                onClick={() => selectMainTab(tab.key)}
                className="oa-island-pill"
              >
                <Icon size={14} aria-hidden="true" />
                <span>{L(locale, tab.en, tab.it, tab.pl)}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ZONE 1: Overview — Full-Width 2-Col 6 Axes, Compass + Spectra, Identity Emblems */}
      <section
        id="compass"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '36px',
          scrollMarginTop: '132px',
          paddingBottom: '48px',
          minWidth: 0,
        }}
      >
        <ScrollReveal>
          <UncertaintyBoundary
            columns={2}
            positions={positions}
            doubt={doubt}
            simulating={simulating}
            onToggleSimulate={handleToggleSimulate}
            onChangeAxis={handleChangeSimAxis}
            onResetSimulation={handleResetSimulation}
          />
        </ScrollReveal>

        <ScrollReveal>
          <div className="oa-open-split" style={{ alignItems: 'stretch' }}>
            <CompassProjection positions={positions} doubt={doubt} topAnchors={effectiveRankedAnchors} />
            <SpectraRoseChart positions={positions} doubt={doubt} />
          </div>
        </ScrollReveal>

        <ScrollReveal>
        <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px' }}>
            <h2 className="oa-serif" style={{ margin: 0, fontSize: '22px', color: 'var(--ink-strong)' }}>
              {L(locale, 'Identity emblems', 'Emblemi identitari', 'Emblematy tożsamości')}
            </h2>
            <button
              type="button"
              className="oa-ghost-btn"
              style={{ color: 'var(--accent-em)', fontWeight: 600 }}
              onClick={() => selectMainTab('profile')}
            >
              {L(locale, 'Open full profile →', 'Esplora profilo completo →', 'Otwórz pełny profil →')}
            </button>
          </div>
          <div className="oa-grid-4 oa-mobile-2col" style={{ gap: '24px 18px', justifyItems: 'center' }}>
            {emblems.map((em) => (
              <IdentityEmblemBadge key={em.id} emblem={em} locale={locale} />
            ))}
          </div>

          {openValuesMatch && (
            <div
              style={{
                borderTop: '1px solid var(--hair)',
                paddingTop: '18px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 260px' }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'var(--brand-soft)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Compass size={18} color="var(--accent-em)" strokeWidth={2.05} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--quiet)', letterSpacing: '0.03em' }}>
                    OpenValues
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
                    {locale === 'it' ? openValuesMatch.leaf.title_it : openValuesMatch.leaf.title_en}{' '}
                    <span className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-em)', fontWeight: 700 }}>
                      {openValuesMatch.fitPct}%
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}>
                    {locale === 'it' ? openValuesMatch.leaf.tagline_it : openValuesMatch.leaf.tagline_en}
                  </div>
                </div>
              </div>
              <Link
                href="/values"
                className="oa-btn oa-btn-secondary"
                style={{ padding: '7px 14px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
              >
                {L(locale, 'Open OpenValues →', 'Apri OpenValues →', 'Otwórz OpenValues →')}
              </Link>
            </div>
          )}
        </div>
        </ScrollReveal>
      </section>

      {/* ZONE 2: Reasoning Tree — Full-width Tree + 6-Axis Radar & Revisions */}
      <section
        id="reasoning-tree"
        className="oa-section-band"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
          scrollMarginTop: '132px',
          minWidth: 0,
        }}
      >
        <ScrollReveal>
        <div>
          <h2 className="oa-serif" style={{ margin: '0 0 14px', fontSize: 'clamp(22px, 2.6vw, 28px)' }}>
            {L(locale, 'Reasoning tree', 'Albero delle risposte', 'Drzewo rozumowania')}
          </h2>

          <TreeTopology
            responses={responses}
            recalibrationEvents={recalibrationEvents}
            positions={positions}
            doubt={doubt}
          />
        </div>
        </ScrollReveal>

        <ScrollReveal>
        <div className="oa-open-split" style={{ alignItems: 'stretch' }}>
          <SpiderTopology positions={positions} doubt={doubt} />

          <div
            className="oa-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
              height: '100%',
            }}
          >
            <div>
              <h3 className="oa-serif" style={{ margin: '0 0 0.65rem', fontSize: '20px' }}>
                {L(locale, 'Revisions & Self-Corrections', 'Revisioni e Correzioni', 'Korekty i napięcia')}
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
                        padding: '0.6rem 0 0.6rem 1rem',
                        borderLeft: '3px solid var(--accent-crimson)',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                        <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--accent-crimson)' }}>
                          {t.triggeredBy} “{ev.triggered_by_choice}”
                        </span>
                        {ev.tension_type && (
                          <span
                            className="oa-mono"
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: 'var(--card-soft)',
                              color: 'var(--quiet)',
                            }}
                          >
                            {L(
                              locale,
                              TENSION_TYPE_LABELS[ev.tension_type].en,
                              TENSION_TYPE_LABELS[ev.tension_type].it,
                              TENSION_TYPE_LABELS[ev.tension_type].pl
                            )}
                          </span>
                        )}
                      </div>
                      <p style={{ margin: '0.25rem 0', fontSize: '0.88rem', lineHeight: 1.5 }}>
                        {L(locale, ev.description, RECAL_IT[ev.rule_id] ?? ev.description, RECAL_PL[ev.rule_id] ?? ev.description)}
                      </p>
                      <div className="oa-mono" style={{ fontSize: '0.75rem', color: 'var(--quiet)' }}>
                        {ev.applied_updates
                          .map(
                            (u) =>
                              `${u.axis}: ${(u.recalibration_factor * 100).toFixed(0)}, +${u.uncertainty_penalty.toFixed(0)}% ${L(locale, 'doubt', 'dubbio', 'niepewność')}`
                          )
                          .join(' | ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Balanced 6-Axis Certainty Breakdown */}
            <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
                  {L(locale, 'Response coherence', 'Coerenza risposte', 'Spójność odpowiedzi')}
                </span>
                <span className="oa-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-em)' }}>
                  {Math.round(coherence)}% {L(locale, 'avg', 'media', 'śr.')}
                </span>
              </div>
              {subjectiveCertainty.ratedCount > 0 && subjectiveCertainty.overallPct !== null && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 11px',
                    borderRadius: '10px',
                    background: 'var(--card-soft)',
                    fontSize: '0.8rem',
                  }}
                >
                  <span style={{ color: 'var(--quiet)' }}>
                    {L(
                      locale,
                      `Your certainty (${subjectiveCertainty.ratedCount} rated)`,
                      `Tua sicurezza (${subjectiveCertainty.ratedCount} valutate)`,
                      `Twoja pewność (${subjectiveCertainty.ratedCount} ocenionych)`
                    )}
                  </span>
                  <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {subjectiveCertainty.overallPct}%
                  </span>
                </div>
              )}
              {CORE_AXES_ORDER.map((axisName, idx) => {
                const certainty = Math.max(0, Math.min(100, Math.round(100 - (doubt[idx] ?? 0))));
                const pos = Math.round(positions[idx] ?? 0);
                const color = AXIS_COLORS[axisName];
                const label = L(locale, axisName, AXIS_IT[axisName].name, AXIS_PL[axisName].name);
                return (
                  <div key={axisName} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '0.84rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--ink-strong)', fontWeight: 500 }}>
                        <AxisIcon axis={axisName} size={14} color="var(--quiet)" />
                        {label}
                      </span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                        {pos > 0 ? `+${pos}` : pos} · {certainty}%
                      </span>
                    </div>
                    <div style={{ height: '5px', borderRadius: '999px', background: 'var(--hair-strong)', overflow: 'hidden' }}>
                      <div style={{ width: `${certainty}%`, height: '100%', borderRadius: '999px', background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        </ScrollReveal>
      </section>

      {/* ZONE 3: Deep Profile — Clean Segmented Sub-Sections */}
      <section
        id="deep-profile"
        className="oa-section-band"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          scrollMarginTop: '132px',
          minWidth: 0,
        }}
      >
        <ScrollReveal>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)' }}>
              {L(locale, 'Deep profile', 'Profilo approfondito', 'Szczegółowy profil')}
            </h2>

            <div className="oa-segmented" style={{ flexWrap: 'wrap' }}>
              {(
                [
                  ['emblems_values', L(locale, '30 Values & Sub-Axes', '30 Valori e Sotto-assi', '30 wartości i pod-osi'), LayoutGrid],
                  ['government_cabinet', L(locale, 'Government & Cabinet', 'Governo e Gabinetto', 'Rząd i gabinet'), Landmark],
                  ['distinction', L(locale, 'Distinction', 'Distinzione', 'Wyróżnik'), Sparkles],
                ] as const
              ).map(([tabKey, tabLabel, Icon]) => (
                <button
                  key={tabKey}
                  type="button"
                  className="oa-seg-btn"
                  data-active={profileTab === tabKey}
                  onClick={() => setProfileTab(tabKey)}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{tabLabel}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        </ScrollReveal>

        <div key={profileTab} className="oa-card-enter">
          {profileTab === 'distinction' ? (
            <div id="distinction">
              <DistinctionPanel
                positions={positions}
                doubt={doubt}
                recalibrationEvents={recalibrationEvents}
              />
            </div>
          ) : (
            <FullDossierPanel
              section={profileTab}
              positions={positions}
              doubt={doubt}
              responses={responses}
              rankedAnchors={effectiveRankedAnchors}
              conflictOverrides={conflictOverrides}
              onSetConflictOverride={setConflictOverride}
            />
          )}
        </div>

        {/* Hidden-by-default Conflicts & Policy Disclosure */}
        <ScrollReveal>
        <details className="oa-disclosure">
          <summary className="oa-disclosure-summary">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
              <span style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--ink-strong)', display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {L(locale, 'Conflicts & Policy Stances', 'Conflitti e Posizioni di Policy', 'Konflikty i stanowiska')}
                {conflictAnswerCount > 0 && (
                  <span
                    className="oa-mono"
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: 'var(--brand-soft)',
                      color: 'var(--accent-em)',
                    }}
                  >
                    {conflictAnswerCount} {L(locale, 'answered', 'risposte', 'odp.')}
                  </span>
                )}
              </span>
              <span style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                {L(
                  locale,
                  '18 historical, modern & personal dilemmas · 8 policy issues (optional)',
                  '18 dilemmi storici, moderni e personali · 8 temi di policy (facoltativi)',
                  '18 dylematów historycznych, współczesnych i osobistych · 8 tematów politycznych'
                )}
              </span>
            </div>
            <ChevronDown size={18} className="oa-disclosure-chevron" aria-hidden="true" />
          </summary>
          <div className="oa-disclosure-body">
            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
              <Link href="/evaluate?step=conflicts" className="oa-btn oa-btn-secondary" style={{ padding: '7px 14px', fontSize: '0.8rem' }}>
                {L(locale, 'Answer 6 conflict dilemmas →', 'Rispondi ai 6 dilemmi guidati →', 'Odpowiedz na 6 dylematów →')}
              </Link>
            </div>
            <FullDossierPanel
              section="conflicts_policy"
              positions={positions}
              doubt={doubt}
              responses={responses}
              rankedAnchors={effectiveRankedAnchors}
              conflictOverrides={conflictOverrides}
              onSetConflictOverride={setConflictOverride}
            />
          </div>
        </details>
        </ScrollReveal>
      </section>

      {/* ZONE 4: Posters & Compare — Export Studio, Reading List, Affinities, More Tests */}
      <section
        id="posters"
        className="oa-section-band"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '36px',
          scrollMarginTop: '132px',
          minWidth: 0,
        }}
      >
        <ScrollReveal>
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
            defaultFormat="horizontal"
            headlineOverride={headlineOverride}
          />
        </ScrollReveal>

        <div className="oa-section-band" style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: 0 }}>
          <ScrollReveal>
            <ReadingListPanel rankedAnchors={effectiveRankedAnchors} limit={4} />
          </ScrollReveal>
          <ScrollReveal>
            <ExploreAffinities
              mode={modeCfg.label}
              positions={positions}
              doubt={doubt}
              rankedAnchors={effectiveRankedAnchors}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* Bottom Full-Bleed Dark Forest Band (flush above dark footer) */}
      <ScrollReveal>
      <section className="oa-band-full-dark" style={{ marginTop: '56px' }}>
        <div className="oa-band-full-inner">
          <h2 className="oa-serif" style={{ margin: '0 0 24px', fontSize: 'clamp(28px, 3.6vw, 40px)', color: '#FFFFFF' }}>
            {locale === 'it' ? (
              <>
                Continua a <em>esplorare</em>.
              </>
            ) : locale === 'pl' ? (
              <>
                Odkrywaj <em>dalej</em>.
              </>
            ) : (
              <>
                Continue <em>exploring</em>.
              </>
            )}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <button
              type="button"
              className="oa-btn"
              style={{ background: '#FFFFFF', color: '#182620', fontWeight: 700 }}
              onClick={() => {
                resetSession();
                void router.push('/evaluate');
              }}
            >
              {L(locale, 'New Evaluation →', 'Nuova valutazione →', 'Nowy test →')}
            </button>
            <Link href="/tests" className="oa-footer-pill">
              {L(locale, 'Browse Archive', 'Esplora l’Archivio', 'Przeglądaj Archiwum')}
            </Link>
            <Link href="/atlas" className="oa-footer-pill">
              {L(locale, 'Inspect Atlas', 'Apri Atlante', 'Otwórz Atlas')}
            </Link>
          </div>
        </div>
      </section>
      </ScrollReveal>
    </Shell>
  );
}
