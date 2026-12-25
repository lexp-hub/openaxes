import { useEffect, useState } from 'react';
import { LayoutGrid, Network } from 'lucide-react';
import { AtlasWebNode, AtlasWebView } from '@/components/canvas/AtlasWebView';
import { MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import { DomainIcon, PolicyBadge, SubAxisBadge } from '@/components/icons/SubAxisIcon';
import { Shell } from '@/components/layout/Shell';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import coreValuesData from '@/data/values/core_values.json';
import conflictsData from '@/data/values/conflicts.json';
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
  SubAxisDef,
  classifyAnchorFamily,
} from '@/engine/math/projectionsExtended';
import { useOpenAxesStore } from '@/engine/state/store';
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

export default function AtlasPage() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  const status = useOpenAxesStore((s) => s.status);
  const positions = useOpenAxesStore((s) => s.positions);
  const doubt = useOpenAxesStore((s) => s.doubt);
  const hydrateCheckpoint = useOpenAxesStore((s) => s.hydrateCheckpoint);

  const [tab, setTab] = useState<AtlasTab>('ideologies');
  const [viewMode, setViewMode] = useState<'list' | 'web'>('list');
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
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

  const anchorRows = sortByFit(
    rankTheoreticalAnchors(positions, doubt, ANCHORS).map((m) => ({
      ...m,
      fitPct: m.confidenceScore,
    }))
  ).filter(
    (m) =>
      !q ||
      m.anchor.label.toLowerCase().includes(q) ||
      m.anchor.thinker_name.toLowerCase().includes(q) ||
      m.anchor.school_of_thought.toLowerCase().includes(q)
  );

  const govRows = sortByFit(
    GOVERNMENTS.map((g) => ({ g, ...computeVectorMatchPct(positions, doubt, g.vector) }))
  ).filter(
    (row) =>
      !q ||
      row.g.name_en.toLowerCase().includes(q) ||
      row.g.name_it.toLowerCase().includes(q) ||
      row.g.category_en.toLowerCase().includes(q) ||
      row.g.category_it.toLowerCase().includes(q)
  );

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

  const tabs: { key: AtlasTab; label: string; count: number }[] = [
    { key: 'ideologies', label: isIt ? 'Ideologie & Pensatori' : 'Ideologies & Thinkers', count: ANCHORS.length },
    { key: 'governments', label: isIt ? 'Forme di Governo' : 'Forms of Government', count: GOVERNMENTS.length },
    { key: 'countries', label: isIt ? 'Paesi & Sistemi' : 'Countries & Systems', count: SYSTEMS.length },
    { key: 'movements', label: isIt ? 'Movimenti' : 'Movements', count: MOVEMENTS.length },
    { key: 'values', label: isIt ? 'Valori, Policy & Conflitti' : 'Values, Policy & Conflicts', count: CORE_VALUES.length + SUB_AXES.length + POLICY_ISSUES.length + CONFLICTS.length },
  ];

  return (
    <Shell>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <h1 className="oa-serif" style={{ margin: '4px 0 6px', fontSize: 'clamp(30px, 4vw, 44px)' }}>
            {isIt ? 'Atlante ' : 'Universal '}
            <em>{isIt ? 'OpenAxes' : 'Atlas'}</em>
          </h1>
          <p className="oa-muted" style={{ margin: 0, maxWidth: '680px' }}>
            {hasProfile
              ? isIt
                ? 'Profilo attivo rilevato: ogni scheda mostra la percentuale di compatibilità calcolata sul tuo vettore dual-state.'
                : 'Active profile detected: every entry displays live compatibility against your dual-state vector.'
              : isIt
                ? 'Esplora ideologie, forme di governo, sistemi politici, movimenti e valori. Completa OpenAxes o OpenValues per vedere le tue percentuali di affinità.'
                : 'Browse ideologies, forms of government, political systems, movements, and values. Complete OpenAxes or OpenValues to see live compatibility scores.'}
          </p>
        </div>

        {/* Tabs */}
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
                {item.label} <span className="oa-mono" style={{ opacity: 0.72, fontSize: '11px' }}>{item.count}</span>
              </button>
            );
          })}
        </div>

        {/* Search + Sort Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isIt ? 'Cerca per nome, pensatore o categoria…' : 'Search by name, thinker, or category…'}
            style={{
              flex: '1 1 240px',
              minWidth: 0,
              padding: '10px 14px',
              borderRadius: '999px',
              border: '1px solid var(--hair-strong)',
              background: 'var(--surface)',
              color: 'var(--ink)',
              fontSize: '14px',
            }}
          />

          {hasProfile && tab !== 'values' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(
                [
                  ['default', isIt ? 'Ordine base' : 'Default'],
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
                    background: sortMode === modeKey ? '#1D4B3B' : 'var(--card-soft)',
                    color: sortMode === modeKey ? '#FFFFFF' : 'var(--ink)',
                    borderColor: sortMode === modeKey ? '#1D4B3B' : 'var(--card-border)',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {tab !== 'values' && (
            <div
              role="group"
              aria-label={isIt ? 'Modalità visualizzazione' : 'Display mode'}
              style={{
                display: 'inline-flex',
                gap: '2px',
                padding: '3px',
                borderRadius: '999px',
                background: 'var(--card-bg)',
                border: '1px solid var(--hair-strong)',
              }}
            >
              <button
                type="button"
                className="oa-lang-btn"
                data-active={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px' }}
              >
                <LayoutGrid size={12} aria-hidden="true" />
                {isIt ? 'Lista' : 'List'}
              </button>
              <button
                type="button"
                className="oa-lang-btn"
                data-active={viewMode === 'web'}
                onClick={() => setViewMode('web')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px' }}
              >
                <Network size={12} aria-hidden="true" />
                {isIt ? 'Rete' : 'Web view'}
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        {viewMode === 'web' && tab !== 'values' && (() => {
          const webNodes: AtlasWebNode[] =
            tab === 'ideologies'
              ? anchorRows.map((m) => {
                  const fam = SPECTRUM_FAMILIES.find((f) => f.id === classifyAnchorFamily(m.anchor)) ?? SPECTRUM_FAMILIES[2]!;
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
              ? govRows.map(({ g, fitPct }) => ({
                  id: g.id,
                  title: isIt ? g.name_it : g.name_en,
                  subtitle: isIt ? g.summary_it : g.summary_en,
                  familyLabel: isIt ? g.category_it : g.category_en,
                  familyColor: '#1D4B3B',
                  x: g.vector.Economy ?? 0,
                  y: g.vector.Sovereignty ?? 0,
                  fitPct: hasProfile ? fitPct : undefined,
                }))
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

        {tab === 'ideologies' && viewMode === 'list' && (
          <div className="oa-grid-2">
            {anchorRows.map((m) => (
              <div key={m.anchor.anchor_id} className="oa-card" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <img
                  src={`${BASE_PATH}/portraits/${m.anchor.anchor_id}.jpg`}
                  alt={m.anchor.thinker_name}
                  width={62}
                  height={62}
                  style={{ width: '62px', height: '62px', borderRadius: '14px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'baseline' }}>
                    <strong>{m.anchor.label}</strong>
                    {hasProfile && (
                      <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        {Math.round(m.fitPct)}%
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                    {m.anchor.thinker_name} · {m.anchor.thinker_role}
                  </div>
                  <div style={{ fontSize: '0.8rem', marginTop: '4px', color: 'var(--quiet)' }}>
                    {m.anchor.school_of_thought}
                  </div>
                  <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '6px' }}>
                    {m.anchor.primary_texts.join(' · ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'governments' && viewMode === 'list' && (
          <div className="oa-grid-2">
            {govRows.map(({ g, fitPct }) => (
              <div key={g.id} className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: '1.05rem' }}>{isIt ? g.name_it : g.name_en}</strong>
                  {hasProfile && (
                    <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                      {Math.round(fitPct)}%
                    </span>
                  )}
                </div>
                <span className="oa-pill" style={{ alignSelf: 'flex-start' }}>
                  {isIt ? g.category_it : g.category_en}
                </span>
                <p className="oa-muted" style={{ margin: '4px 0', fontSize: '0.88rem' }}>
                  {isIt ? g.summary_it : g.summary_en}
                </p>
                <div style={{ fontSize: '0.82rem' }}>
                  <strong>{isIt ? 'Istituzioni:' : 'Institutions:'}</strong> {isIt ? g.institutions_it : g.institutions_en}
                </div>
                <div style={{ fontSize: '0.82rem' }}>
                  <strong>{isIt ? 'Contrappesi:' : 'Checks:'}</strong> {isIt ? g.checks_it : g.checks_en}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--quiet)' }}>
                  <strong>{isIt ? 'Esempi:' : 'Examples:'}</strong> {isIt ? g.examples_it : g.examples_en}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'countries' && viewMode === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(
                [
                  ['all', isIt ? `Tutti (${SYSTEMS.length})` : `All (${SYSTEMS.length})`],
                  ['modern', isIt ? `Moderni (${SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern').length})` : `Modern (${SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern').length})`],
                  ['historical', isIt ? `Storici (${SYSTEMS.filter((s) => s.era === 'historical').length})` : `Historical (${SYSTEMS.filter((s) => s.era === 'historical').length})`],
                ] as const
              ).map(([eKey, lbl]) => (
                <button
                  key={eKey}
                  type="button"
                  className="oa-pill"
                  onClick={() => setEra(eKey)}
                  style={{
                    cursor: 'pointer',
                    fontWeight: era === eKey ? 700 : 400,
                    color: era === eKey ? 'var(--ink)' : 'var(--quiet)',
                    borderColor: era === eKey ? 'var(--ink)' : 'var(--hair)',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="oa-grid-2">
              {sysRows.map(({ s, fitPct }) => (
                <div key={s.id} className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <MiniFlag id={s.id} colors={s.flag_colors} width={28} height={18} />
                      <strong>{isIt ? s.name_it : s.name_en}</strong>
                    </div>
                    {hasProfile && (
                      <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        {Math.round(fitPct)}%
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                    {isIt ? s.system_it : s.system_en}
                  </div>
                  <div style={{ fontSize: '0.84rem', marginTop: '4px' }}>
                    <strong>{isIt ? 'Allineamento:' : 'Alignment:'}</strong> {isIt ? s.alignment_it : s.alignment_en}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                    <strong>{isIt ? 'Attrito:' : 'Friction:'}</strong> {isIt ? s.friction_it : s.friction_en}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'movements' && viewMode === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(
                [
                  ['all', isIt ? 'Tutti' : 'All'],
                  ['italia_eu', isIt ? 'Italia & Europa' : 'Italy & Europe'],
                  ['global', isIt ? 'Globale' : 'Global'],
                  ['historical', isIt ? 'Storici' : 'Historical'],
                ] as const
              ).map(([rKey, lbl]) => (
                <button
                  key={rKey}
                  type="button"
                  className="oa-pill"
                  onClick={() => setRegion(rKey)}
                  style={{
                    cursor: 'pointer',
                    fontWeight: region === rKey ? 700 : 400,
                    color: region === rKey ? 'var(--ink)' : 'var(--quiet)',
                    borderColor: region === rKey ? 'var(--ink)' : 'var(--hair)',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="oa-grid-2">
              {movRows.map(({ m, fitPct }) => (
                <div key={m.id} className="oa-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <MiniFlag id={m.id} colors={m.flag_colors} width={26} height={17} />
                      <strong>{isIt ? m.name_it : m.name_en}</strong>
                    </div>
                    {hasProfile && (
                      <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        {Math.round(fitPct)}%
                      </span>
                    )}
                  </div>
                  <p className="oa-muted" style={{ margin: '6px 0 0', fontSize: '0.86rem' }}>
                    {isIt ? m.summary_it : m.summary_en}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'values' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '26px' }}>
                {isIt ? `${CORE_VALUES.length} Valori Fondamentali` : `${CORE_VALUES.length} Core Values`}
              </h2>
              <div className="oa-grid-2">
                {CORE_VALUES.map((cv) => (
                  <div key={cv.id} className="oa-card" style={{ borderLeft: `4px solid ${cv.color}` }}>
                    <strong>{isIt ? cv.name_it : cv.name_en}</strong>
                    <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', margin: '3px 0 6px' }}>
                      {isIt ? `${cv.neg_label_it} ↔ ${cv.pos_label_it}` : `${cv.neg_label_en} ↔ ${cv.pos_label_en}`}
                    </div>
                    <p className="oa-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                      {isIt ? cv.desc_it : cv.desc_en}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '26px' }}>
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
              <h2 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '26px' }}>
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
              <h2 className="oa-serif" style={{ margin: '0 0 0.75rem', fontSize: '26px' }}>
                {isIt ? `${CONFLICTS.length} Conflitti e Dilemmi` : `${CONFLICTS.length} Conflicts & Dilemmas`}
              </h2>
              <div className="oa-grid-2">
                {CONFLICTS.map((cf) => (
                  <div key={cf.id} className="oa-card">
                    <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                      {cf.category.toUpperCase()}
                    </span>
                    <div style={{ fontWeight: 700, margin: '2px 0' }}>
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
