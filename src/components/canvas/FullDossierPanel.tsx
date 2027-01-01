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
import {
  CABINET_SEAT_PL,
  CORE_VALUE_PL,
  DOMAIN_PL,
  ECON_DIM_PL,
  GOV_CAT_PL,
  POLICY_ISSUE_PL,
  SUB_AXIS_PL,
  pickText,
} from '@/i18n/pl_labels';
import { AXIS_IT, AXIS_PL, L } from '@/i18n/translations';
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

const DOMAIN_META: Record<SubAxisDomain, { en: string; it: string; pl: string }> = {
  governance: { en: 'Governance & Power', it: 'Governance e Potere', pl: DOMAIN_PL.governance! },
  economy: { en: 'Economy & Property', it: 'Economia e Proprietà', pl: DOMAIN_PL.economy! },
  society: { en: 'Society & Justice', it: 'Società e Giustizia', pl: DOMAIN_PL.society! },
  future_planet: { en: 'Future & Planet', it: 'Futuro e Pianeta', pl: DOMAIN_PL.future_planet! },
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
  const [conflictTab, setConflictTab] = useState<ConflictCategory>('personal');
  const axisLabel = (axis: keyof typeof AXIS_IT) =>
    L(locale, axis, AXIS_IT[axis].name, AXIS_PL[axis].name);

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
          {L(
            locale,
            `Your ${emblems.length} Identity Emblems`,
            `I Tuoi ${emblems.length} Emblemi`,
            `Twoje ${emblems.length} emblematy`
          )}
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
            {L(locale, 'Conflicts & Personal Stances', 'Conflitti e Posizioni Personali', 'Konflikty i stanowiska osobiste')}
          </h2>

          <div className="oa-segmented">
            {(
              [
                ['personal', L(locale, 'Personal', 'Personali', 'Osobiste')],
                ['modern', L(locale, 'Modern', 'Moderni', 'Współczesne')],
                ['historical', L(locale, 'Historical', 'Storici', 'Historyczne')],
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
                ? L(locale, 'Neutral', 'Neutrale', 'Neutralne')
                : cr.side === 'A'
                ? pickText(locale, cr.def.side_a_en, cr.def.side_a_it)
                : pickText(locale, cr.def.side_b_en, cr.def.side_b_it);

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
                    {pickText(locale, cr.def.title_en, cr.def.title_it)}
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
                        ['A', pickText(locale, cr.def.side_a_en, cr.def.side_a_it), cr.def.side_a_color],
                        ['neutral', L(locale, 'Neutral', 'Neutrale', 'Neutralne'), '#6B7280'],
                        ['B', pickText(locale, cr.def.side_b_en, cr.def.side_b_it), cr.def.side_b_color],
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
                        title={L(locale, 'Reset to projected stance', 'Ripristina stima automatica', 'Przywróć szacowane stanowisko')}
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
            {L(locale, 'Closest States by Dimension', 'Stati Più Affini per Dimensione', 'Najbliższe państwa wg wymiaru')}
          </h3>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--quiet)', marginBottom: '6px' }}>
              {L(locale, 'Modern states', 'Stati moderni', 'Państwa współczesne')}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.modern.map((dm) => (
                <div key={`mod-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
                  <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{dm.role.toUpperCase()}</div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--ink-strong)' }}>{pickText(locale, dm.item.name_en, dm.item.name_it)}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{Math.round(dm.fitPct)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--quiet)', marginBottom: '6px' }}>
              {L(locale, 'Historical states', 'Stati storici', 'Państwa historyczne')}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.historical.map((dm) => (
                <div key={`hist-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
                  <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{dm.role.toUpperCase()}</div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--ink-strong)' }}>{pickText(locale, dm.item.name_en, dm.item.name_it)}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{Math.round(dm.fitPct)}%</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="oa-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '23px', color: 'var(--ink-strong)' }}>
            {L(locale, '5 Thinkers by Role', '5 Pensatori per Ruolo', '5 myślicieli według roli')}
          </h3>
          {leaders.map((ld, idx) => {
            const roleLabel =
              ld.role === 'overall'
                ? L(locale, 'OVERALL · 6 AXES', 'GLOBALE · 6 ASSI', 'OGÓLNIE · 6 OSI')
                : ld.role === 'politically'
                ? L(locale, 'POLITICAL ONLY', 'SOLO POLITICA', 'TYLKO POLITYKA')
                : ld.role === 'economically'
                ? L(locale, 'ECONOMIC ONLY', 'SOLO ECONOMIA', 'TYLKO EKONOMIA')
                : L(locale, 'SOCIAL ONLY', 'SOLO SOCIETÀ', 'TYLKO SPOŁECZEŃSTWO');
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
            {L(locale, 'Closest movements', 'Movimenti affini', 'Najbliższe ruchy')}
          </div>
          {dimMovs.map((dm) => (
            <div key={`mov-${dm.role}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
              <MiniFlag id={dm.item.id} colors={dm.item.flag_colors} width={26} height={17} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>{dm.role.toUpperCase()}</div>
                <strong style={{ fontSize: '0.88rem', color: 'var(--ink-strong)' }}>{pickText(locale, dm.item.name_en, dm.item.name_it)}</strong>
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
          {L(
            locale,
            `Your ${coreValues.length} Core Values`,
            `I Tuoi ${coreValues.length} Valori Fondamentali`,
            `Twoje ${coreValues.length} kluczowe wartości`
          )}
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
            const plCv = CORE_VALUE_PL[cv.def.id];
            const chosen = pos
              ? pickText(locale, cv.def.pos_label_en, cv.def.pos_label_it, plCv?.pos)
              : pickText(locale, cv.def.neg_label_en, cv.def.neg_label_it, plCv?.neg);
            const cat = pickText(locale, cv.def.name_en, cv.def.name_it, plCv?.name).split(' vs.')[0];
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
          {L(locale, '8 Policy Issues', '8 Temi di Policy', '8 zagadnień politycznych')}
        </h2>
        <div
          className="oa-grid-4"
          style={{
            gap: '12px',
          }}
        >
          {issues.map((is) => {
            const plIs = POLICY_ISSUE_PL[is.def.id];
            const stance = is.dominantPositive
              ? pickText(locale, is.def.pos_stance_en, is.def.pos_stance_it, plIs?.pos)
              : pickText(locale, is.def.neg_stance_en, is.def.neg_stance_it, plIs?.neg);
            return (
              <div key={is.def.id} style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'var(--card-soft)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <PolicyBadge id={is.def.id} color={is.def.color} size={24} iconSize={13} />
                  <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)', lineHeight: 1.2 }}>
                    {pickText(locale, is.def.topic_en, is.def.topic_it, plIs?.topic)}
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
              {L(locale, 'Ideal Form of Government', 'Forma di Governo Ideale', 'Idealna forma rządu')}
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
              {pickText(locale, topGovMeta.label_en, topGovMeta.label_it, GOV_CAT_PL[topGovCat])} · {Math.round(topGov.fitPct)}%
            </span>
          </div>

          <div style={{ padding: '1.1rem 1.25rem', borderRadius: '10px', background: 'var(--card-soft)', border: `1px solid ${topGovMeta.color}44`, marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
              <GovernmentCategoryBadge category={topGovCat} size={36} iconSize={18} />
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontSize: '1.2rem', color: 'var(--ink-strong)', display: 'block', lineHeight: 1.2 }}>
                  {pickText(locale, topGov.government.name_en, topGov.government.name_it)}
                </strong>
                <span className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                  {pickText(locale, topGov.government.category_en, topGov.government.category_it, GOV_CAT_PL[topGovCat])}
                </span>
              </div>
            </div>
            <p className="oa-muted" style={{ margin: '6px 0 12px', fontSize: '0.94rem' }}>
              {pickText(locale, topGov.government.summary_en, topGov.government.summary_it)}
            </p>
            <div className="oa-grid-3" style={{ gap: '12px', fontSize: '0.84rem' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{L(locale, 'INSTITUTIONS', 'ISTITUZIONI', 'INSTYTUCJE')}</div>
                {pickText(locale, topGov.government.institutions_en, topGov.government.institutions_it)}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{L(locale, 'CHECKS & LIMITS', 'CONTRAPPESI', 'BEZPIECZNIKI')}</div>
                {pickText(locale, topGov.government.checks_en, topGov.government.checks_it)}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{L(locale, 'EXAMPLES', 'RIFERIMENTI', 'PRZYKŁADY')}</div>
                {pickText(locale, topGov.government.examples_en, topGov.government.examples_it)}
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
                      <strong style={{ color: 'var(--ink-strong)', fontSize: '0.94rem' }}>{idx + 2}. {pickText(locale, item.government.name_en, item.government.name_it)}</strong>
                      <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--ink-strong)' }}>{Math.round(item.fitPct)}%</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--quiet)', marginTop: '2px' }}>
                      {pickText(locale, meta.label_en, meta.label_it, GOV_CAT_PL[cat])}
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
        <h2 className="oa-serif" style={{ margin: '0 0 1rem', fontSize: '22px', color: 'var(--ink-strong)' }}>
          {L(locale, 'Economic Architecture (6 Dimensions)', 'Architettura economica (6 dimensioni)', 'Architektura ekonomiczna (6 wymiarów)')}
        </h2>
        <div className="oa-grid-2" style={{ gap: '12px' }}>
          {econProfile.map((dim) => {
            const isPos = dim.score >= 0;
            const barColor = isPos ? '#2D6F5B' : '#B35243';
            const plDim = ECON_DIM_PL[dim.id];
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
                    {pickText(locale, dim.name_en, dim.name_it, plDim?.name)}
                  </strong>
                  <span className="oa-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {dim.score >= 0 ? `+${Math.round(dim.score)}` : Math.round(dim.score)}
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
                <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--quiet)' }}>
                  <span>{pickText(locale, dim.neg_pole_en, dim.neg_pole_it, plDim?.neg)}</span>
                  <span>{pickText(locale, dim.pos_pole_en, dim.pos_pole_it, plDim?.pos)}</span>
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
          {L(locale, '12 Domain Sub-Axes', '12 Sottocategorie per Dominio', '12 pod-osi domenowych')}
        </h2>
        <div className="oa-grid-2" style={{ gap: '16px' }}>
          {DOMAINS.map((domain) => {
            const items = subAxes.filter((s) => s.def.domain === domain);
            return (
              <div key={domain} style={{ padding: '1rem', borderRadius: '10px', background: 'var(--card-soft)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="oa-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--quiet)' }}>
                  <DomainIcon domain={domain} size={13} color="var(--accent-em)" />
                  {L(locale, DOMAIN_META[domain].en, DOMAIN_META[domain].it, DOMAIN_META[domain].pl).toUpperCase()}
                </div>
                {items.map((sa) => {
                  const plSa = SUB_AXIS_PL[sa.def.id];
                  return (
                  <div key={sa.def.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', marginBottom: '6px', gap: '8px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--ink-strong)', minWidth: 0 }}>
                        <SubAxisBadge id={sa.def.id} color={sa.def.color} size={22} iconSize={12} />
                        <span>{pickText(locale, sa.def.name_en, sa.def.name_it, plSa?.name)}</span>
                      </span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                        {sa.score >= 0 ? '+' : ''}{sa.score.toFixed(0)}
                      </span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)', position: 'relative', overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: sa.score >= 0 ? '50%' : `${sa.pct}%`, width: `${Math.abs(sa.pct - 50)}%`, background: sa.def.color }} />
                      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: isDark ? 'rgba(241,245,242,0.35)' : 'rgba(17,24,39,0.35)' }} />
                    </div>
                    <div className="oa-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--quiet)', marginTop: '3px' }}>
                      <span>{pickText(locale, sa.def.neg_pole_en, sa.def.neg_pole_it, plSa?.neg)}</span>
                      <span>{pickText(locale, sa.def.pos_pole_en, sa.def.pos_pole_it, plSa?.pos)}</span>
                    </div>
                  </div>
                  );
                })}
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
          {L(locale, 'Your 5-Seat Ideal Cabinet', 'I 5 Ministeri del Tuo Gabinetto', 'Twój 5-osobowy gabinet idealny')}
        </h2>
        <div className="oa-grid-5 oa-mobile-2col">
          {cabinet.map((seat) => (
            <div key={seat.seat_id} style={{ padding: '0.9rem', borderRadius: '10px', background: 'var(--card-soft)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                {pickText(locale, seat.title_en, seat.title_it, CABINET_SEAT_PL[seat.seat_id]).toUpperCase()}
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
          {L(locale, 'Farthest Opposites', 'Posizioni più distanti', 'Najdalsze przeciwieństwa')}
        </h2>
        <div className="oa-grid-2" style={{ gap: '14px' }}>
          {opposites.anchor && (
            <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--card-soft)', borderLeft: '3px solid var(--accent-crimson)' }}>
              <div className="oa-mono" style={{ fontSize: '0.76rem', color: oppLabel }}>{L(locale, 'FARTHEST IDEOLOGY', 'IDEOLOGIA PIÙ LONTANA', 'NAJDALSZA IDEOLOGIA')}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: 'var(--ink-strong)' }}>{opposites.anchor.anchor.label} ({opposites.anchor.anchor.thinker_name})</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: oppPct }}>{opposites.anchorDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {opposites.anchorTopAxes.map((ax) => `${axisLabel(ax.axis)} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
          {opposites.system && (
            <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--card-soft)', borderLeft: '3px solid var(--accent-crimson)' }}>
              <div className="oa-mono" style={{ fontSize: '0.76rem', color: oppLabel }}>{L(locale, 'FARTHEST SYSTEM', 'SISTEMA PIÙ LONTANO', 'NAJDALSZY SYSTEM')}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong style={{ color: 'var(--ink-strong)' }}>{pickText(locale, opposites.system.entry.name_en, opposites.system.entry.name_it)}</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: oppPct }}>{opposites.systemDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {opposites.systemTopAxes.map((ax) => `${axisLabel(ax.axis)} (Δ${Math.round(ax.gap)})`).join(' · ')}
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
