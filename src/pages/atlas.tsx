import { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  Flag,
  Landmark,
  LayoutGrid,
  Network,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { AtlasWebNode, AtlasWebView } from '@/components/canvas/AtlasWebView';
import { MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import {
  DomainIcon,
  GOV_CATEGORIES,
  GOV_CATEGORY_MAP,
  GovCategoryId,
  GovernmentCategoryBadge,
  GovernmentCategoryIcon,
  PolicyBadge,
  SpectrumIcon,
  SubAxisBadge,
  classifyGovernmentCategory,
} from '@/components/icons/SubAxisIcon';
import { Shell } from '@/components/layout/Shell';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import conflictsData from '@/data/values/conflicts.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import type { AxisName, TheoreticalAnchor } from '@/engine/dag/types';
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

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const SYSTEMS = systemsData as CountrySystem[];
const MOVEMENTS = movementsData as MovementEntry[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const CONFLICTS = conflictsData as ConflictDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

type AtlasTab = 'ideologies' | 'governments' | 'countries' | 'movements' | 'values';
type SortMode = 'default' | 'match' | 'opposite';

const PREVALENCE_LABEL: Record<string, { en: string; it: string; bg: string; fg: string }> = {
  mainstream: { en: 'Mainstream', it: 'Diffusa', bg: 'rgba(22, 163, 74, 0.14)', fg: '#15803D' },
  established: { en: 'Established', it: 'Consolidata', bg: 'rgba(37, 99, 235, 0.14)', fg: '#1D4ED8' },
  niche: { en: 'Niche', it: 'Nicchia', bg: 'rgba(180, 83, 9, 0.14)', fg: '#B45309' },
};

export default function AtlasPage() {
  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
  const isIt = locale === 'it';

  const status = useOpenAxesStore((s) => s.status);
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

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  const hasProfile = status !== 'idle';
  const q = query.trim().toLowerCase();

  const sortByFit = <T extends { fitPct: number }>(list: T[]): T[] => {
    if (!hasProfile || sortMode === 'default') return list;
    return [...list].sort((a, b) =>
      sortMode === 'match' ? b.fitPct - a.fitPct : a.fitPct - b.fitPct
    );
  };

  const allAnchorRanked = rankTheoreticalAnchors(positions, doubt, ANCHORS).map((m) => ({
    ...m,
    fitPct: m.confidenceScore,
    familyId: classifyAnchorFamily(m.anchor),
  }));

  const anchorRows = sortByFit(
    allAnchorRanked.filter((m) => spectrumFilter === 'all' || m.familyId === spectrumFilter)
  ).filter(
    (m) =>
      !q ||
      m.anchor.label.toLowerCase().includes(q) ||
      m.anchor.thinker_name.toLowerCase().includes(q) ||
      m.anchor.school_of_thought.toLowerCase().includes(q)
  );

  const allGovWithCat = GOVERNMENTS.map((g) => ({
    g,
    catId: classifyGovernmentCategory(g),
    ...computeVectorMatchPct(positions, doubt, g.vector),
  }));

  const govRows = sortByFit(
    allGovWithCat.filter((row) => govCategory === 'all' || row.catId === govCategory)
  ).filter((row) => {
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

  const sysRows = sortByFit(
    SYSTEMS.filter((s) => era === 'all' || (s.era ?? 'modern') === era).map((s) => ({
      s,
      ...computeVectorMatchPct(positions, doubt, s.vector),
    }))
  ).filter(
    (row) =>
      !q ||
      row.s.name_en.toLowerCase().includes(q) ||
      row.s.name_it.toLowerCase().includes(q) ||
      row.s.system_en.toLowerCase().includes(q) ||
      row.s.system_it.toLowerCase().includes(q)
  );

  const movRows = sortByFit(
    MOVEMENTS.filter((m) => region === 'all' || m.region === region).map((m) => ({
      m,
      ...computeVectorMatchPct(positions, doubt, m.vector),
    }))
  ).filter(
    (row) =>
      !q ||
      row.m.name_en.toLowerCase().includes(q) ||
      row.m.name_it.toLowerCase().includes(q) ||
      row.m.summary_en.toLowerCase().includes(q) ||
      row.m.summary_it.toLowerCase().includes(q)
  );

  const tabs: { key: AtlasTab; label: string; count: number; icon: React.ReactNode }[] = [
    { key: 'ideologies', label: isIt ? 'Ideologie & Pensatori' : 'Ideologies & Thinkers', count: ANCHORS.length, icon: <Users size={14} aria-hidden="true" /> },
    { key: 'governments', label: isIt ? 'Forme di Governo' : 'Forms of Government', count: GOVERNMENTS.length, icon: <Landmark size={14} aria-hidden="true" /> },
    { key: 'countries', label: isIt ? 'Paesi & Sistemi' : 'Countries & Systems', count: SYSTEMS.length, icon: <Flag size={14} aria-hidden="true" /> },
    { key: 'movements', label: isIt ? 'Movimenti' : 'Movements', count: MOVEMENTS.length, icon: <Sparkles size={14} aria-hidden="true" /> },
    { key: 'values', label: isIt ? 'Valori, Policy & Conflitti' : 'Values, Policy & Conflicts', count: CORE_VALUES.length + SUB_AXES.length + POLICY_ISSUES.length + CONFLICTS.length, icon: <BookOpen size={14} aria-hidden="true" /> },
  ];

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
      padding: '3px 9px',
      borderRadius: '999px',
      fontSize: '0.78rem',
      fontWeight: 700,
      flexShrink: 0,
    };
  };

  return (
    <Shell>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
        {/* Editorial Hero Header Banner */}
        <section
          style={{
            background: 'var(--dark-band)',
            color: '#FFFFFF',
            borderRadius: '22px',
            padding: 'clamp(22px, 4vw, 34px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle top spectrum accent ribbon */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              display: 'grid',
              gridTemplateColumns: 'repeat(8, 1fr)',
            }}
          >
            {GOV_CATEGORIES.map((c) => (
              <span key={c.id} style={{ background: c.color }} />
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span
              className="oa-mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(167, 243, 208, 0.14)',
                color: '#A7F3D0',
                border: '1px solid rgba(167, 243, 208, 0.25)',
              }}
            >
              <Compass size={12} aria-hidden="true" />
              {ANCHORS.length} {isIt ? 'pensatori' : 'thinkers'} · {GOVERNMENTS.length} {isIt ? 'governi' : 'governments'} · {SYSTEMS.length} {isIt ? 'stati' : 'states'} · {MOVEMENTS.length} {isIt ? 'movimenti' : 'movements'}
            </span>
            {hasProfile && (
              <span
                className="oa-mono"
                style={{
                  fontSize: '11px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'rgba(22, 163, 74, 0.28)',
                  color: '#DCFCE7',
                  border: '1px solid rgba(134, 239, 172, 0.35)',
                }}
              >
                {isIt ? 'Profilo attivo collegato' : 'Live profile linked'}
              </span>
            )}
          </div>

          <div>
            <h1 className="oa-serif" style={{ margin: '0 0 6px', fontSize: 'clamp(30px, 4.5vw, 44px)', color: '#FFFFFF' }}>
              {isIt ? 'Atlante ' : 'Universal '}
              <em style={{ color: '#A7F3D0' }}>{isIt ? 'OpenAxes' : 'Atlas'}</em>
            </h1>
            <p style={{ margin: 0, maxWidth: '680px', color: '#DCE7E0', fontSize: '0.96rem', lineHeight: 1.55 }}>
              {hasProfile
                ? isIt
                  ? 'Ogni scheda mostra la compatibilità in tempo reale calcolata sul tuo vettore dual-state.'
                  : 'Every entry displays live compatibility calculated against your dual-state vector.'
                : isIt
                  ? 'Esplora ideologie, forme di governo categorizzate, sistemi politici, movimenti e valori. Completa OpenAxes o OpenValues per vedere le affinità.'
                  : 'Explore ideologies, categorized forms of government, political systems, movements, and values. Complete OpenAxes or OpenValues to see live scores.'}
            </p>
          </div>

          {/* Integrated Search + View Toggle */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '520px', minWidth: 0 }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: isDark ? '#A7BDB0' : '#55655C',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isIt ? 'Cerca per nome, pensatore o categoria…' : 'Search by name, thinker, or category…'}
                style={{
                  width: '100%',
                  padding: '11px 16px 11px 40px',
                  borderRadius: '999px',
                  border: isDark ? '1px solid rgba(167, 243, 208, 0.3)' : '1px solid rgba(255, 255, 255, 0.45)',
                  background: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
                  color: isDark ? '#F3F7F4' : '#17221D',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            {tab !== 'values' && (
              <div
                role="group"
                aria-label={isIt ? 'Modalità visualizzazione' : 'Display mode'}
                style={{
                  display: 'inline-flex',
                  gap: '2px',
                  padding: '3px',
                  borderRadius: '999px',
                  background: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: viewMode === 'list' ? '#FFFFFF' : 'transparent',
                    color: viewMode === 'list' ? '#17221D' : '#E2ECE6',
                  }}
                >
                  <LayoutGrid size={13} aria-hidden="true" />
                  {isIt ? 'Lista' : 'List'}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('web')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: viewMode === 'web' ? '#FFFFFF' : 'transparent',
                    color: viewMode === 'web' ? '#17221D' : '#E2ECE6',
                  }}
                >
                  <Network size={13} aria-hidden="true" />
                  {isIt ? 'Rete' : 'Web view'}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Primary Tabs + Sort Strip */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {tabs.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className="oa-btn"
                  style={{
                    padding: '8px 14px',
                    fontSize: '13px',
                    background: active ? '#1D4B3B' : 'var(--card-bg)',
                    color: active ? '#FFFFFF' : 'var(--ink-strong)',
                    borderColor: active ? '#1D4B3B' : 'var(--card-border)',
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <span className="oa-mono" style={{ opacity: 0.72, fontSize: '11px' }}>{item.count}</span>
                </button>
              );
            })}
          </div>

          {hasProfile && tab !== 'values' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <span className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)' }}>
                {isIt ? 'Ordina:' : 'Sort:'}
              </span>
              {(
                [
                  ['default', isIt ? 'Base' : 'Default'],
                  ['match', isIt ? 'Più affini' : 'Best match'],
                  ['opposite', isIt ? 'Più lontani' : 'Opposites'],
                ] as [SortMode, string][]
              ).map(([modeKey, lbl]) => (
                <button
                  key={modeKey}
                  type="button"
                  className="oa-pill"
                  onClick={() => setSortMode(modeKey)}
                  style={{
                    cursor: 'pointer',
                    fontWeight: sortMode === modeKey ? 700 : 500,
                    background: sortMode === modeKey ? '#1D4B3B' : 'var(--card-bg)',
                    color: sortMode === modeKey ? '#FFFFFF' : 'var(--ink)',
                    borderColor: sortMode === modeKey ? '#1D4B3B' : 'var(--card-border)',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Spectrum Family Filter Strip (Ideologies tab) */}
        {tab === 'ideologies' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            <button
              type="button"
              onClick={() => setSpectrumFilter('all')}
              className="oa-pill"
              style={{
                cursor: 'pointer',
                background: spectrumFilter === 'all' ? '#1D4B3B' : 'var(--card-bg)',
                color: spectrumFilter === 'all' ? '#FFFFFF' : 'var(--ink-strong)',
                borderColor: spectrumFilter === 'all' ? '#1D4B3B' : 'var(--card-border)',
                fontWeight: spectrumFilter === 'all' ? 700 : 500,
                padding: '6px 12px',
              }}
            >
              {isIt ? 'Tutte' : 'All'} <span className="oa-mono" style={{ opacity: 0.72, marginLeft: '4px' }}>{ANCHORS.length}</span>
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
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: active ? fam.color : 'var(--card-bg)',
                    color: active ? '#FFFFFF' : 'var(--ink-strong)',
                    borderColor: active ? fam.color : 'var(--card-border)',
                    fontWeight: active ? 700 : 500,
                    padding: '6px 12px',
                  }}
                >
                  <SpectrumIcon id={fam.id} size={13} color={active ? '#FFFFFF' : fam.color} />
                  <span>{isIt ? fam.title_it : fam.title_en}</span>
                  <span className="oa-mono" style={{ opacity: 0.75, fontSize: '10.5px' }}>{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Government Category Filter Strip (Governments tab) */}
        {tab === 'governments' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            <button
              type="button"
              onClick={() => setGovCategory('all')}
              className="oa-pill"
              style={{
                cursor: 'pointer',
                background: govCategory === 'all' ? '#1D4B3B' : 'var(--card-bg)',
                color: govCategory === 'all' ? '#FFFFFF' : 'var(--ink-strong)',
                borderColor: govCategory === 'all' ? '#1D4B3B' : 'var(--card-border)',
                fontWeight: govCategory === 'all' ? 700 : 500,
                padding: '6px 12px',
              }}
            >
              {isIt ? 'Tutte' : 'All'} <span className="oa-mono" style={{ opacity: 0.72, marginLeft: '4px' }}>{GOVERNMENTS.length}</span>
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
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: active ? cat.color : 'var(--card-bg)',
                    color: active ? '#FFFFFF' : 'var(--ink-strong)',
                    borderColor: active ? cat.color : 'var(--card-border)',
                    fontWeight: active ? 700 : 500,
                    padding: '6px 12px',
                  }}
                >
                  <GovernmentCategoryIcon category={cat.id} size={13} color={active ? '#FFFFFF' : cat.color} />
                  <span>{isIt ? cat.label_it : cat.label_en}</span>
                  <span className="oa-mono" style={{ opacity: 0.75, fontSize: '10.5px' }}>{count}</span>
                </button>
              );
            })}
          </div>
        )}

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

        {/* Ideologies List */}
        {tab === 'ideologies' && viewMode === 'list' && (
          anchorRows.length === 0 ? (
            <div className="oa-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              <strong style={{ display: 'block', marginBottom: '8px' }}>
                {isIt ? 'Nessun pensatore trovato' : 'No thinkers match your filter'}
              </strong>
              <button type="button" className="oa-btn oa-btn-secondary" onClick={() => { setQuery(''); setSpectrumFilter('all'); }}>
                {isIt ? 'Mostra tutti' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="oa-grid-2">
              {anchorRows.map((m) => {
                const fam = SPECTRUM_FAMILIES.find((f) => f.id === m.familyId) ?? SPECTRUM_FAMILIES[2]!;
                const prevKey = m.anchor.prevalence ?? 'established';
                const prev = PREVALENCE_LABEL[prevKey] ?? PREVALENCE_LABEL.established!;
                return (
                  <div
                    key={m.anchor.anchor_id}
                    className="oa-card oa-card-hover"
                    style={{
                      display: 'flex',
                      gap: '14px',
                      alignItems: 'flex-start',
                      borderLeft: `4px solid ${fam.color}`,
                    }}
                  >
                    <img
                      src={`${BASE_PATH}/portraits/${m.anchor.anchor_id}.jpg`}
                      alt={m.anchor.thinker_name}
                      width={66}
                      height={66}
                      style={{
                        width: '66px',
                        height: '66px',
                        borderRadius: '14px',
                        objectFit: 'cover',
                        objectPosition: 'top center',
                        flexShrink: 0,
                        border: '1px solid var(--card-border)',
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'flex-start' }}>
                        <strong style={{ fontSize: '1rem', color: 'var(--ink-strong)', lineHeight: 1.25 }}>{m.anchor.label}</strong>
                        {hasProfile && (
                          <span className="oa-mono" style={fitBadgeStyle(Math.round(m.fitPct))}>
                            {Math.round(m.fitPct)}%
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                        {m.anchor.thinker_name} · {m.anchor.thinker_role}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center', marginTop: '2px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: 'var(--card-soft)',
                            border: `1px solid ${fam.color}44`,
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            color: 'var(--ink-strong)',
                          }}
                        >
                          <SpectrumIcon id={fam.id} size={11} color={fam.color} />
                          {isIt ? fam.title_it : fam.title_en}
                        </span>
                        <span
                          className="oa-mono"
                          style={{
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: prev.bg,
                            color: isDark ? '#F3F7F4' : prev.fg,
                            fontSize: '0.66rem',
                            fontWeight: 600,
                          }}
                        >
                          {isIt ? prev.it : prev.en}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.79rem', color: 'var(--quiet)', marginTop: '2px' }}>
                        {m.anchor.school_of_thought}
                      </div>
                      <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginTop: '3px', paddingTop: '5px', borderTop: '1px solid var(--hair)' }}>
                        {m.anchor.primary_texts.join(' · ')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Governments List (Categorized Icons + Structured Metadata) */}
        {tab === 'governments' && viewMode === 'list' && (
          govRows.length === 0 ? (
            <div className="oa-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              <strong style={{ display: 'block', marginBottom: '8px' }}>
                {isIt ? 'Nessuna forma di governo trovata' : 'No forms of government match your filter'}
              </strong>
              <button type="button" className="oa-btn oa-btn-secondary" onClick={() => { setQuery(''); setGovCategory('all'); }}>
                {isIt ? 'Mostra tutte' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="oa-grid-2">
              {govRows.map(({ g, catId, fitPct }) => {
                const meta = GOV_CATEGORY_MAP[catId];
                const rawSub = isIt ? g.category_it : g.category_en;
                return (
                  <article
                    key={g.id}
                    className="oa-card oa-card-hover"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      borderTop: `3px solid ${meta.color}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <GovernmentCategoryBadge category={catId} size={38} iconSize={19} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'flex-start' }}>
                          <strong style={{ fontSize: '1.06rem', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                            {isIt ? g.name_it : g.name_en}
                          </strong>
                          {hasProfile && (
                            <span className="oa-mono" style={fitBadgeStyle(Math.round(fitPct))}>
                              {Math.round(fitPct)}%
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px', alignItems: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: `${meta.color}18`,
                              color: isDark ? '#F3F7F4' : meta.color,
                              border: `1px solid ${meta.color}44`,
                            }}
                          >
                            {isIt ? meta.label_it : meta.label_en}
                          </span>
                          <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                            {rawSub}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="oa-muted" style={{ margin: 0, fontSize: '0.89rem', lineHeight: 1.5 }}>
                      {isIt ? g.summary_it : g.summary_en}
                    </p>

                    <div
                      style={{
                        background: 'var(--card-soft)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '12px',
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '7px',
                        fontSize: '0.82rem',
                        marginTop: 'auto',
                      }}
                    >
                      <div>
                        <span className="oa-mono" style={{ fontSize: '0.66rem', color: 'var(--quiet)', display: 'block', letterSpacing: '0.04em' }}>
                          {isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}
                        </span>
                        <span style={{ color: 'var(--ink-strong)' }}>{isIt ? g.institutions_it : g.institutions_en}</span>
                      </div>
                      <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '6px' }}>
                        <span className="oa-mono" style={{ fontSize: '0.66rem', color: 'var(--quiet)', display: 'block', letterSpacing: '0.04em' }}>
                          {isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}
                        </span>
                        <span style={{ color: 'var(--ink-strong)' }}>{isIt ? g.checks_it : g.checks_en}</span>
                      </div>
                      <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '6px' }}>
                        <span className="oa-mono" style={{ fontSize: '0.66rem', color: 'var(--quiet)', display: 'block', letterSpacing: '0.04em' }}>
                          {isIt ? 'ESEMPI' : 'EXAMPLES'}
                        </span>
                        <span style={{ color: 'var(--quiet)' }}>{isIt ? g.examples_it : g.examples_en}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        )}

        {/* Countries & Systems List */}
        {tab === 'countries' && viewMode === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
              {(
                [
                  ['all', isIt ? `Tutti (${SYSTEMS.length})` : `All (${SYSTEMS.length})`],
                  ['modern', isIt ? `Moderni (${SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern').length})` : `Modern (${SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern').length})`],
                  ['historical', isIt ? `Storici (${SYSTEMS.filter((s) => s.era === 'historical').length})` : `Historical (${SYSTEMS.filter((s) => s.era === 'historical').length})`],
                ] as const
              ).map(([eKey, lbl]) => {
                const active = era === eKey;
                return (
                  <button
                    key={eKey}
                    type="button"
                    className="oa-pill"
                    onClick={() => setEra(eKey)}
                    style={{
                      cursor: 'pointer',
                      fontWeight: active ? 700 : 500,
                      background: active ? '#1D4B3B' : 'var(--card-bg)',
                      color: active ? '#FFFFFF' : 'var(--ink-strong)',
                      borderColor: active ? '#1D4B3B' : 'var(--card-border)',
                      padding: '6px 12px',
                    }}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
            <div className="oa-grid-2">
              {sysRows.map(({ s, fitPct }) => {
                const isHist = s.era === 'historical';
                return (
                  <div
                    key={s.id}
                    className="oa-card oa-card-hover"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      borderTop: `3px solid ${isHist ? '#6D4C7D' : '#2B5B84'}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <MiniFlag id={s.id} colors={s.flag_colors} width={30} height={20} />
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: 'block', color: 'var(--ink-strong)', lineHeight: 1.2 }}>{isIt ? s.name_it : s.name_en}</strong>
                          <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                            {isHist ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Moderno' : 'Modern')}
                          </span>
                        </div>
                      </div>
                      {hasProfile && (
                        <span className="oa-mono" style={fitBadgeStyle(Math.round(fitPct))}>
                          {Math.round(fitPct)}%
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--quiet)' }}>
                      {isIt ? s.system_it : s.system_en}
                    </div>
                    <div style={{ background: 'var(--card-soft)', border: '1px solid var(--card-border)', borderRadius: '10px', padding: '9px 11px', display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.82rem', marginTop: 'auto' }}>
                      <div>
                        <strong style={{ color: 'var(--ink-strong)' }}>{isIt ? 'Allineamento:' : 'Alignment:'}</strong>{' '}
                        <span style={{ color: 'var(--ink)' }}>{isIt ? s.alignment_it : s.alignment_en}</span>
                      </div>
                      <div style={{ borderTop: '1px solid var(--hair)', paddingTop: '5px', color: 'var(--quiet)' }}>
                        <strong>{isIt ? 'Attrito:' : 'Friction:'}</strong> {isIt ? s.friction_it : s.friction_en}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Movements List */}
        {tab === 'movements' && viewMode === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
              {(
                [
                  ['all', isIt ? `Tutti (${MOVEMENTS.length})` : `All (${MOVEMENTS.length})`],
                  ['italia_eu', isIt ? `Italia & Europa (${MOVEMENTS.filter((m) => m.region === 'italia_eu').length})` : `Italy & Europe (${MOVEMENTS.filter((m) => m.region === 'italia_eu').length})`],
                  ['global', isIt ? `Globale (${MOVEMENTS.filter((m) => m.region === 'global').length})` : `Global (${MOVEMENTS.filter((m) => m.region === 'global').length})`],
                  ['historical', isIt ? `Storici (${MOVEMENTS.filter((m) => m.region === 'historical').length})` : `Historical (${MOVEMENTS.filter((m) => m.region === 'historical').length})`],
                ] as const
              ).map(([rKey, lbl]) => {
                const active = region === rKey;
                return (
                  <button
                    key={rKey}
                    type="button"
                    className="oa-pill"
                    onClick={() => setRegion(rKey)}
                    style={{
                      cursor: 'pointer',
                      fontWeight: active ? 700 : 500,
                      background: active ? '#1D4B3B' : 'var(--card-bg)',
                      color: active ? '#FFFFFF' : 'var(--ink-strong)',
                      borderColor: active ? '#1D4B3B' : 'var(--card-border)',
                      padding: '6px 12px',
                    }}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
            <div className="oa-grid-2">
              {movRows.map(({ m, fitPct }) => {
                const regColor = m.region === 'italia_eu' ? '#236B4E' : m.region === 'historical' ? '#9E3B3B' : '#A67C2D';
                const regLabel = m.region === 'italia_eu' ? 'Italia / EU' : m.region === 'historical' ? (isIt ? 'Storico' : 'Historical') : (isIt ? 'Globale' : 'Global');
                return (
                  <div key={m.id} className="oa-card oa-card-hover" style={{ borderLeft: `4px solid ${regColor}`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <MiniFlag id={m.id} colors={m.flag_colors} width={28} height={18} />
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: 'block', color: 'var(--ink-strong)', lineHeight: 1.2 }}>{isIt ? m.name_it : m.name_en}</strong>
                          <span className="oa-mono" style={{ fontSize: '0.67rem', color: isDark ? '#DCE7E0' : regColor, fontWeight: 600 }}>
                            {regLabel}
                          </span>
                        </div>
                      </div>
                      {hasProfile && (
                        <span className="oa-mono" style={fitBadgeStyle(Math.round(fitPct))}>
                          {Math.round(fitPct)}%
                        </span>
                      )}
                    </div>
                    <p className="oa-muted" style={{ margin: 0, fontSize: '0.87rem', lineHeight: 1.5 }}>
                      {isIt ? m.summary_it : m.summary_en}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Values, Sub-Axes, Policy & Conflicts Tab */}
        {tab === 'values' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {isIt ? `${CORE_VALUES.length} Valori Fondamentali` : `${CORE_VALUES.length} Core Values`}
              </h2>
              <div className="oa-grid-2">
                {CORE_VALUES.map((cv) => (
                  <div key={cv.id} className="oa-card oa-card-hover" style={{ borderLeft: `4px solid ${cv.color}` }}>
                    <strong style={{ color: 'var(--ink-strong)' }}>{isIt ? cv.name_it : cv.name_en}</strong>
                    <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', margin: '3px 0 6px' }}>
                      {isIt ? `${cv.neg_label_it} ↔ ${cv.pos_label_it}` : `${cv.neg_label_en} ↔ ${cv.pos_label_en}`}
                    </div>
                    <p className="oa-muted" style={{ margin: 0, fontSize: '0.85rem', lineHeight: 1.5 }}>
                      {isIt ? cv.desc_it : cv.desc_en}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {isIt ? '12 Sottocategorie Analitiche' : '12 Analytical Sub-Axes'}
              </h2>
              <div className="oa-grid-3">
                {SUB_AXES.map((sa) => (
                  <div key={sa.id} className="oa-card oa-card-hover" style={{ borderTop: `3px solid ${sa.color}`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <SubAxisBadge id={sa.id} color={sa.color} size={28} iconSize={15} />
                      <div style={{ minWidth: 0 }}>
                        <span className="oa-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.66rem', color: 'var(--quiet)' }}>
                          <DomainIcon domain={sa.domain} size={11} color="var(--quiet)" />
                          {sa.domain.replace('_', ' ').toUpperCase()}
                        </span>
                        <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.2, color: 'var(--ink-strong)' }}>
                          {isIt ? sa.name_it : sa.name_en}
                        </div>
                      </div>
                    </div>
                    <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>
                      {isIt ? `${sa.neg_pole_it} ↔ ${sa.pos_pole_it}` : `${sa.neg_pole_en} ↔ ${sa.pos_pole_en}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {isIt ? '8 Temi di Policy' : '8 Policy Issues'}
              </h2>
              <div className="oa-grid-2">
                {POLICY_ISSUES.map((pi) => (
                  <div key={pi.id} className="oa-card oa-card-hover" style={{ borderLeft: `4px solid ${pi.color}`, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <PolicyBadge id={pi.id} color={pi.color} size={30} iconSize={16} />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', color: 'var(--ink-strong)' }}>{isIt ? pi.topic_it : pi.topic_en}</strong>
                      <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '3px' }}>
                        {isIt ? `${pi.neg_stance_it} ↔ ${pi.pos_stance_it}` : `${pi.neg_stance_en} ↔ ${pi.pos_stance_en}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.85rem', fontSize: '26px', color: 'var(--ink-strong)' }}>
                {isIt ? `${CONFLICTS.length} Conflitti e Dilemmi` : `${CONFLICTS.length} Conflicts & Dilemmas`}
              </h2>
              <div className="oa-grid-2">
                {CONFLICTS.map((cf) => (
                  <div key={cf.id} className="oa-card oa-card-hover" style={{ borderLeft: '4px solid var(--accent-em)' }}>
                    <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                      {cf.category.toUpperCase()}
                    </span>
                    <div style={{ fontWeight: 700, margin: '2px 0', color: 'var(--ink-strong)' }}>
                      {isIt ? cf.title_it : cf.title_en}
                    </div>
                    <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>
                      {isIt ? `${cf.side_a_it} ↔ ${cf.side_b_it}` : `${cf.side_a_en} ↔ ${cf.side_b_en}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
