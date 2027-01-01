import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Head from 'next/head';
import {
  BookOpen,
  ChevronRight,
  Compass,
  Flag,
  Landmark,
  LayoutGrid,
  Network,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AtlasWebNode, AtlasWebView } from '@/components/canvas/AtlasWebView';
import { MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { CoreValueBadge } from '@/components/icons/CoreValueIcon';
import {
  DomainIcon,
  GOV_CATEGORIES,
  GOV_CATEGORY_MAP,
  GovCategoryId,
  GovernmentCategoryBadge,
  GovernmentCategoryIcon,
  PolicyBadge,
  SpectrumBadge,
  SpectrumIcon,
  SubAxisBadge,
  classifyGovernmentCategory,
} from '@/components/icons/SubAxisIcon';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal, staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import conflictsData from '@/data/values/conflicts.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import type { AxisDefinition, AxisName, TheoreticalAnchor } from '@/engine/dag/types';
import { computeVectorMatchPct, rankTheoreticalAnchors } from '@/engine/math/projection';
import {
  ConflictDef,
  CoreValueDef,
  FormOfGovernment,
  PolicyIssueDef,
  SPECTRUM_FAMILIES,
  SpectrumFamilyId,
  SubAxisDef,
  classifyAnchorFamily,
} from '@/engine/math/projectionsExtended';
import { useOpenAxesStore } from '@/engine/state/store';
import { useThemeStore } from '@/engine/state/useTheme';
import {
  CORE_VALUE_PL,
  GOV_CAT_PL,
  POLICY_ISSUE_PL,
  SPECTRUM_PL,
  SUB_AXIS_PL,
  pickText,
} from '@/i18n/pl_labels';
import { AXIS_IT, AXIS_PL, L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface CountrySystem {
  id: string;
  era?: 'modern' | 'historical';
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  system_en: string;
  system_it: string;
  vector: Partial<Record<AxisName, number>>;
  alignment_en: string;
  alignment_it: string;
  friction_en: string;
  friction_it: string;
}

interface MovementEntry {
  id: string;
  region: 'italia_eu' | 'global' | 'historical';
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  summary_en: string;
  summary_it: string;
  vector: Partial<Record<AxisName, number>>;
}

const AXES = coreAxes as AxisDefinition[];
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const SYSTEMS = systemsData as CountrySystem[];
const MOVEMENTS = movementsData as MovementEntry[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const CONFLICTS = conflictsData as ConflictDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
const PAGE_SIZE = 24;

type AtlasTab = 'ideologies' | 'governments' | 'countries' | 'movements' | 'values';
type SortMode = 'default' | 'match' | 'opposite';

type AnchorRow = {
  anchor: TheoreticalAnchor;
  fitPct: number;
  familyId: SpectrumFamilyId;
};

type GovRow = {
  g: FormOfGovernment;
  catId: GovCategoryId;
  fitPct: number;
};

type SysRow = {
  s: CountrySystem;
  fitPct: number;
};

type MovRow = {
  m: MovementEntry;
  fitPct: number;
};

type DetailItem =
  | { kind: 'anchor'; data: AnchorRow }
  | { kind: 'gov'; data: GovRow }
  | { kind: 'sys'; data: SysRow }
  | { kind: 'mov'; data: MovRow }
  | null;

const PREVALENCE_LABEL: Record<string, { en: string; it: string; pl: string; bg: string; fg: string; fgDark: string }> = {
  mainstream: { en: 'Mainstream', it: 'Diffusa', pl: 'Główny nurt', bg: 'rgba(22, 163, 74, 0.14)', fg: '#15803D', fgDark: '#86EFAC' },
  established: { en: 'Established', it: 'Consolidata', pl: 'Ugruntowana', bg: 'rgba(37, 99, 235, 0.14)', fg: '#1D4ED8', fgDark: '#93C5FD' },
  niche: { en: 'Niche', it: 'Nicchia', pl: 'Niszowa', bg: 'rgba(180, 83, 9, 0.14)', fg: '#B45309', fgDark: '#FCD34D' },
};

const FAMILY_ORDER = new Map<string, number>(SPECTRUM_FAMILIES.map((f, i) => [f.id, i]));
const GOV_ORDER = new Map<string, number>(GOV_CATEGORIES.map((c, i) => [c.id, i]));

export default function AtlasPage() {
  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
  const isIt = locale === 'it';

  const status = useOpenAxesStore((s) => s.status);
  const visitedNodeIds = useOpenAxesStore((s) => s.visitedNodeIds);
  const positions = useOpenAxesStore((s) => s.positions);
  const doubt = useOpenAxesStore((s) => s.doubt);
  const hydrateCheckpoint = useOpenAxesStore((s) => s.hydrateCheckpoint);

  const [tab, setTab] = useState<AtlasTab>('ideologies');
  const [viewMode, setViewMode] = useState<'list' | 'web'>('list');
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [spectrumFilter, setSpectrumFilter] = useState<'all' | SpectrumFamilyId>('all');
  const [govCategory, setGovCategory] = useState<'all' | GovCategoryId>('all');
  const [region, setRegion] = useState<'all' | 'italia_eu' | 'global' | 'historical'>('all');
  const [era, setEra] = useState<'all' | 'modern' | 'historical'>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<DetailItem>(null);
  const [navStuck, setNavStuck] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const heroView = useInView<HTMLElement>();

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

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  // Reset pagination whenever filters, search, tab, or sorting change
  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [tab, query, spectrumFilter, govCategory, region, era, sortMode]);

  // Escape closes detail modal
  useEffect(() => {
    if (!detailItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailItem]);

  const hasProfile = status !== 'idle';
  const isPartialProfile = status === 'in_progress';
  const q = query.trim().toLowerCase();

  const sortByFit = <T extends { fitPct: number }>(list: T[]): T[] => {
    if (!hasProfile || sortMode === 'default') return list;
    return [...list].sort((a, b) =>
      sortMode === 'match' ? b.fitPct - a.fitPct : a.fitPct - b.fitPct
    );
  };

  const allAnchorRanked: AnchorRow[] = useMemo(
    () =>
      rankTheoreticalAnchors(positions, doubt, ANCHORS).map((m) => ({
        anchor: m.anchor,
        fitPct: m.confidenceScore,
        familyId: classifyAnchorFamily(m.anchor),
      })),
    [positions, doubt]
  );

  const anchorRows = useMemo(() => {
    const filtered = allAnchorRanked
      .filter((m) => spectrumFilter === 'all' || m.familyId === spectrumFilter)
      .filter(
        (m) =>
          !q ||
          m.anchor.label.toLowerCase().includes(q) ||
          m.anchor.thinker_name.toLowerCase().includes(q) ||
          m.anchor.school_of_thought.toLowerCase().includes(q)
      );
    if (hasProfile && sortMode !== 'default') return sortByFit(filtered);
    return [...filtered].sort((a, b) => {
      const fa = FAMILY_ORDER.get(a.familyId) ?? 99;
      const fb = FAMILY_ORDER.get(b.familyId) ?? 99;
      if (fa !== fb) return fa - fb;
      return a.anchor.label.localeCompare(b.anchor.label);
    });
  }, [allAnchorRanked, spectrumFilter, q, hasProfile, sortMode]);

  const allGovWithCat: GovRow[] = useMemo(
    () =>
      GOVERNMENTS.map((g) => ({
        g,
        catId: classifyGovernmentCategory(g),
        fitPct: computeVectorMatchPct(positions, doubt, g.vector).fitPct,
      })),
    [positions, doubt]
  );

  const govRows = useMemo(() => {
    const filtered = allGovWithCat
      .filter((row) => govCategory === 'all' || row.catId === govCategory)
      .filter((row) => {
        if (!q) return true;
        const meta = GOV_CATEGORY_MAP[row.catId];
        return (
          row.g.name_en.toLowerCase().includes(q) ||
          row.g.name_it.toLowerCase().includes(q) ||
          row.g.category_en.toLowerCase().includes(q) ||
          row.g.category_it.toLowerCase().includes(q) ||
          meta.label_en.toLowerCase().includes(q) ||
          meta.label_it.toLowerCase().includes(q) ||
          row.g.summary_en.toLowerCase().includes(q) ||
          row.g.summary_it.toLowerCase().includes(q)
        );
      });
    if (hasProfile && sortMode !== 'default') return sortByFit(filtered);
    return [...filtered].sort((a, b) => {
      const ga = GOV_ORDER.get(a.catId) ?? 99;
      const gb = GOV_ORDER.get(b.catId) ?? 99;
      if (ga !== gb) return ga - gb;
      return (isIt ? a.g.name_it : a.g.name_en).localeCompare(isIt ? b.g.name_it : b.g.name_en);
    });
  }, [allGovWithCat, govCategory, q, hasProfile, sortMode, isIt]);

  const sysRows: SysRow[] = useMemo(() => {
    const filtered = SYSTEMS.filter((s) => era === 'all' || (s.era ?? 'modern') === era)
      .map((s) => ({ s, fitPct: computeVectorMatchPct(positions, doubt, s.vector).fitPct }))
      .filter(
        (row) =>
          !q ||
          row.s.name_en.toLowerCase().includes(q) ||
          row.s.name_it.toLowerCase().includes(q) ||
          row.s.system_en.toLowerCase().includes(q) ||
          row.s.system_it.toLowerCase().includes(q)
      );
    if (hasProfile && sortMode !== 'default') return sortByFit(filtered);
    return [...filtered].sort((a, b) => {
      const ea = a.s.era === 'historical' ? 1 : 0;
      const eb = b.s.era === 'historical' ? 1 : 0;
      if (ea !== eb) return ea - eb;
      return (isIt ? a.s.name_it : a.s.name_en).localeCompare(isIt ? b.s.name_it : b.s.name_en);
    });
  }, [positions, doubt, era, q, hasProfile, sortMode, isIt]);

  const movRows: MovRow[] = useMemo(() => {
    const regOrder: Record<string, number> = { italia_eu: 0, global: 1, historical: 2 };
    const filtered = MOVEMENTS.filter((m) => region === 'all' || m.region === region)
      .map((m) => ({ m, fitPct: computeVectorMatchPct(positions, doubt, m.vector).fitPct }))
      .filter(
        (row) =>
          !q ||
          row.m.name_en.toLowerCase().includes(q) ||
          row.m.name_it.toLowerCase().includes(q) ||
          row.m.summary_en.toLowerCase().includes(q) ||
          row.m.summary_it.toLowerCase().includes(q)
      );
    if (hasProfile && sortMode !== 'default') return sortByFit(filtered);
    return [...filtered].sort((a, b) => {
      const ra = regOrder[a.m.region] ?? 9;
      const rb = regOrder[b.m.region] ?? 9;
      if (ra !== rb) return ra - rb;
      return (isIt ? a.m.name_it : a.m.name_en).localeCompare(isIt ? b.m.name_it : b.m.name_en);
    });
  }, [positions, doubt, region, q, hasProfile, sortMode, isIt]);

  const tabs: { key: AtlasTab; label: string; count: number; icon: ReactNode }[] = [
    { key: 'ideologies', label: L(locale, 'Ideologies', 'Ideologie', 'Ideologie'), count: ANCHORS.length, icon: <Users size={13} aria-hidden="true" /> },
    { key: 'governments', label: L(locale, 'Governments', 'Governi', 'Rządy'), count: GOVERNMENTS.length, icon: <Landmark size={13} aria-hidden="true" /> },
    { key: 'countries', label: L(locale, 'Countries', 'Paesi', 'Kraje'), count: SYSTEMS.length, icon: <Flag size={13} aria-hidden="true" /> },
    { key: 'movements', label: L(locale, 'Movements', 'Movimenti', 'Ruchy'), count: MOVEMENTS.length, icon: <Sparkles size={13} aria-hidden="true" /> },
    { key: 'values', label: L(locale, 'Values & Policy', 'Valori & Policy', 'Wartości i polityka'), count: CORE_VALUES.length + SUB_AXES.length + POLICY_ISSUES.length + CONFLICTS.length, icon: <BookOpen size={13} aria-hidden="true" /> },
  ];

  const activeTotal =
    tab === 'ideologies'
      ? anchorRows.length
      : tab === 'governments'
      ? govRows.length
      : tab === 'countries'
      ? sysRows.length
      : tab === 'movements'
      ? movRows.length
      : CORE_VALUES.length + SUB_AXES.length + POLICY_ISSUES.length + CONFLICTS.length;

  const fitBadgeStyle = (pct: number) => {
    const high = pct >= 70;
    const low = pct <= 35;
    return {
      background: high
        ? 'rgba(22, 163, 74, 0.14)'
        : low
        ? 'rgba(185, 28, 28, 0.12)'
        : 'var(--card-soft)',
      color: high
        ? isDark ? '#86EFAC' : '#15803D'
        : low
        ? isDark ? '#FCA5A5' : '#B91C1C'
        : 'var(--ink-strong)',
      border: `1px solid ${high ? 'rgba(22, 163, 74, 0.3)' : low ? 'rgba(185, 28, 28, 0.25)' : 'var(--card-border)'}`,
      padding: '2px 8px',
      borderRadius: '999px',
      fontSize: '0.75rem',
      fontWeight: 700,
      flexShrink: 0,
    };
  };

  function renderGroupedSection<T>({
    items,
    groupEnabled,
    getGroupKey,
    renderGroupHeader,
    renderCard,
    emptyTitle,
    onReset,
  }: {
    items: T[];
    groupEnabled: boolean;
    getGroupKey: (item: T) => string;
    renderGroupHeader: (key: string, groupCount: number) => ReactNode;
    renderCard: (item: T) => ReactNode;
    emptyTitle: string;
    onReset: () => void;
  }) {
    if (items.length === 0) {
      return (
        <div className="oa-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <strong style={{ display: 'block', marginBottom: '10px', color: 'var(--ink-strong)' }}>{emptyTitle}</strong>
          <button type="button" className="oa-btn oa-btn-secondary" onClick={onReset}>
            {L(locale, 'Reset filters', 'Mostra tutto', 'Resetuj filtry')}
          </button>
        </div>
      );
    }

    const visibleItems = items.slice(0, visibleLimit);
    const remaining = items.length - visibleItems.length;

    const fullCounts = new Map<string, number>();
    for (const item of items) {
      const k = getGroupKey(item);
      fullCounts.set(k, (fullCounts.get(k) ?? 0) + 1);
    }

    let body: ReactNode;
    if (!groupEnabled) {
      body = <div className="oa-atlas-grid">{visibleItems.map(renderCard)}</div>;
    } else {
      const groups: { key: string; list: T[] }[] = [];
      for (const item of visibleItems) {
        const k = getGroupKey(item);
        const last = groups[groups.length - 1];
        if (last && last.key === k) {
          last.list.push(item);
        } else {
          groups.push({ key: k, list: [item] });
        }
      }
      body = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {groups.map((grp) => (
            <ScrollReveal key={grp.key}>
              <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {renderGroupHeader(grp.key, fullCounts.get(grp.key) ?? grp.list.length)}
                <div className="oa-atlas-grid">{grp.list.map(renderCard)}</div>
              </section>
            </ScrollReveal>
          ))}
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {body}
        {remaining > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              padding: '16px',
              borderRadius: '16px',
              background: 'var(--card-soft)',
              border: '1px solid var(--card-border)',
            }}
          >
            <span className="oa-mono" style={{ fontSize: '12.5px', color: 'var(--quiet)' }}>
              {L(
                locale,
                `Showing ${visibleItems.length} of ${items.length}`,
                `Mostrando ${visibleItems.length} di ${items.length}`,
                `Pokazano ${visibleItems.length} z ${items.length}`
              )}
            </span>
            <button
              type="button"
              className="oa-btn oa-btn-primary"
              onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              style={{ padding: '9px 18px', fontSize: '13.5px' }}
            >
              {L(
                locale,
                `Show ${Math.min(PAGE_SIZE, remaining)} more`,
                `Mostra altri ${Math.min(PAGE_SIZE, remaining)}`,
                `Pokaż jeszcze ${Math.min(PAGE_SIZE, remaining)}`
              )}
            </button>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              onClick={() => setVisibleLimit(items.length)}
              style={{ padding: '9px 16px', fontSize: '13.5px' }}
            >
              {L(locale, `Show all (${items.length})`, `Mostra tutti (${items.length})`, `Pokaż wszystkie (${items.length})`)}
            </button>
          </div>
        )}
      </div>
    );
  }

  const renderGroupDivider = (icon: ReactNode, title: string, count: number, color: string) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        paddingBottom: '8px',
        borderBottom: '1px solid var(--hair)',
      }}
    >
      <span
        style={{
          width: '3px',
          height: '18px',
          borderRadius: '999px',
          background: color,
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
      {icon}
      <strong style={{ fontSize: '15px', color: 'var(--ink-strong)', letterSpacing: '-0.01em' }}>
        {title}
      </strong>
      <span
        className="oa-mono"
        style={{
          fontSize: '11px',
          color: 'var(--quiet)',
          background: 'var(--card-soft)',
          border: '1px solid var(--card-border)',
          borderRadius: '999px',
          padding: '2px 8px',
        }}
      >
        {count}
      </span>
    </div>
  );

  return (
    <Shell>
      <Head>
        <title key="title">
          {L(locale, 'Atlas — OpenAxes', 'Atlante — OpenAxes', 'Atlas — OpenAxes')}
        </title>
        <meta
          key="description"
          name="description"
          content={L(
            locale,
            'Explore 130 thinkers, 48 forms of government, 75 states, and 64 movements across six political axes.',
            'Esplora 130 pensatori, 48 forme di governo, 75 stati e 64 movimenti sui sei assi politici.',
            'Poznaj 130 myślicieli, 48 form rządu, 75 państw i 64 ruchy na sześciu osiach.'
          )}
        />
        <meta
          key="og:title"
          property="og:title"
          content={L(locale, 'Atlas — OpenAxes', 'Atlante — OpenAxes', 'Atlas — OpenAxes')}
        />
      </Head>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        {/* Clean Editorial Masthead */}
        <section
          ref={heroView.ref}
          data-reveal-group={heroView.state}
          style={{
            padding: '8px 0 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {isPartialProfile && (
            <span
              className="oa-mono"
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--accent-em)',
              }}
            >
              {L(
                locale,
                `Partial profile (${visitedNodeIds.length} ans.)`,
                `Profilo parziale (${visitedNodeIds.length} risp.)`,
                `Częściowy profil (${visitedNodeIds.length} odp.)`
              )}
            </span>
          )}

          <h1 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 42px)', color: 'var(--ink-strong)', lineHeight: 1.06 }}>
            {L(locale, 'Universal Atlas', 'Atlante OpenAxes', 'Atlas OpenAxes')}
          </h1>
          <p className="oa-muted" style={{ margin: 0, maxWidth: '620px', fontSize: '0.96rem', lineHeight: 1.5 }}>
            {hasProfile
              ? L(
                  locale,
                  'Every card shows live fit against your profile and opens full details on click.',
                  'Ogni scheda mostra la compatibilità sul tuo profilo e apre il dettaglio completo al clic.',
                  'Każda karta pokazuje zgodność z Twoim profilem i otwiera szczegóły po kliknięciu.'
                )
              : L(
                  locale,
                  'Click any card to inspect primary texts, institutions, and its 6-axis profile.',
                  'Clicca una scheda per aprire testi, istituzioni e profilo sui 6 assi.',
                  'Kliknij kartę, aby zobaczyć teksty źródłowe, instytucje i profil 6 osi.'
                )}
          </p>
        </section>

        {/* Transparent Dynamic-Island Floating Category Pill Tabs */}
        <div ref={sentinelRef} aria-hidden="true" style={{ height: '1px', marginBottom: '-1px', scrollMarginTop: '68px' }} />
        <div className="oa-island-sticky" data-stuck={navStuck} style={{ marginBottom: '4px' }}>
          <div className="oa-island-row" role="tablist" aria-label={L(locale, 'Atlas sections', 'Sezioni dell’Atlante', 'Sekcje Atlasu')}>
            {tabs.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-active={active}
                  onClick={() => {
                    setTab(item.key);
                    if (navStuck) {
                      sentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  className="oa-island-pill"
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <span className="oa-mono" style={{ opacity: 0.65, fontSize: '11.5px' }}>{item.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Normal-flow Search, Sort, Grid/Web & Collapsible Filters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
          {tab !== 'values' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', flex: '1 1 220px' }}>
                <div style={{ position: 'relative', flex: '1 1 180px', maxWidth: '280px' }}>
                  <Search
                    size={14}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '11px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--quiet)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="atlas-search"
                    name="atlas-search"
                    aria-label={L(locale, 'Search atlas', 'Cerca nell’atlante', 'Szukaj w atlasie')}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={L(locale, 'Search…', 'Cerca…', 'Szukaj…')}
                    className="oa-input-flat"
                    style={{ width: '100%', padding: '6px 12px 6px 32px', fontSize: '13px' }}
                  />
                </div>

                {hasProfile && (
                  <select
                    id="atlas-sort"
                    name="atlas-sort"
                    aria-label={L(locale, 'Sort entries', 'Ordina risultati', 'Sortuj wyniki')}
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="oa-input-flat"
                    style={{ padding: '6px 10px', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}
                  >
                    <option value="default">{L(locale, 'By category', 'Per categoria', 'Wg kategorii')}</option>
                    <option value="match">{L(locale, 'Best match', 'Più affini', 'Najbliższe')}</option>
                    <option value="opposite">{L(locale, 'Opposites', 'Più lontani', 'Najdalsze')}</option>
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div className="oa-segmented" role="group" aria-label={L(locale, 'Display mode', 'Modalità visualizzazione', 'Tryb widoku')}>
                  <button
                    type="button"
                    className="oa-seg-btn"
                    data-active={viewMode === 'list'}
                    onClick={() => setViewMode('list')}
                  >
                    <LayoutGrid size={13} aria-hidden="true" />
                    {L(locale, 'Grid', 'Lista', 'Siatka')}
                  </button>
                  <button
                    type="button"
                    className="oa-seg-btn"
                    data-active={viewMode === 'web'}
                    onClick={() => setViewMode('web')}
                  >
                    <Network size={13} aria-hidden="true" />
                    {L(locale, 'Web', 'Rete', 'Sieć')}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  aria-expanded={filtersOpen}
                  className="oa-ghost-btn"
                  data-active={
                    filtersOpen ||
                    (tab === 'ideologies' && spectrumFilter !== 'all') ||
                    (tab === 'governments' && govCategory !== 'all') ||
                    (tab === 'countries' && era !== 'all') ||
                    (tab === 'movements' && region !== 'all')
                  }
                  style={{ padding: '6px 10px', border: '1px solid var(--card-border)' }}
                >
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  <span>{L(locale, 'Filters', 'Filtri', 'Filtry')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Collapsible Row 2: Sub-Category Filter Strip (collapsed by default) */}
          {tab !== 'values' && filtersOpen && (
            <div className="oa-atlas-row-filters">
              <div className="oa-scroll-fade-wrap">
                <div className="oa-atlas-chips">
                {tab === 'ideologies' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSpectrumFilter('all')}
                      className="oa-pill"
                      style={{
                        flexShrink: 0,
                        cursor: 'pointer',
                        background: spectrumFilter === 'all' ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                        color: spectrumFilter === 'all' ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                        borderColor: spectrumFilter === 'all' ? 'var(--btn-primary-bg)' : 'var(--card-border)',
                        fontWeight: spectrumFilter === 'all' ? 700 : 500,
                        padding: '4px 10px',
                        fontSize: '12px',
                      }}
                    >
                      {L(locale, 'All', 'Tutte', 'Wszystkie')} ({ANCHORS.length})
                    </button>
                    {SPECTRUM_FAMILIES.map((fam) => {
                      const active = spectrumFilter === fam.id;
                      const count = allAnchorRanked.filter((m) => m.familyId === fam.id).length;
                      return (
                        <button
                          key={fam.id}
                          type="button"
                          onClick={() => setSpectrumFilter(fam.id)}
                          className="oa-pill"
                          style={{
                            flexShrink: 0,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: active ? fam.color : 'var(--card-bg)',
                            color: active ? '#FFFFFF' : 'var(--ink-strong)',
                            borderColor: active ? fam.color : 'var(--card-border)',
                            fontWeight: active ? 700 : 500,
                            padding: '4px 10px',
                            fontSize: '12px',
                          }}
                        >
                          <SpectrumIcon id={fam.id} size={12} color={active ? '#FFFFFF' : fam.color} />
                          <span>{pickText(locale, fam.title_en, fam.title_it, SPECTRUM_PL[fam.id]?.title)}</span>
                          <span className="oa-mono" style={{ opacity: 0.72, fontSize: '10px' }}>{count}</span>
                        </button>
                      );
                    })}
                  </>
                )}

                {tab === 'governments' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setGovCategory('all')}
                      className="oa-pill"
                      style={{
                        flexShrink: 0,
                        cursor: 'pointer',
                        background: govCategory === 'all' ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                        color: govCategory === 'all' ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                        borderColor: govCategory === 'all' ? 'var(--btn-primary-bg)' : 'var(--card-border)',
                        fontWeight: govCategory === 'all' ? 700 : 500,
                        padding: '4px 10px',
                        fontSize: '12px',
                      }}
                    >
                      {L(locale, 'All', 'Tutte', 'Wszystkie')} ({GOVERNMENTS.length})
                    </button>
                    {GOV_CATEGORIES.map((cat) => {
                      const active = govCategory === cat.id;
                      const count = allGovWithCat.filter((row) => row.catId === cat.id).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setGovCategory(cat.id)}
                          className="oa-pill"
                          style={{
                            flexShrink: 0,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: active ? cat.color : 'var(--card-bg)',
                            color: active ? '#FFFFFF' : 'var(--ink-strong)',
                            borderColor: active ? cat.color : 'var(--card-border)',
                            fontWeight: active ? 700 : 500,
                            padding: '4px 10px',
                            fontSize: '12px',
                          }}
                        >
                          <GovernmentCategoryIcon category={cat.id} size={12} color={active ? '#FFFFFF' : cat.color} />
                          <span>{pickText(locale, cat.label_en, cat.label_it, GOV_CAT_PL[cat.id])}</span>
                          <span className="oa-mono" style={{ opacity: 0.72, fontSize: '10px' }}>{count}</span>
                        </button>
                      );
                    })}
                  </>
                )}

                {tab === 'countries' &&
                  ([
                    ['all', `${L(locale, 'All', 'Tutti', 'Wszystkie')} (${SYSTEMS.length})`],
                    ['modern', `${L(locale, 'Modern', 'Moderni', 'Współczesne')} (${SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern').length})`],
                    ['historical', `${L(locale, 'Historical', 'Storici', 'Historyczne')} (${SYSTEMS.filter((s) => s.era === 'historical').length})`],
                  ] as const).map(([eKey, lbl]) => {
                    const active = era === eKey;
                    return (
                      <button
                        key={eKey}
                        type="button"
                        className="oa-pill"
                        onClick={() => setEra(eKey)}
                        style={{
                          flexShrink: 0,
                          cursor: 'pointer',
                          fontWeight: active ? 700 : 500,
                          background: active ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                          color: active ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                          borderColor: active ? 'var(--btn-primary-bg)' : 'var(--card-border)',
                          padding: '4px 11px',
                          fontSize: '12px',
                        }}
                      >
                        {lbl}
                      </button>
                    );
                  })}

                {tab === 'movements' &&
                  ([
                    ['all', `${L(locale, 'All', 'Tutti', 'Wszystkie')} (${MOVEMENTS.length})`],
                    ['italia_eu', `${L(locale, 'Italy & Europe', 'Italia & Europa', 'Włochy i Europa')} (${MOVEMENTS.filter((m) => m.region === 'italia_eu').length})`],
                    ['global', `${L(locale, 'Global', 'Globale', 'Globalne')} (${MOVEMENTS.filter((m) => m.region === 'global').length})`],
                    ['historical', `${L(locale, 'Historical', 'Storici', 'Historyczne')} (${MOVEMENTS.filter((m) => m.region === 'historical').length})`],
                  ] as const).map(([rKey, lbl]) => {
                    const active = region === rKey;
                    return (
                      <button
                        key={rKey}
                        type="button"
                        className="oa-pill"
                        onClick={() => setRegion(rKey)}
                        style={{
                          flexShrink: 0,
                          cursor: 'pointer',
                          fontWeight: active ? 700 : 500,
                          background: active ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                          color: active ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                          borderColor: active ? 'var(--btn-primary-bg)' : 'var(--card-border)',
                          padding: '4px 11px',
                          fontSize: '12px',
                        }}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <span className="oa-mono" style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--quiet)', flexShrink: 0, paddingTop: '4px', whiteSpace: 'nowrap' }}>
                {viewMode === 'web'
                  ? activeTotal
                  : `${Math.min(visibleLimit, activeTotal)} / ${activeTotal}`}
              </span>
            </div>
          )}
        </div>

        {/* Interactive Web View */}
        {viewMode === 'web' && tab !== 'values' && (() => {
          const webNodes: AtlasWebNode[] =
            tab === 'ideologies'
              ? anchorRows.map((m) => {
                  const fam = SPECTRUM_FAMILIES.find((f) => f.id === m.familyId) ?? SPECTRUM_FAMILIES[2]!;
                  return {
                    id: m.anchor.anchor_id,
                    title: m.anchor.label,
                    subtitle: `${m.anchor.thinker_name} · ${m.anchor.school_of_thought}`,
                    familyLabel: isIt ? fam.title_it : fam.title_en,
                    familyColor: fam.color,
                    x: m.anchor.target_vector.Economy ?? 0,
                    y: m.anchor.target_vector.Sovereignty ?? 0,
                    fitPct: hasProfile ? m.fitPct : undefined,
                    portrait: `${BASE_PATH}/portraits/${m.anchor.anchor_id}.jpg`,
                  };
                })
              : tab === 'governments'
              ? govRows.map(({ g, catId, fitPct }) => {
                  const meta = GOV_CATEGORY_MAP[catId];
                  return {
                    id: g.id,
                    title: isIt ? g.name_it : g.name_en,
                    subtitle: isIt ? g.summary_it : g.summary_en,
                    familyLabel: isIt ? meta.label_it : meta.label_en,
                    familyColor: meta.color,
                    x: g.vector.Economy ?? 0,
                    y: g.vector.Sovereignty ?? 0,
                    fitPct: hasProfile ? fitPct : undefined,
                  };
                })
              : tab === 'countries'
              ? sysRows.map(({ s, fitPct }) => ({
                  id: s.id,
                  title: isIt ? s.name_it : s.name_en,
                  subtitle: isIt ? s.system_it : s.system_en,
                  familyLabel: s.era === 'historical' ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Moderno' : 'Modern'),
                  familyColor: s.era === 'historical' ? '#6D4C7D' : '#2B5B84',
                  x: s.vector.Economy ?? 0,
                  y: s.vector.Sovereignty ?? 0,
                  fitPct: hasProfile ? fitPct : undefined,
                }))
              : movRows.map(({ m, fitPct }) => ({
                  id: m.id,
                  title: isIt ? m.name_it : m.name_en,
                  subtitle: isIt ? m.summary_it : m.summary_en,
                  familyLabel:
                    m.region === 'italia_eu' ? 'Italia / EU' : m.region === 'historical' ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Globale' : 'Global'),
                  familyColor: m.region === 'italia_eu' ? '#236B4E' : m.region === 'historical' ? '#9E3B3B' : '#A67C2D',
                  x: m.vector.Economy ?? 0,
                  y: m.vector.Sovereignty ?? 0,
                  fitPct: hasProfile ? fitPct : undefined,
                }));
          return (
            <AtlasWebView
              nodes={webNodes}
              userPoint={hasProfile ? { x: positions[1] ?? 0, y: positions[0] ?? 0 } : null}
              query={query}
            />
          );
        })()}

        {/* Ideologies Grid (Grouped by Spectrum Family + Balanced 2-Row Cards) */}
        {tab === 'ideologies' && viewMode === 'list' &&
          renderGroupedSection({
            items: anchorRows,
            groupEnabled: spectrumFilter === 'all' && sortMode === 'default' && !q,
            getGroupKey: (m) => m.familyId,
            renderGroupHeader: (key, count) => {
              const fam = SPECTRUM_FAMILIES.find((f) => f.id === key) ?? SPECTRUM_FAMILIES[2]!;
              return renderGroupDivider(
                <SpectrumBadge id={fam.id} color={fam.color} size={24} iconSize={13} />,
                pickText(locale, fam.title_en, fam.title_it, SPECTRUM_PL[fam.id]?.title),
                count,
                fam.color
              );
            },
            emptyTitle: L(locale, 'No thinkers match your filter', 'Nessun pensatore trovato', 'Brak pasujących myślicieli'),
            onReset: () => { setQuery(''); setSpectrumFilter('all'); },
            renderCard: (m) => {
              const fam = SPECTRUM_FAMILIES.find((f) => f.id === m.familyId) ?? SPECTRUM_FAMILIES[2]!;
              const prevKey = m.anchor.prevalence ?? 'established';
              const prev = PREVALENCE_LABEL[prevKey] ?? PREVALENCE_LABEL.established!;
              return (
                <button
                  key={m.anchor.anchor_id}
                  type="button"
                  onClick={() => setDetailItem({ kind: 'anchor', data: m })}
                  className="oa-card oa-card-hover oa-atlas-card-btn"
                >
                  {/* Row 1: Portrait + Name + Match % */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img
                      src={`${BASE_PATH}/portraits/${m.anchor.anchor_id}.jpg`}
                      alt={m.anchor.thinker_name}
                      width={50}
                      height={50}
                      style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '12px',
                        objectFit: 'cover',
                        objectPosition: 'top center',
                        flexShrink: 0,
                        border: '1px solid var(--card-border)',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          fontSize: '0.96rem',
                          color: 'var(--ink-strong)',
                          lineHeight: 1.22,
                        }}
                      >
                        {m.anchor.label}
                      </strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--quiet)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.anchor.thinker_name}
                      </div>
                    </div>
                    {hasProfile && (
                      <span className="oa-mono" style={fitBadgeStyle(Math.round(m.fitPct))}>
                        {Math.round(m.fitPct)}%
                      </span>
                    )}
                  </div>

                  {/* Row 2: Concise summary */}
                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--quiet)',
                      lineHeight: 1.44,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {m.anchor.school_of_thought}
                  </div>
                </button>
              );
            },
          })}

        {/* Governments Grid (Grouped by 8 Categories + Balanced 2-Row Cards) */}
        {tab === 'governments' && viewMode === 'list' &&
          renderGroupedSection({
            items: govRows,
            groupEnabled: govCategory === 'all' && sortMode === 'default' && !q,
            getGroupKey: (row) => row.catId,
            renderGroupHeader: (key, count) => {
              const cat = GOV_CATEGORY_MAP[key as GovCategoryId];
              return renderGroupDivider(
                <GovernmentCategoryBadge category={cat.id} size={24} iconSize={13} />,
                pickText(locale, cat.label_en, cat.label_it, GOV_CAT_PL[cat.id]),
                count,
                cat.color
              );
            },
            emptyTitle: L(locale, 'No forms of government match your filter', 'Nessuna forma di governo trovata', 'Brak pasujących form rządu'),
            onReset: () => { setQuery(''); setGovCategory('all'); },
            renderCard: (row) => {
              const meta = GOV_CATEGORY_MAP[row.catId];
              return (
                <button
                  key={row.g.id}
                  type="button"
                  onClick={() => setDetailItem({ kind: 'gov', data: row })}
                  className="oa-card oa-card-hover oa-atlas-card-btn"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <GovernmentCategoryBadge category={row.catId} size={42} iconSize={20} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          fontSize: '0.96rem',
                          color: 'var(--ink-strong)',
                          lineHeight: 1.22,
                        }}
                      >
                        {isIt ? row.g.name_it : row.g.name_en}
                      </strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--quiet)', marginTop: '2px' }}>
                        {isIt ? row.g.category_it : row.g.category_en}
                      </div>
                    </div>
                    {hasProfile && (
                      <span className="oa-mono" style={fitBadgeStyle(Math.round(row.fitPct))}>
                        {Math.round(row.fitPct)}%
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--quiet)',
                      lineHeight: 1.44,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {isIt ? row.g.summary_it : row.g.summary_en}
                  </div>
                </button>
              );
            },
          })}

        {/* Countries & Systems Grid */}
        {tab === 'countries' && viewMode === 'list' &&
          renderGroupedSection({
            items: sysRows,
            groupEnabled: era === 'all' && sortMode === 'default' && !q,
            getGroupKey: (row) => (row.s.era === 'historical' ? 'historical' : 'modern'),
            renderGroupHeader: (key, count) =>
              renderGroupDivider(
                null,
                key === 'historical'
                  ? isIt ? 'Sistemi storici' : 'Historical systems'
                  : isIt ? 'Paesi moderni' : 'Modern states',
                count,
                key === 'historical' ? '#6D4C7D' : '#2B5B84'
              ),
            emptyTitle: isIt ? 'Nessun paese trovato' : 'No systems match your filter',
            onReset: () => { setQuery(''); setEra('all'); },
            renderCard: (row) => {
              const isHist = row.s.era === 'historical';
              const eraColor = isHist ? '#6D4C7D' : '#2B5B84';
              return (
                <button
                  key={row.s.id}
                  type="button"
                  onClick={() => setDetailItem({ kind: 'sys', data: row })}
                  className="oa-card oa-card-hover oa-atlas-card-btn"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <MiniFlag id={row.s.id} colors={row.s.flag_colors} width={38} height={25} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.96rem', color: 'var(--ink-strong)', lineHeight: 1.22 }}>
                        {isIt ? row.s.name_it : row.s.name_en}
                      </strong>
                      <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                        {isHist ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Moderno' : 'Modern')}
                      </span>
                    </div>
                    {hasProfile && (
                      <span className="oa-mono" style={fitBadgeStyle(Math.round(row.fitPct))}>
                        {Math.round(row.fitPct)}%
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--quiet)',
                      lineHeight: 1.44,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {isIt ? row.s.system_it : row.s.system_en}
                  </div>
                </button>
              );
            },
          })}

        {/* Movements Grid */}
        {tab === 'movements' && viewMode === 'list' &&
          renderGroupedSection({
            items: movRows,
            groupEnabled: region === 'all' && sortMode === 'default' && !q,
            getGroupKey: (row) => row.m.region,
            renderGroupHeader: (key, count) => {
              const regColor = key === 'italia_eu' ? '#236B4E' : key === 'historical' ? '#9E3B3B' : '#A67C2D';
              const regTitle =
                key === 'italia_eu'
                  ? isIt ? 'Italia & Europa' : 'Italy & Europe'
                  : key === 'historical'
                  ? isIt ? 'Movimenti storici' : 'Historical movements'
                  : isIt ? 'Movimenti globali' : 'Global movements';
              return renderGroupDivider(null, regTitle, count, regColor);
            },
            emptyTitle: isIt ? 'Nessun movimento trovato' : 'No movements match your filter',
            onReset: () => { setQuery(''); setRegion('all'); },
            renderCard: (row) => {
              const regColor = row.m.region === 'italia_eu' ? '#236B4E' : row.m.region === 'historical' ? '#9E3B3B' : '#A67C2D';
              const regLabel = row.m.region === 'italia_eu' ? 'Italia / EU' : row.m.region === 'historical' ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Globale' : 'Global');
              return (
                <button
                  key={row.m.id}
                  type="button"
                  onClick={() => setDetailItem({ kind: 'mov', data: row })}
                  className="oa-card oa-card-hover oa-atlas-card-btn"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <MiniFlag id={row.m.id} colors={row.m.flag_colors} width={36} height={24} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          fontSize: '0.96rem',
                          color: 'var(--ink-strong)',
                          lineHeight: 1.22,
                        }}
                      >
                        {isIt ? row.m.name_it : row.m.name_en}
                      </strong>
                      <span className="oa-mono" style={{ fontSize: '0.67rem', color: isDark ? '#DCE7E0' : regColor, fontWeight: 600 }}>
                        {regLabel}
                      </span>
                    </div>
                    {hasProfile && (
                      <span className="oa-mono" style={fitBadgeStyle(Math.round(row.fitPct))}>
                        {Math.round(row.fitPct)}%
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--quiet)',
                      lineHeight: 1.44,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {isIt ? row.m.summary_it : row.m.summary_en}
                  </div>
                </button>
              );
            },
          })}

        {/* Values, Sub-Axes, Policy & Conflicts Tab */}
        {tab === 'values' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {L(locale, `${CORE_VALUES.length} Core Values`, `${CORE_VALUES.length} Valori Fondamentali`, `${CORE_VALUES.length} kluczowych wartości`)}
              </h2>
              <div className="oa-atlas-grid">
                {CORE_VALUES.map((cv) => {
                  const plCv = CORE_VALUE_PL[cv.id];
                  return (
                  <div key={cv.id} className="oa-card oa-card-hover" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                      <CoreValueBadge id={cv.id} size={34} />
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ color: 'var(--ink-strong)', fontSize: '0.95rem', display: 'block', lineHeight: 1.22 }}>
                          {pickText(locale, cv.name_en, cv.name_it, plCv?.name)}
                        </strong>
                        <div className="oa-mono" style={{ fontSize: '0.69rem', color: 'var(--quiet)', marginTop: '2px' }}>
                          {`${pickText(locale, cv.neg_label_en, cv.neg_label_it, plCv?.neg)} ↔ ${pickText(locale, cv.pos_label_en, cv.pos_label_it, plCv?.pos)}`}
                        </div>
                      </div>
                    </div>
                    <p className="oa-muted" style={{ margin: 0, fontSize: '0.83rem', lineHeight: 1.48 }}>
                      {pickText(locale, cv.desc_en, cv.desc_it)}
                    </p>
                  </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {L(locale, '12 Analytical Sub-Axes', '12 Sottocategorie Analitiche', '12 analitycznych pod-osi')}
              </h2>
              <div className="oa-atlas-grid">
                {SUB_AXES.map((sa) => {
                  const plSa = SUB_AXIS_PL[sa.id];
                  return (
                  <div key={sa.id} className="oa-card oa-card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <SubAxisBadge id={sa.id} color={sa.color} size={28} iconSize={15} />
                      <div style={{ minWidth: 0 }}>
                        <span className="oa-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.66rem', color: 'var(--quiet)' }}>
                          <DomainIcon domain={sa.domain} size={11} color="var(--quiet)" />
                          {sa.domain.replace('_', ' ').toUpperCase()}
                        </span>
                        <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.2, color: 'var(--ink-strong)' }}>
                          {pickText(locale, sa.name_en, sa.name_it, plSa?.name)}
                        </div>
                      </div>
                    </div>
                    <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>
                      {`${pickText(locale, sa.neg_pole_en, sa.neg_pole_it, plSa?.neg)} ↔ ${pickText(locale, sa.pos_pole_en, sa.pos_pole_it, plSa?.pos)}`}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {L(locale, '8 Policy Issues', '8 Temi di Policy', '8 zagadnień politycznych')}
              </h2>
              <div className="oa-grid-2">
                {POLICY_ISSUES.map((pi) => {
                  const plPi = POLICY_ISSUE_PL[pi.id];
                  return (
                  <div key={pi.id} className="oa-card oa-card-hover" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '18px' }}>
                    <PolicyBadge id={pi.id} color={pi.color} size={30} iconSize={16} />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', color: 'var(--ink-strong)' }}>{pickText(locale, pi.topic_en, pi.topic_it, plPi?.topic)}</strong>
                      <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '3px' }}>
                        {`${pickText(locale, pi.neg_stance_en, pi.neg_stance_it, plPi?.neg)} ↔ ${pickText(locale, pi.pos_stance_en, pi.pos_stance_it, plPi?.pos)}`}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {L(locale, `${CONFLICTS.length} Conflicts & Dilemmas`, `${CONFLICTS.length} Conflitti e Dilemmi`, `${CONFLICTS.length} konfliktów i dylematów`)}
              </h2>
              <div className="oa-atlas-grid">
                {CONFLICTS.map((cf) => (
                  <div key={cf.id} className="oa-card oa-card-hover" style={{ padding: '18px' }}>
                    <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                      {cf.category.toUpperCase()}
                    </span>
                    <div style={{ fontWeight: 700, margin: '2px 0', color: 'var(--ink-strong)', fontSize: '0.94rem' }}>
                      {isIt ? cf.title_it : cf.title_en}
                    </div>
                    <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                      {isIt ? `${cf.side_a_it} ↔ ${cf.side_b_it}` : `${cf.side_a_en} ↔ ${cf.side_b_en}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Detail Modal */}
      {detailItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(12, 18, 15, 0.56)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            className="oa-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '86vh',
              overflowY: 'auto',
              padding: '24px',
              borderRadius: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
              {detailItem.kind === 'anchor' && (
                <img
                  src={`${BASE_PATH}/portraits/${detailItem.data.anchor.anchor_id}.jpg`}
                  alt={detailItem.data.anchor.thinker_name}
                  width={72}
                  height={72}
                  style={{ width: '72px', height: '72px', borderRadius: '16px', objectFit: 'cover', objectPosition: 'top center', border: '1px solid var(--card-border)', flexShrink: 0 }}
                />
              )}
              {detailItem.kind === 'gov' && (
                <GovernmentCategoryBadge category={detailItem.data.catId} size={52} iconSize={26} />
              )}
              {(detailItem.kind === 'sys' || detailItem.kind === 'mov') && (
                <MiniFlag
                  id={detailItem.kind === 'sys' ? detailItem.data.s.id : detailItem.data.m.id}
                  colors={detailItem.kind === 'sys' ? detailItem.data.s.flag_colors : detailItem.data.m.flag_colors}
                  width={56}
                  height={36}
                />
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 className="oa-serif" style={{ margin: 0, fontSize: '22px', color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                  {detailItem.kind === 'anchor'
                    ? detailItem.data.anchor.label
                    : detailItem.kind === 'gov'
                    ? (isIt ? detailItem.data.g.name_it : detailItem.data.g.name_en)
                    : detailItem.kind === 'sys'
                    ? (isIt ? detailItem.data.s.name_it : detailItem.data.s.name_en)
                    : (isIt ? detailItem.data.m.name_it : detailItem.data.m.name_en)}
                </h2>
                <div style={{ fontSize: '0.88rem', color: 'var(--quiet)', marginTop: '4px' }}>
                  {detailItem.kind === 'anchor'
                    ? `${detailItem.data.anchor.thinker_name} · ${detailItem.data.anchor.thinker_role}`
                    : detailItem.kind === 'gov'
                    ? (isIt ? GOV_CATEGORY_MAP[detailItem.data.catId].label_it : GOV_CATEGORY_MAP[detailItem.data.catId].label_en)
                    : detailItem.kind === 'sys'
                    ? (isIt ? detailItem.data.s.system_it : detailItem.data.s.system_en)
                    : detailItem.data.m.region === 'italia_eu' ? 'Italia / EU' : detailItem.data.m.region === 'historical' ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Globale' : 'Global')}
                </div>
                {hasProfile && (
                  <div style={{ marginTop: '8px' }}>
                    <span className="oa-mono" style={fitBadgeStyle(Math.round(detailItem.data.fitPct))}>
                      {Math.round(detailItem.data.fitPct)}% {isIt ? 'affinità' : 'match'}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label={isIt ? 'Chiudi dettaglio' : 'Close details'}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '999px',
                  border: '1px solid var(--card-border)',
                  background: 'var(--card-soft)',
                  color: 'var(--ink-strong)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            {detailItem.kind === 'anchor' && (() => {
              const prevKey = detailItem.data.anchor.prevalence ?? 'established';
              const prev = PREVALENCE_LABEL[prevKey] ?? PREVALENCE_LABEL.established!;
              return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '12px 14px', borderRadius: '12px', background: 'var(--card-soft)', fontSize: '0.88rem' }}>
                  <div>
                    <span className="oa-mono" style={{ display: 'block', fontSize: '0.66rem', color: 'var(--quiet)', marginBottom: '3px' }}>
                      {isIt ? 'SCUOLA DI PENSIERO' : 'SCHOOL OF THOUGHT'}
                    </span>
                    <strong style={{ color: 'var(--ink-strong)' }}>{detailItem.data.anchor.school_of_thought}</strong>
                  </div>
                  <span
                    className="oa-mono"
                    style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: prev.bg,
                      color: isDark ? prev.fgDark : prev.fg,
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {L(locale, prev.en, prev.it, prev.pl)}
                  </span>
                </div>
                <div>
                  <span className="oa-mono" style={{ display: 'block', fontSize: '0.68rem', color: 'var(--quiet)', marginBottom: '6px' }}>
                    {isIt ? 'TESTI DI RIFERIMENTO' : 'PRIMARY TEXTS'}
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {detailItem.data.anchor.primary_texts.map((book) => (
                      <div key={book} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', color: 'var(--ink-strong)' }}>
                        <BookOpen size={14} color="var(--accent-em)" style={{ flexShrink: 0 }} aria-hidden="true" />
                        <span>{book}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              );
            })()}

            {detailItem.kind === 'gov' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p className="oa-muted" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.55 }}>
                  {isIt ? detailItem.data.g.summary_it : detailItem.data.g.summary_en}
                </p>
                <div style={{ background: 'var(--card-soft)', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '0.85rem' }}>
                  <div>
                    <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)', display: 'block' }}>{isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}</span>
                    <span style={{ color: 'var(--ink-strong)' }}>{isIt ? detailItem.data.g.institutions_it : detailItem.data.g.institutions_en}</span>
                  </div>
                  <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '8px' }}>
                    <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)', display: 'block' }}>{isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}</span>
                    <span style={{ color: 'var(--ink-strong)' }}>{isIt ? detailItem.data.g.checks_it : detailItem.data.g.checks_en}</span>
                  </div>
                  <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '8px' }}>
                    <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)', display: 'block' }}>{isIt ? 'ESEMPI' : 'EXAMPLES'}</span>
                    <span style={{ color: 'var(--quiet)' }}>{isIt ? detailItem.data.g.examples_it : detailItem.data.g.examples_en}</span>
                  </div>
                </div>
              </div>
            )}

            {detailItem.kind === 'sys' && (
              <div style={{ background: 'var(--card-soft)', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '0.86rem' }}>
                <div>
                  <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)', display: 'block' }}>{isIt ? 'ALLINEAMENTO' : 'ALIGNMENT'}</span>
                  <span style={{ color: 'var(--ink-strong)' }}>{isIt ? detailItem.data.s.alignment_it : detailItem.data.s.alignment_en}</span>
                </div>
                <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '8px' }}>
                  <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)', display: 'block' }}>{isIt ? 'ATTRITO' : 'FRICTION'}</span>
                  <span style={{ color: 'var(--quiet)' }}>{isIt ? detailItem.data.s.friction_it : detailItem.data.s.friction_en}</span>
                </div>
              </div>
            )}

            {detailItem.kind === 'mov' && (
              <p className="oa-muted" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.56 }}>
                {isIt ? detailItem.data.m.summary_it : detailItem.data.m.summary_en}
              </p>
            )}

            {/* 6-Axis Profile Signature */}
            {(() => {
              const vec: Partial<Record<AxisName, number>> =
                detailItem.kind === 'anchor'
                  ? detailItem.data.anchor.target_vector
                  : detailItem.kind === 'gov'
                  ? detailItem.data.g.vector
                  : detailItem.kind === 'sys'
                  ? detailItem.data.s.vector
                  : detailItem.data.m.vector;

              return (
                <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '14px' }}>
                  <span className="oa-mono" style={{ display: 'block', fontSize: '0.68rem', color: 'var(--quiet)', marginBottom: '10px', letterSpacing: '0.05em' }}>
                    {L(locale, '6-AXIS SIGNATURE', 'PROFILO SUI 6 ASSI', 'PROFIL 6 OSI')}
                  </span>
                  <div className="oa-grid-2" style={{ gap: '10px 16px' }}>
                    {AXES.map((ax) => {
                      const val = vec[ax.name] ?? 0;
                      const pct = Math.max(0, Math.min(100, 50 + val / 2));
                      const axColor = AXIS_COLORS[ax.name];
                      const axisName = L(locale, ax.name, AXIS_IT[ax.name].name, AXIS_PL[ax.name].name);
                      return (
                        <div key={ax.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--ink-strong)' }}>
                              <AxisIcon axis={ax.name} size={13} color={axColor} />
                              {axisName}
                            </span>
                            <span className="oa-mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--quiet)' }}>
                              {val > 0 ? `+${Math.round(val)}` : Math.round(val)}
                            </span>
                          </div>
                          <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.2)', position: 'relative', overflow: 'hidden' }}>
                            <div
                              style={{
                                position: 'absolute',
                                top: 0,
                                bottom: 0,
                                left: val >= 0 ? '50%' : `${pct}%`,
                                width: `${Math.abs(pct - 50)}%`,
                                background: axColor,
                                borderRadius: '999px',
                              }}
                            />
                            <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: 'var(--hair-strong)' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </Shell>
  );
}
