import { useState } from 'react';
import { CoreValueBadge } from '@/components/icons/CoreValueIcon';
import {
  DomainIcon,
  GOV_CATEGORY_MAP,
  GovernmentCategoryBadge,
  PolicyBadge,
  SubAxisBadge,
  classifyGovernmentCategory,
} from '@/components/icons/SubAxisIcon';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useThemeStore } from '@/engine/state/useTheme';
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
  computeEconomicProfile,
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

const DOMAIN_META: Record<SubAxisDomain, { en: string; it: string }> = {
  governance: { en: 'Governance & Power', it: 'Governance e Potere' },
  economy: { en: 'Economy & Property', it: 'Economia e Proprietà' },
  society: { en: 'Society & Justice', it: 'Società e Giustizia' },
  future_planet: { en: 'Future & Planet', it: 'Futuro e Pianeta' },
};

const DOMAINS: SubAxisDomain[] = ['governance', 'economy', 'society', 'future_planet'];

export type DossierSection = 'all' | 'emblems_values' | 'conflicts_policy' | 'government_cabinet';

interface FullDossierPanelProps {
  positions: Float64Array;
  doubt: Float64Array;
  responses: readonly ResponseRecord[];
  rankedAnchors: AnchorMatch[];
  conflictOverrides?: Record<string, ConflictSide>;
  onSetConflictOverride?: (id: string, side: ConflictSide | null) => void;
  section?: DossierSection;
}

export function FullDossierPanel({
  positions,
  doubt,
  responses,
  conflictOverrides = {},
  onSetConflictOverride,
  section = 'all',
}: FullDossierPanelProps) {
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';
  const [conflictTab, setConflictTab] = useState<ConflictCategory>('personal');

  const showEmblemsValues = section === 'all' || section === 'emblems_values';
  const showConflictsPolicy = section === 'all' || section === 'conflicts_policy';
  const showGovCabinet = section === 'all' || section === 'government_cabinet';
  const showStatesLeaders = section === 'all';
  const oppLabel = 'var(--accent-crimson)';
  const oppPct = 'var(--accent-crimson)';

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
  const econProfile = computeEconomicProfile(positions, doubt, responses);

  const visibleConflicts = conflicts.filter((c) => c.def.category === conflictTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
      {/* 1. Circular Identity Emblems (only in 'all' view; Overview already displays them) */}
      {section === 'all' && (
      <ScrollReveal>
      <section className="oa-card">
        <h2 className="oa-serif" style={{ margin: '0 0 1.2rem', fontSize: '23px', color: 'var(--ink-strong)' }}>
          {isIt ? `I Tuoi ${emblems.length} Emblemi` : `Your ${emblems.length} Identity Emblems`}
        </h2>
        <div
          className="oa-grid-4 oa-mobile-2col"
          style={{
            gap: '26px 20px',
            justifyItems: 'center',
          }}
        >
          {emblems.map((em) => (
            <IdentityEmblemBadge key={em.id} emblem={em} locale={locale} />
          ))}
        </div>
      </section>
      </ScrollReveal>
      )}

      {/* 2. Interactive Conflicts & Personal Stances (Pro A / Neutral / Pro B) */}
      {showConflictsPolicy && (
      <ScrollReveal>
      <section className="oa-card">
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
          <h2 className="oa-serif" style={{ margin: 0, fontSize: '22px', color: 'var(--ink-strong)' }}>
            {isIt ? 'Conflitti e Posizioni Personali' : 'Conflicts & Personal Stances'}
          </h2>

          <div className="oa-segmented">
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
                  className="oa-seg-btn"
                  data-active={active}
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
                  borderRadius: '10px',
                  background: 'var(--card-soft)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--ink-strong)' }}>
                    {isIt ? cr.def.title_it : cr.def.title_en}
                  </strong>
                  <span className="oa-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: sideColor }}>
                    {sideLabel} · {cr.pct}%
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', overflow: 'hidden', position: 'relative' }}>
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
                            border: `1px solid ${active ? sCol : 'var(--card-border)'}`,
                            background: active ? sCol : 'var(--card-bg)',
                            color: active ? '#FFFFFF' : 'var(--ink)',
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
                          color: 'var(--quiet)',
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
      </ScrollReveal>
      )}

      {/* 3. Modern & Historical States + 5 Leaders & Movements */}
      {showStatesLeaders && (
      <ScrollReveal>
      <div className="oa-grid-2" style={{ gap: '1.25rem', alignItems: 'stretch' }}>
        <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '23px', color: 'var(--ink-strong)' }}>
            {isIt ? 'Stati Più Affini per Dimensione' : 'Closest States by Dimension'}
          </h3>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--quiet)', marginBottom: '6px' }}>
              {isIt ? 'Stati moderni' : 'Modern states'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.modern.map((dm) => (
                <div key={`mod-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
                  <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>{dm.role.toUpperCase()}</div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--ink-strong)' }}>{isIt ? dm.item.name_it : dm.item.name_en}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{Math.round(dm.fitPct)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--quiet)', marginBottom: '6px' }}>
              {isIt ? 'Stati storici' : 'Historical states'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.historical.map((dm) => (
                <div key={`hist-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
                  <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>{dm.role.toUpperCase()}</div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--ink-strong)' }}>{isIt ? dm.item.name_it : dm.item.name_en}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{Math.round(dm.fitPct)}%</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <h3 className="oa-serif" style={{ margin: 0, fontSize: '23px', color: 'var(--ink-strong)' }}>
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
              <div key={`${ld.role}-${ld.anchor.anchor_id}-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
                <img
                  src={`${BASE_PATH}/portraits/${ld.anchor.anchor_id}.jpg`}
                  alt={ld.anchor.thinker_name}
                  width={38}
                  height={38}
                  style={{ width: '38px', height: '38px', borderRadius: '10px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>{roleLabel}</div>
                  <strong style={{ fontSize: '0.9rem', color: 'var(--ink-strong)' }}>{ld.anchor.thinker_name}</strong>
                </div>
                <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{Math.round(ld.confidenceScore)}%</span>
              </div>
            );
          })}

          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--quiet)', marginTop: '4px' }}>
            {isIt ? 'Movimenti affini' : 'Closest movements'}
          </div>
          {dimMovs.map((dm) => (
            <div key={`mov-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
              <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={26} height={17} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>{dm.role.toUpperCase()}</div>
                <strong style={{ fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{isIt ? dm.item.name_it : dm.item.name_en}</strong>
              </div>
              <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink-strong)' }}>{Math.round(dm.fitPct)}%</span>
            </div>
          ))}
        </section>
      </div>
      </ScrollReveal>
      )}

      {/* 4. All Core Values (calm editorial cards, zero blinding rainbow blocks) */}
      {showEmblemsValues && (
      <ScrollReveal>
      <section className="oa-card">
        <h2 className="oa-serif" style={{ margin: '0 0 1rem', fontSize: '22px', color: 'var(--ink-strong)' }}>
          {isIt ? `I Tuoi ${coreValues.length} Valori Fondamentali` : `Your ${coreValues.length} Core Values`}
        </h2>
        <div
          className="oa-grid-3 oa-mobile-2col"
          style={{
            gap: '10px',
          }}
        >
          {coreValues.map((cv) => {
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
                  background: 'var(--card-soft)',
                  padding: '12px 13px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '11px',
                }}
              >
                <CoreValueBadge id={cv.def.id} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.66rem', color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
                    {cat}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.24, color: 'var(--ink-strong)' }}>
                    {chosen}
                  </div>
                </div>
                <span className="oa-mono" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-em)', flexShrink: 0 }}>
                  {domPct}%
                </span>
              </div>
            );
          })}
        </div>
      </section>
      </ScrollReveal>
      )}

      {/* 5. 8 Policy Issues Grid */}
      {showConflictsPolicy && (
      <ScrollReveal>
      <section className="oa-card">
        <h2 className="oa-serif" style={{ margin: '0 0 1rem', fontSize: '22px', color: 'var(--ink-strong)' }}>
          {isIt ? '8 Temi di Policy' : '8 Policy Issues'}
        </h2>
        <div
          className="oa-grid-4"
          style={{
            gap: '12px',
          }}
        >
          {issues.map((is) => {
            const stance = is.dominantPositive
              ? isIt ? is.def.pos_stance_it : is.def.pos_stance_en
              : isIt ? is.def.neg_stance_it : is.def.neg_stance_en;
            return (
              <div key={is.def.id} style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'var(--card-soft)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <PolicyBadge id={is.def.id} color={is.def.color} size={24} iconSize={13} />
                  <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)', lineHeight: 1.2 }}>
                    {isIt ? is.def.topic_it : is.def.topic_en}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '3px 0 6px' }}>
                  <strong style={{ fontSize: '0.94rem', color: 'var(--ink-strong)' }}>{stance}</strong>
                  <span className="oa-mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {is.dominantPct}%
                  </span>
                </div>
                <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', overflow: 'hidden' }}>
                  <div style={{ width: `${is.dominantPct}%`, height: '100%', background: is.def.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      </ScrollReveal>
      )}

      {/* 6. Ideal Form of Government */}
      {showGovCabinet && topGov && (() => {
        const topGovCat = classifyGovernmentCategory(topGov.government);
        const topGovMeta = GOV_CATEGORY_MAP[topGovCat];
        return (
        <ScrollReveal>
        <section className="oa-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '1rem' }}>
            <h2 className="oa-serif" style={{ margin: 0, fontSize: '22px', color: 'var(--ink-strong)' }}>
              {isIt ? 'Forma di Governo Ideale' : 'Ideal Form of Government'}
            </h2>
            <span
              className="oa-pill"
              style={{
                fontWeight: 700,
                color: topGovMeta.color,
                background: 'var(--card-soft)',
                borderColor: `${topGovMeta.color}44`,
              }}
            >
              {isIt ? topGovMeta.label_it : topGovMeta.label_en} · {Math.round(topGov.fitPct)}%
            </span>
          </div>

          <div style={{ padding: '1.1rem 1.25rem', borderRadius: '10px', background: 'var(--card-soft)', border: `1px solid ${topGovMeta.color}44`, marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
              <GovernmentCategoryBadge category={topGovCat} size={36} iconSize={18} />
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontSize: '1.2rem', color: 'var(--ink-strong)', display: 'block', lineHeight: 1.2 }}>
                  {isIt ? topGov.government.name_it : topGov.government.name_en}
                </strong>
                <span className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                  {isIt ? topGov.government.category_it : topGov.government.category_en}
                </span>
              </div>
            </div>
            <p className="oa-muted" style={{ margin: '6px 0 12px', fontSize: '0.94rem' }}>
              {isIt ? topGov.government.summary_it : topGov.government.summary_en}
            </p>
            <div className="oa-grid-3" style={{ gap: '12px', fontSize: '0.84rem' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>{isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}</div>
                {isIt ? topGov.government.institutions_it : topGov.government.institutions_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>{isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}</div>
                {isIt ? topGov.government.checks_it : topGov.government.checks_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>{isIt ? 'RIFERIMENTI' : 'EXAMPLES'}</div>
                {isIt ? topGov.government.examples_it : topGov.government.examples_en}
              </div>
            </div>
          </div>

          <div className="oa-grid-2" style={{ gap: '12px' }}>
            {rankedGovs.slice(1, 3).map((item, idx) => {
              const cat = classifyGovernmentCategory(item.government);
              const meta = GOV_CATEGORY_MAP[cat];
              return (
                <div key={item.government.id} style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'var(--card-soft)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <GovernmentCategoryBadge category={cat} size={28} iconSize={14} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'baseline' }}>
                      <strong style={{ color: 'var(--ink-strong)', fontSize: '0.94rem' }}>{idx + 2}. {isIt ? item.government.name_it : item.government.name_en}</strong>
                      <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--ink-strong)' }}>{Math.round(item.fitPct)}%</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--quiet)', marginTop: '2px' }}>
                      {isIt ? meta.label_it : meta.label_en}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        </ScrollReveal>
        );
      })()}

      {/* 6b. 6-Dimension Economic Architecture (separates coordination from ownership) */}
      {showEmblemsValues && (
      <ScrollReveal>
      <section className="oa-card">
        <div style={{ marginBottom: '1rem' }}>
          <h2 className="oa-serif" style={{ margin: '0 0 4px', fontSize: '22px', color: 'var(--ink-strong)' }}>
            {isIt ? 'Architettura economica (6 dimensioni)' : 'Economic Architecture (6 Dimensions)'}
          </h2>
          <p className="oa-muted" style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.45 }}>
            {isIt
              ? 'Separa il coordinamento di mercato dalla distribuzione e dal pluralismo della proprietà produttiva.'
              : 'Separates market coordination from the distribution and pluralism of productive ownership.'}
          </p>
        </div>
        <div className="oa-grid-2" style={{ gap: '12px' }}>
          {econProfile.map((dim) => {
            const isPos = dim.score >= 0;
            const barColor = isPos ? '#2D6F5B' : '#B35243';
            return (
              <div
                key={dim.id}
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: '10px',
                  background: 'var(--card-soft)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                  <strong style={{ fontSize: '0.88rem', color: 'var(--ink-strong)' }}>
                    {isIt ? dim.name_it : dim.name_en}
                  </strong>
                  <span className="oa-mono" style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {dim.score >= 0 ? `+${Math.round(dim.score)}` : Math.round(dim.score)}
                    {dim.signalCount > 0 ? (isIt ? ` · ${dim.signalCount} seg.` : ` · ${dim.signalCount} sig.`) : ''}
                  </span>
                </div>
                <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', position: 'relative', overflow: 'hidden' }}>
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: isPos ? '50%' : `${dim.pct}%`,
                      width: `${Math.abs(dim.pct - 50)}%`,
                      background: barColor,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      bottom: 0,
                      width: '1px',
                      background: isDark ? 'rgba(241,245,242,0.35)' : 'rgba(17,24,39,0.35)',
                    }}
                  />
                </div>
                <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--quiet)' }}>
                  <span>{isIt ? dim.neg_pole_it : dim.neg_pole_en}</span>
                  <span>{isIt ? dim.pos_pole_it : dim.pos_pole_en}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      </ScrollReveal>
      )}

      {/* 7. 12 Analytical Sub-Axes */}
      {showEmblemsValues && (
      <ScrollReveal>
      <section className="oa-card">
        <h2 className="oa-serif" style={{ margin: '0 0 1rem', fontSize: '22px', color: 'var(--ink-strong)' }}>
          {isIt ? '12 Sottocategorie per Dominio' : '12 Domain Sub-Axes'}
        </h2>
        <div className="oa-grid-2" style={{ gap: '16px' }}>
          {DOMAINS.map((domain) => {
            const items = subAxes.filter((s) => s.def.domain === domain);
            return (
              <div key={domain} style={{ padding: '1rem', borderRadius: '10px', background: 'var(--card-soft)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="oa-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--quiet)' }}>
                  <DomainIcon domain={domain} size={13} color="var(--accent-em)" />
                  {isIt ? DOMAIN_META[domain].it.toUpperCase() : DOMAIN_META[domain].en.toUpperCase()}
                </div>
                {items.map((sa) => (
                  <div key={sa.def.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', marginBottom: '6px', gap: '8px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--ink-strong)', minWidth: 0 }}>
                        <SubAxisBadge id={sa.def.id} color={sa.def.color} size={22} iconSize={12} />
                        <span>{isIt ? sa.def.name_it : sa.def.name_en}</span>
                      </span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                        {sa.score >= 0 ? '+' : ''}{sa.score.toFixed(0)}
                      </span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', position: 'relative', overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: sa.score >= 0 ? '50%' : `${sa.pct}%`, width: `${Math.abs(sa.pct - 50)}%`, background: sa.def.color }} />
                      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: isDark ? 'rgba(241,245,242,0.35)' : 'rgba(17,24,39,0.35)' }} />
                    </div>
                    <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', color: 'var(--quiet)', marginTop: '2px' }}>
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
      </ScrollReveal>
      )}

      {/* 8. Ideal Cabinet + Opposites */}
      {showGovCabinet && (
      <>
      <ScrollReveal>
      <section className="oa-card">
        <h2 className="oa-serif" style={{ margin: '0 0 1.1rem', fontSize: '22px', color: 'var(--ink-strong)' }}>
          {isIt ? 'I 5 Ministeri del Tuo Gabinetto' : 'Your 5-Seat Ideal Cabinet'}
        </h2>
        <div className="oa-grid-5 oa-mobile-2col">
          {cabinet.map((seat) => (
            <div key={seat.seat_id} style={{ padding: '0.9rem', borderRadius: '10px', background: 'var(--card-soft)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="oa-mono" style={{ fontSize: '0.66rem', color: 'var(--quiet)' }}>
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
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.2, color: 'var(--ink-strong)' }}>{seat.anchor.thinker_name}</div>
                  <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>{Math.round(seat.confidenceScore)}%</div>
                </div>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{seat.anchor.label}</div>
            </div>
          ))}
        </div>
      </section>
      </ScrollReveal>

      <ScrollReveal>
      <section className="oa-card">
        <h2 className="oa-serif" style={{ margin: '0 0 1rem', fontSize: '22px', color: 'var(--ink-strong)' }}>
          {isIt ? 'Posizioni più distanti' : 'Farthest Opposites'}
        </h2>
        <div className="oa-grid-2" style={{ gap: '14px' }}>
          {opposites.anchor && (
            <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--card-soft)', borderLeft: '3px solid var(--accent-crimson)' }}>
              <div className="oa-mono" style={{ fontSize: '0.68rem', color: oppLabel }}>{isIt ? 'IDEOLOGIA PIÙ LONTANA' : 'FARTHEST IDEOLOGY'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: 'var(--ink-strong)' }}>{opposites.anchor.anchor.label} ({opposites.anchor.anchor.thinker_name})</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: oppPct }}>{opposites.anchorDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {opposites.anchorTopAxes.map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
          {opposites.system && (
            <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--card-soft)', borderLeft: '3px solid var(--accent-crimson)' }}>
              <div className="oa-mono" style={{ fontSize: '0.68rem', color: oppLabel }}>{isIt ? 'SISTEMA PIÙ LONTANO' : 'FARTHEST SYSTEM'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: 'var(--ink-strong)' }}>{isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en}</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: oppPct }}>{opposites.systemDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {opposites.systemTopAxes.map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
        </div>
      </section>
      </ScrollReveal>
      </>
      )}
    </div>
  );
}
