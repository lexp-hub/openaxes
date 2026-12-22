import { useState } from 'react';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import conflictsData from '@/data/values/conflicts.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import {
  AnchorMatch,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import {
  ConflictCategory,
  ConflictDef,
  ConflictSide,
  CoreValueDef,
  FormOfGovernment,
  MovementVectorRef,
  PolicyIssueDef,
  SubAxisDef,
  SubAxisDomain,
  SystemVectorRef,
  buildIdealCabinet,
  computeConflictStances,
  computeCoreValues,
  computeDimensionalLeaders,
  computeDimensionalMovements,
  computeDimensionalStates,
  computeFarthestOpposites,
  computeIdentityEmblems,
  computePolicyIssues,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { IdentityEmblemBadge, MiniFlag } from './IdentityEmblemBadge';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const MOVEMENTS = movementsData as MovementVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const CONFLICTS = conflictsData as ConflictDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const TILE_COLORS = [
  '#B91C1C', '#374151', '#B45309', '#1D4ED8', '#047857', '#7E22CE',
  '#BE185D', '#0F766E', '#4338CA', '#334155', '#DB2777', '#0D9488',
  '#D97706', '#DC2626', '#6D28D9', '#0284C7', '#15803D', '#9A3412',
  '#1E40AF', '#7C2D12', '#4D7C0F', '#9F1239', '#0E7490', '#475569',
  '#6B21A8', '#A16207', '#1D4B3B', '#B91C1C', '#0369A1', '#3F6212',
];

const DOMAIN_META: Record<SubAxisDomain, { en: string; it: string }> = {
  governance: { en: 'Governance & Power', it: 'Governance e Potere' },
  economy: { en: 'Economy & Property', it: 'Economia e Proprietà' },
  society: { en: 'Society & Justice', it: 'Società e Giustizia' },
  future_planet: { en: 'Future & Planet', it: 'Futuro e Pianeta' },
};

const DOMAINS: SubAxisDomain[] = ['governance', 'economy', 'society', 'future_planet'];

interface FullDossierPanelProps {
  positions: Float64Array;
  doubt: Float64Array;
  responses: readonly ResponseRecord[];
  rankedAnchors: AnchorMatch[];
  conflictOverrides?: Record<string, ConflictSide>;
  onSetConflictOverride?: (id: string, side: ConflictSide | null) => void;
}

export function FullDossierPanel({
  positions,
  doubt,
  responses,
  conflictOverrides = {},
  onSetConflictOverride,
}: FullDossierPanelProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const [conflictTab, setConflictTab] = useState<ConflictCategory>('personal');

  const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
  const topGov = rankedGovs[0];
  const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
  const subAxes = computeSubAxes(positions, doubt, responses, SUB_AXES);
  const issues = computePolicyIssues(positions, doubt, POLICY_ISSUES);
  const conflicts = computeConflictStances(positions, doubt, CONFLICTS, conflictOverrides);
  const leaders = computeDimensionalLeaders(positions, doubt, ANCHORS);
  const dimStates = computeDimensionalStates(positions, doubt, SYSTEMS);
  const dimMovs = computeDimensionalMovements(positions, doubt, MOVEMENTS);
  const emblems = computeIdentityEmblems(positions);
  const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
  const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);

  const visibleConflicts = conflicts.filter((c) => c.def.category === conflictTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* 1. Circular Identity Emblems */}
      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
          {isIt ? '— EMBLEMI IDENTITARI' : '— IDENTITY EMBLEMS'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1.1rem', fontSize: '28px', color: '#111827' }}>
          {isIt ? `I Tuoi ${emblems.length} Emblemi` : `Your ${emblems.length} Identity Emblems`}
        </h2>
        <div
          className="oa-mobile-2col"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
            gap: '20px',
            justifyItems: 'center',
          }}
        >
          {emblems.map((em) => (
            <IdentityEmblemBadge key={em.id} emblem={em} locale={locale} />
          ))}
        </div>
      </section>

      {/* 2. Interactive Conflicts & Personal Stances (Pro A / Neutral / Pro B) */}
      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '1rem',
          }}
        >
          <div>
            <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
              {isIt ? '— CONFLITTI & DILEMMI' : '— CONFLICTS & DILEMMAS'}
            </span>
            <h2 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '28px', color: '#111827' }}>
              {isIt ? 'Conflitti e Posizioni Personali' : 'Conflicts & Personal Stances'}
            </h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {(
              [
                ['personal', isIt ? 'Personali' : 'Personal'],
                ['modern', isIt ? 'Moderni' : 'Modern'],
                ['historical', isIt ? 'Storici' : 'Historical'],
              ] as [ConflictCategory, string][]
            ).map(([cat, lbl]) => {
              const active = conflictTab === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setConflictTab(cat)}
                  className="oa-btn"
                  style={{
                    padding: '6px 14px',
                    fontSize: '13px',
                    background: active ? '#1D4B3B' : 'transparent',
                    color: active ? '#FFFFFF' : '#1F2937',
                    borderColor: active ? '#1D4B3B' : 'var(--hair-strong)',
                  }}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>

        <p className="oa-muted" style={{ margin: '0 0 1rem', fontSize: '0.88rem' }}>
          {isIt
            ? 'Ogni posizione è stimata dal tuo profilo con la relativa percentuale. Puoi cliccare Pro A, Neutrale o Pro B per personalizzare la tua scelta anche nel poster esportabile.'
            : 'Each stance is projected from your profile with a confidence percentage. Toggle Pro A, Neutral, or Pro B to override any stance directly on your exported poster.'}
        </p>

        <div className="oa-grid-2" style={{ gap: '12px' }}>
          {visibleConflicts.map((cr) => {
            const sideColor =
              cr.side === 'neutral'
                ? '#6B7280'
                : cr.side === 'A'
                ? cr.def.side_a_color
                : cr.def.side_b_color;
            const sideLabel =
              cr.side === 'neutral'
                ? (isIt ? 'Neutrale' : 'Neutral')
                : cr.side === 'A'
                ? (isIt ? cr.def.side_a_it : cr.def.side_a_en)
                : (isIt ? cr.def.side_b_it : cr.def.side_b_en);

            return (
              <div
                key={cr.def.id}
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: '14px',
                  background: '#F6F7F5',
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                  <strong style={{ fontSize: '0.92rem', color: '#111827' }}>
                    {isIt ? cr.def.title_it : cr.def.title_en}
                  </strong>
                  <span className="oa-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: sideColor }}>
                    {sideLabel} · {cr.pct}%
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ height: '6px', borderRadius: '999px', background: '#E5E7EB', overflow: 'hidden', position: 'relative' }}>
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: cr.side === 'neutral' ? '40%' : 0,
                      width: cr.side === 'neutral' ? '20%' : `${cr.pct}%`,
                      background: sideColor,
                      borderRadius: '999px',
                    }}
                  />
                </div>

                {/* Interactive Pro A / Neutral / Pro B controls */}
                {onSetConflictOverride && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                    {(
                      [
                        ['A', isIt ? cr.def.side_a_it : cr.def.side_a_en, cr.def.side_a_color],
                        ['neutral', isIt ? 'Neutrale' : 'Neutral', '#6B7280'],
                        ['B', isIt ? cr.def.side_b_it : cr.def.side_b_en, cr.def.side_b_color],
                      ] as [ConflictSide, string, string][]
                    ).map(([sKey, sLbl, sCol]) => {
                      const active = cr.side === sKey;
                      return (
                        <button
                          key={sKey}
                          type="button"
                          onClick={() => onSetConflictOverride(cr.def.id, sKey)}
                          style={{
                            flex: '1 1 auto',
                            padding: '5px 8px',
                            borderRadius: '8px',
                            fontSize: '0.72rem',
                            fontWeight: active ? 700 : 500,
                            border: `1px solid ${active ? sCol : '#D1D5DB'}`,
                            background: active ? sCol : '#FFFFFF',
                            color: active ? '#FFFFFF' : '#374151',
                          }}
                        >
                          {sLbl}
                        </button>
                      );
                    })}
                    {cr.isUserOverride && (
                      <button
                        type="button"
                        onClick={() => onSetConflictOverride(cr.def.id, null)}
                        className="oa-mono"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#6B7280',
                          fontSize: '0.68rem',
                          padding: '2px 4px',
                        }}
                        title={isIt ? 'Ripristina stima automatica' : 'Reset to projected stance'}
                      >
                        ↺
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Modern & Historical States + 5 Leaders & Movements */}
      <div className="oa-grid-2" style={{ gap: '1.25rem', alignItems: 'start' }}>
        <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
              {isIt ? '— CONFRONTO STORICO & ATTUALE' : '— MODERN & HISTORICAL STATES'}
            </span>
            <h3 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '24px', color: '#111827' }}>
              {isIt ? 'Stati Più Affini per Dimensione' : 'Closest States by Dimension'}
            </h3>
          </div>

          <div>
            <div className="oa-mono" style={{ fontSize: '0.7rem', color: '#6B7280', marginBottom: '6px' }}>
              {isIt ? '— STATI MODERNI' : '— MODERN STATES'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.modern.map((dm) => (
                <div key={`mod-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', background: '#F6F7F5' }}>
                  <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.64rem', color: '#6B7280' }}>{dm.role.toUpperCase()}</div>
                    <strong style={{ fontSize: '0.9rem', color: '#111827' }}>{isIt ? dm.item.name_it : dm.item.name_en}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: '#111827' }}>{Math.round(dm.fitPct)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="oa-mono" style={{ fontSize: '0.7rem', color: '#6B7280', marginBottom: '6px' }}>
              {isIt ? '— STATI STORICI' : '— HISTORICAL STATES'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.historical.map((dm) => (
                <div key={`hist-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', background: '#F6F7F5' }}>
                  <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.64rem', color: '#6B7280' }}>{dm.role.toUpperCase()}</div>
                    <strong style={{ fontSize: '0.9rem', color: '#111827' }}>{isIt ? dm.item.name_it : dm.item.name_en}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: '#111827' }}>{Math.round(dm.fitPct)}%</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
              {isIt ? '— LEADER & MOVIMENTI' : '— LEADERS & MOVEMENTS'}
            </span>
            <h3 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '24px', color: '#111827' }}>
              {isIt ? '5 Pensatori per Ruolo' : '5 Thinkers by Role'}
            </h3>
            <p className="oa-muted" style={{ margin: '4px 0 0', fontSize: '0.8rem', lineHeight: 1.4 }}>
              {isIt
                ? 'Le righe "Solo Politica / Economia / Società" misurano solo quella singola area: per questo la % può essere diversa dalla media globale sui 6 assi.'
                : '"Political / Economic / Social only" rows score that single area alone, so their % can differ from the overall 6-axis average.'}
            </p>
          </div>
          {leaders.map((ld, idx) => {
            const roleLabel =
              ld.role === 'overall'
                ? (isIt ? 'GLOBALE · 6 ASSI' : 'OVERALL · 6 AXES')
                : ld.role === 'politically'
                ? (isIt ? 'SOLO POLITICA' : 'POLITICAL ONLY')
                : ld.role === 'economically'
                ? (isIt ? 'SOLO ECONOMIA' : 'ECONOMIC ONLY')
                : (isIt ? 'SOLO SOCIETÀ' : 'SOCIAL ONLY');
            return (
              <div key={`${ld.role}-${ld.anchor.anchor_id}-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderRadius: '10px', background: '#F6F7F5' }}>
                <img
                  src={`${BASE_PATH}/portraits/${ld.anchor.anchor_id}.jpg`}
                  alt={ld.anchor.thinker_name}
                  width={38}
                  height={38}
                  style={{ width: '38px', height: '38px', borderRadius: '999px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="oa-mono" style={{ fontSize: '0.64rem', color: '#6B7280' }}>{roleLabel}</div>
                  <strong style={{ fontSize: '0.9rem', color: '#111827' }}>{ld.anchor.thinker_name}</strong>
                </div>
                <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: '#111827' }}>{Math.round(ld.confidenceScore)}%</span>
              </div>
            );
          })}

          <div className="oa-mono" style={{ fontSize: '0.7rem', color: '#6B7280', marginTop: '4px' }}>
            {isIt ? '— MOVIMENTI AFFINI' : '— CLOSEST MOVEMENTS'}
          </div>
          {dimMovs.map((dm) => (
            <div key={`mov-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderRadius: '10px', background: '#F6F7F5' }}>
              <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={26} height={17} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="oa-mono" style={{ fontSize: '0.64rem', color: '#6B7280' }}>{dm.role.toUpperCase()}</div>
                <strong style={{ fontSize: '0.88rem', color: '#111827' }}>{isIt ? dm.item.name_it : dm.item.name_en}</strong>
              </div>
              <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.86rem', color: '#111827' }}>{Math.round(dm.fitPct)}%</span>
            </div>
          ))}
        </section>
      </div>

      {/* 4. All 16 Solid Colorful Core Values Tiles */}
      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
          {isIt ? '— PROIEZIONE VALORICA' : '— VALUE PROJECTION'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px', color: '#111827' }}>
          {isIt ? `I Tuoi ${coreValues.length} Valori Fondamentali` : `Your ${coreValues.length} Core Values`}
        </h2>
        <div
          className="oa-mobile-2col"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
            gap: '10px',
          }}
        >
          {coreValues.map((cv, idx) => {
            const pos = cv.score >= 0;
            const domPct = pos ? cv.pct : 100 - cv.pct;
            const chosen = pos
              ? isIt ? cv.def.pos_label_it : cv.def.pos_label_en
              : isIt ? cv.def.neg_label_it : cv.def.neg_label_en;
            const cat = (isIt ? cv.def.name_it : cv.def.name_en).split(' vs.')[0];
            return (
              <div
                key={cv.def.id}
                style={{
                  background: TILE_COLORS[idx % TILE_COLORS.length],
                  color: '#FFFFFF',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.66rem', opacity: 0.84, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                    {cat}
                  </div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 700, lineHeight: 1.25 }}>
                    {chosen}
                  </div>
                </div>
                <span className="oa-mono" style={{ fontSize: '0.86rem', fontWeight: 700, opacity: 0.95 }}>
                  {domPct}%
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. 8 Policy Issues Grid */}
      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
          {isIt ? '— POSIZIONI CONCRETE' : '— CONCRETE STANCES'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px', color: '#111827' }}>
          {isIt ? '8 Temi di Policy' : '8 Policy Issues'}
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: '12px',
          }}
        >
          {issues.map((is) => {
            const stance = is.dominantPositive
              ? isIt ? is.def.pos_stance_it : is.def.pos_stance_en
              : isIt ? is.def.neg_stance_it : is.def.neg_stance_en;
            return (
              <div key={is.def.id} style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: '#F6F7F5', border: '1px solid #E5E7EB' }}>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#6B7280' }}>
                  {isIt ? is.def.topic_it : is.def.topic_en}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '3px 0 6px' }}>
                  <strong style={{ fontSize: '0.94rem', color: '#111827' }}>{stance}</strong>
                  <span className="oa-mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#111827' }}>
                    {is.dominantPct}%
                  </span>
                </div>
                <div style={{ height: '6px', borderRadius: '999px', background: '#E5E7EB', overflow: 'hidden' }}>
                  <div style={{ width: `${is.dominantPct}%`, height: '100%', background: is.def.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Ideal Form of Government */}
      {topGov && (
        <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '1rem' }}>
            <div>
              <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
                {isIt ? '— ARCHITETTURA ISTITUZIONALE' : '— INSTITUTIONAL ARCHITECTURE'}
              </span>
              <h2 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '28px', color: '#111827' }}>
                {isIt ? 'Forma di Governo Ideale' : 'Ideal Form of Government'}
              </h2>
            </div>
            <span className="oa-pill" style={{ fontWeight: 700, color: '#111827', background: '#F3F4F6' }}>
              {isIt ? topGov.government.category_it : topGov.government.category_en} · {Math.round(topGov.fitPct)}%
            </span>
          </div>

          <div style={{ padding: '1.1rem 1.25rem', borderRadius: '16px', background: '#F6F7F5', border: '1.5px solid #1D4B3B', marginBottom: '1rem' }}>
            <strong style={{ fontSize: '1.2rem', color: '#111827' }}>
              {isIt ? topGov.government.name_it : topGov.government.name_en}
            </strong>
            <p className="oa-muted" style={{ margin: '6px 0 12px', fontSize: '0.94rem' }}>
              {isIt ? topGov.government.summary_it : topGov.government.summary_en}
            </p>
            <div className="oa-grid-3" style={{ gap: '12px', fontSize: '0.84rem' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#6B7280' }}>{isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}</div>
                {isIt ? topGov.government.institutions_it : topGov.government.institutions_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#6B7280' }}>{isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}</div>
                {isIt ? topGov.government.checks_it : topGov.government.checks_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#6B7280' }}>{isIt ? 'RIFERIMENTI' : 'EXAMPLES'}</div>
                {isIt ? topGov.government.examples_it : topGov.government.examples_en}
              </div>
            </div>
          </div>

          <div className="oa-grid-2" style={{ gap: '12px' }}>
            {rankedGovs.slice(1, 3).map((item, idx) => (
              <div key={item.government.id} style={{ padding: '0.85rem 1rem', borderRadius: '14px', background: '#F6F7F5', border: '1px solid #E5E7EB' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <strong>{idx + 2}. {isIt ? item.government.name_it : item.government.name_en}</strong>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>{Math.round(item.fitPct)}%</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#6B7280', marginTop: '3px' }}>
                  {isIt ? item.government.category_it : item.government.category_en}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. 12 Analytical Sub-Axes */}
      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
          {isIt ? '— SOTTOCATEGORIE ANALITICHE' : '— ANALYTICAL SUBCATEGORIES'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px', color: '#111827' }}>
          {isIt ? '12 Sottocategorie per Dominio' : '12 Domain Sub-Axes'}
        </h2>
        <div className="oa-grid-2" style={{ gap: '16px' }}>
          {DOMAINS.map((domain) => {
            const items = subAxes.filter((s) => s.def.domain === domain);
            return (
              <div key={domain} style={{ padding: '1rem', borderRadius: '16px', background: '#F6F7F5', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="oa-mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#374151' }}>
                  {isIt ? DOMAIN_META[domain].it.toUpperCase() : DOMAIN_META[domain].en.toUpperCase()}
                </div>
                {items.map((sa) => (
                  <div key={sa.def.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600, color: '#111827' }}>{isIt ? sa.def.name_it : sa.def.name_en}</span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: '#6B7280' }}>
                        {sa.score >= 0 ? '+' : ''}{sa.score.toFixed(0)}
                      </span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: '#E5E7EB', position: 'relative', overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: sa.score >= 0 ? '50%' : `${sa.pct}%`, width: `${Math.abs(sa.pct - 50)}%`, background: sa.def.color }} />
                      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: 'rgba(17,24,39,0.35)' }} />
                    </div>
                    <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', color: '#6B7280', marginTop: '2px' }}>
                      <span>{isIt ? sa.def.neg_pole_it : sa.def.neg_pole_en}</span>
                      <span>{isIt ? sa.def.pos_pole_it : sa.def.pos_pole_en}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Ideal Cabinet + Opposites */}
      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
          {isIt ? '— GOVERNO IDEALE' : '— IDEAL CABINET'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px', color: '#111827' }}>
          {isIt ? 'I 5 Ministeri del Tuo Gabinetto' : 'Your 5-Seat Ideal Cabinet'}
        </h2>
        <div className="oa-mobile-2col" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '12px' }}>
          {cabinet.map((seat) => (
            <div key={seat.seat_id} style={{ padding: '0.9rem', borderRadius: '14px', background: '#F6F7F5', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="oa-mono" style={{ fontSize: '0.66rem', color: '#6B7280' }}>
                {isIt ? seat.title_it.toUpperCase() : seat.title_en.toUpperCase()}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={`${BASE_PATH}/portraits/${seat.anchor.anchor_id}.jpg`}
                  alt={seat.anchor.thinker_name}
                  width={44}
                  height={44}
                  style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.2, color: '#111827' }}>{seat.anchor.thinker_name}</div>
                  <div className="oa-mono" style={{ fontSize: '0.72rem', color: '#6B7280' }}>{Math.round(seat.confidenceScore)}%</div>
                </div>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#6B7280' }}>{seat.anchor.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="oa-card" style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)' }}>
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#1D4B3B', fontWeight: 700 }}>
          {isIt ? '— CONTRASTO EPISTEMICO' : '— EPISTEMIC CONTRAST'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px', color: '#111827' }}>
          {isIt ? 'I Tuoi Poli Opposti' : 'Ideological Opposites'}
        </h2>
        <div className="oa-grid-2" style={{ gap: '14px' }}>
          {opposites.anchor && (
            <div style={{ padding: '1rem', borderRadius: '14px', background: '#FEF2F2', borderLeft: '3px solid #B91C1C' }}>
              <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#991B1B' }}>{isIt ? 'IDEOLOGIA PIÙ LONTANA' : 'FARTHEST IDEOLOGY'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: '#111827' }}>{opposites.anchor.anchor.label} ({opposites.anchor.anchor.thinker_name})</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: '#B91C1C' }}>{opposites.anchorDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: '#6B7280', marginTop: '6px' }}>
                {opposites.anchorTopAxes.map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
          {opposites.system && (
            <div style={{ padding: '1rem', borderRadius: '14px', background: '#FEF2F2', borderLeft: '3px solid #B91C1C' }}>
              <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#991B1B' }}>{isIt ? 'SISTEMA PIÙ LONTANO' : 'FARTHEST SYSTEM'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: '#111827' }}>{isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en}</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: '#B91C1C' }}>{opposites.systemDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: '#6B7280', marginTop: '6px' }}>
                {opposites.systemTopAxes.map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
