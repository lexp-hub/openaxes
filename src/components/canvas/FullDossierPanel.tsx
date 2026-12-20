import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import {
  AnchorMatch,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import {
  CoreValueDef,
  FormOfGovernment,
  MovementVectorRef,
  PolicyIssueDef,
  SubAxisDef,
  SubAxisDomain,
  SystemVectorRef,
  buildIdealCabinet,
  computeCoreValues,
  computeDimensionalLeaders,
  computeDimensionalMovements,
  computeDimensionalStates,
  computeFarthestOpposites,
  computeNeoValuesEmblems,
  computePolicyIssues,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { MiniFlag, NeoEmblemBadge } from './NeoEmblemBadge';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const MOVEMENTS = movementsData as MovementVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const TILE_COLORS = [
  '#B91C1C', '#374151', '#B45309', '#1D4ED8', '#047857',
  '#7E22CE', '#BE185D', '#0F766E', '#4338CA', '#334155',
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
}

export function FullDossierPanel({
  positions,
  doubt,
  responses,
}: FullDossierPanelProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
  const topGov = rankedGovs[0];
  const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
  const subAxes = computeSubAxes(positions, doubt, responses, SUB_AXES);
  const issues = computePolicyIssues(positions, doubt, POLICY_ISSUES);
  const leaders = computeDimensionalLeaders(positions, doubt, ANCHORS);
  const dimStates = computeDimensionalStates(positions, doubt, SYSTEMS);
  const dimMovs = computeDimensionalMovements(positions, doubt, MOVEMENTS);
  const emblems = computeNeoValuesEmblems(positions);
  const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
  const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* 1. NeoValues 0.4-Style Circular Emblems */}
      <section className="oa-card">
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
          {isIt ? 'EMBLEMI IDEOLOGICI · STILE NEOVALUES' : 'IDEOLOGICAL EMBLEMS · NEOVALUES STYLE'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1.1rem', fontSize: '28px' }}>
          {isIt ? 'I Tuoi 6 Emblemi' : 'Your 6 Identity Emblems'}
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
            gap: '20px',
            justifyItems: 'center',
          }}
        >
          {emblems.map((em) => (
            <NeoEmblemBadge key={em.id} emblem={em} locale={locale} />
          ))}
        </div>
      </section>

      {/* 2. Modern & Historical States + Movements + Dimensional Leaders */}
      <div className="oa-grid-2" style={{ gap: '1.25rem', alignItems: 'start' }}>
        <section className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
              {isIt ? 'CONFRONTO STORICO & ATTUALE' : 'MODERN & HISTORICAL STATES'}
            </span>
            <h3 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '24px' }}>
              {isIt ? 'Stati Più Affini per Dimensione' : 'Closest States by Dimension'}
            </h3>
          </div>

          <div>
            <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginBottom: '6px' }}>
              {isIt ? '— STATI MODERNI' : '— MODERN STATES'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.modern.map((dm) => (
                <div
                  key={`mod-${dm.role}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <MiniFlag colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>
                      {dm.role.toUpperCase()}
                    </div>
                    <strong style={{ fontSize: '0.9rem' }}>
                      {isIt ? dm.item.name_it : dm.item.name_en}
                    </strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    {Math.round(dm.fitPct)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginBottom: '6px' }}>
              {isIt ? '— STATI STORICI' : '— HISTORICAL STATES'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dimStates.historical.map((dm) => (
                <div
                  key={`hist-${dm.role}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <MiniFlag colors={dm.item.flag_colors} width={28} height={18} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>
                      {dm.role.toUpperCase()}
                    </div>
                    <strong style={{ fontSize: '0.9rem' }}>
                      {isIt ? dm.item.name_it : dm.item.name_en}
                    </strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    {Math.round(dm.fitPct)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
              {isIt ? 'LEADER & MOVIMENTI' : 'LEADERS & MOVEMENTS'}
            </span>
            <h3 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '24px' }}>
              {isIt ? '5 Pensatori per Ruolo' : '5 Thinkers by Role'}
            </h3>
          </div>
          {leaders.map((ld, idx) => (
            <div
              key={`${ld.role}-${ld.anchor.anchor_id}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '7px 10px',
                borderRadius: '10px',
                background: 'var(--bg-elevated)',
              }}
            >
              <img
                src={`${BASE_PATH}/portraits/${ld.anchor.anchor_id}.jpg`}
                alt={ld.anchor.thinker_name}
                width={38}
                height={38}
                style={{ width: '38px', height: '38px', borderRadius: '999px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>
                  {ld.role.toUpperCase()}
                </div>
                <strong style={{ fontSize: '0.9rem' }}>{ld.anchor.thinker_name}</strong>
              </div>
              <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                {Math.round(ld.confidenceScore)}%
              </span>
            </div>
          ))}

          <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginTop: '4px' }}>
            {isIt ? '— MOVIMENTI AFFINI' : '— CLOSEST MOVEMENTS'}
          </div>
          {dimMovs.map((dm) => (
            <div
              key={`mov-${dm.role}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '7px 10px',
                borderRadius: '10px',
                background: 'var(--bg-elevated)',
              }}
            >
              <MiniFlag colors={dm.item.flag_colors} width={26} height={17} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="oa-mono" style={{ fontSize: '0.64rem', color: 'var(--quiet)' }}>
                  {dm.role.toUpperCase()}
                </div>
                <strong style={{ fontSize: '0.88rem' }}>
                  {isIt ? dm.item.name_it : dm.item.name_en}
                </strong>
              </div>
              <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                {Math.round(dm.fitPct)}%
              </span>
            </div>
          ))}
        </section>
      </div>

      {/* 3. Solid Colorful 10 Core Values Tiles (NeoAxes v2.1 signature) */}
      <section className="oa-card">
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
          {isIt ? 'PROIEZIONE VALORICA' : 'VALUE PROJECTION'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
          {isIt ? 'I Tuoi 10 Valori Fondamentali' : 'Your 10 Core Values'}
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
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
                  <div style={{ fontSize: '0.68rem', opacity: 0.82, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                    {cat}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 700, lineHeight: 1.25 }}>
                    {chosen}
                  </div>
                </div>
                <span className="oa-mono" style={{ fontSize: '0.88rem', fontWeight: 700, opacity: 0.95 }}>
                  {domPct}%
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. 8 Policy Issues Grid */}
      <section className="oa-card">
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
          {isIt ? 'POSIZIONI CONCRETE' : 'CONCRETE STANCES'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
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
              <div
                key={is.def.id}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--hair)',
                }}
              >
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                  {isIt ? is.def.topic_it : is.def.topic_en}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '3px 0 6px' }}>
                  <strong style={{ fontSize: '0.94rem' }}>{stance}</strong>
                  <span className="oa-mono" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                    {is.dominantPct}%
                  </span>
                </div>
                <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(47,50,47,0.14)', overflow: 'hidden' }}>
                  <div style={{ width: `${is.dominantPct}%`, height: '100%', background: is.def.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Ideal Form of Government */}
      {topGov && (
        <section className="oa-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '1rem' }}>
            <div>
              <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
                {isIt ? 'ARCHITETTURA ISTITUZIONALE' : 'INSTITUTIONAL ARCHITECTURE'}
              </span>
              <h2 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '28px' }}>
                {isIt ? 'Forma di Governo Ideale' : 'Ideal Form of Government'}
              </h2>
            </div>
            <span className="oa-pill" style={{ fontWeight: 700, color: 'var(--ink)' }}>
              {isIt ? topGov.government.category_it : topGov.government.category_en} · {Math.round(topGov.fitPct)}%
            </span>
          </div>

          <div style={{ padding: '1.1rem 1.25rem', borderRadius: '16px', background: 'var(--bg-elevated)', border: '1.5px solid var(--ink)', marginBottom: '1rem' }}>
            <strong style={{ fontSize: '1.2rem' }}>
              {isIt ? topGov.government.name_it : topGov.government.name_en}
            </strong>
            <p className="oa-muted" style={{ margin: '6px 0 12px', fontSize: '0.94rem' }}>
              {isIt ? topGov.government.summary_it : topGov.government.summary_en}
            </p>
            <div className="oa-grid-3" style={{ gap: '12px', fontSize: '0.84rem' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                  {isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}
                </div>
                {isIt ? topGov.government.institutions_it : topGov.government.institutions_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                  {isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}
                </div>
                {isIt ? topGov.government.checks_it : topGov.government.checks_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                  {isIt ? 'RIFERIMENTI' : 'EXAMPLES'}
                </div>
                {isIt ? topGov.government.examples_it : topGov.government.examples_en}
              </div>
            </div>
          </div>

          <div className="oa-grid-2" style={{ gap: '12px' }}>
            {rankedGovs.slice(1, 3).map((item, idx) => (
              <div key={item.government.id} style={{ padding: '0.85rem 1rem', borderRadius: '14px', background: 'var(--bg-elevated)', border: '1px solid var(--hair)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <strong>{idx + 2}. {isIt ? item.government.name_it : item.government.name_en}</strong>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>{Math.round(item.fitPct)}%</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '3px' }}>
                  {isIt ? item.government.category_it : item.government.category_en}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. 12 Analytical Sub-Axes */}
      <section className="oa-card">
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
          {isIt ? 'SOTTOCATEGORIE ANALITICHE' : 'ANALYTICAL SUBCATEGORIES'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
          {isIt ? '12 Sottocategorie per Dominio' : '12 Domain Sub-Axes'}
        </h2>
        <div className="oa-grid-2" style={{ gap: '16px' }}>
          {DOMAINS.map((domain) => {
            const items = subAxes.filter((s) => s.def.domain === domain);
            return (
              <div key={domain} style={{ padding: '1rem', borderRadius: '16px', background: 'var(--bg-elevated)', border: '1px solid var(--hair)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="oa-mono" style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                  {isIt ? DOMAIN_META[domain].it.toUpperCase() : DOMAIN_META[domain].en.toUpperCase()}
                </div>
                {items.map((sa) => (
                  <div key={sa.def.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600 }}>{isIt ? sa.def.name_it : sa.def.name_en}</span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                        {sa.score >= 0 ? '+' : ''}{sa.score.toFixed(0)}
                      </span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(47,50,47,0.14)', position: 'relative', overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: sa.score >= 0 ? '50%' : `${sa.pct}%`, width: `${Math.abs(sa.pct - 50)}%`, background: sa.def.color }} />
                      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: 'rgba(47,50,47,0.3)' }} />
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

      {/* 7. Ideal Cabinet + Opposites */}
      <section className="oa-card">
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
          {isIt ? 'GOVERNO IDEALE' : 'IDEAL CABINET'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
          {isIt ? 'I 5 Ministeri del Tuo Gabinetto' : 'Your 5-Seat Ideal Cabinet'}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '12px' }}>
          {cabinet.map((seat) => (
            <div key={seat.seat_id} style={{ padding: '0.9rem', borderRadius: '14px', background: 'var(--bg-elevated)', border: '1px solid var(--hair)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.2 }}>{seat.anchor.thinker_name}</div>
                  <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>{Math.round(seat.confidenceScore)}%</div>
                </div>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>{seat.anchor.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="oa-card">
        <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
          {isIt ? 'CONTRASTO EPISTEMICO' : 'EPISTEMIC CONTRAST'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
          {isIt ? 'I Tuoi Poli Opposti' : 'Ideological Opposites'}
        </h2>
        <div className="oa-grid-2" style={{ gap: '14px' }}>
          {opposites.anchor && (
            <div style={{ padding: '1rem', borderRadius: '14px', background: 'var(--bg-elevated)', borderLeft: '3px solid var(--accent-crimson)' }}>
              <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>{isIt ? 'IDEOLOGIA PIÙ LONTANA' : 'FARTHEST IDEOLOGY'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong>{opposites.anchor.anchor.label} ({opposites.anchor.anchor.thinker_name})</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--accent-crimson)' }}>{opposites.anchorDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {opposites.anchorTopAxes.map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
          {opposites.system && (
            <div style={{ padding: '1rem', borderRadius: '14px', background: 'var(--bg-elevated)', borderLeft: '3px solid var(--accent-crimson)' }}>
              <div className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>{isIt ? 'SISTEMA PIÙ LONTANO' : 'FARTHEST SYSTEM'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '4px' }}>
                <strong>{isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en}</strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--accent-crimson)' }}>{opposites.systemDivergencePct}%</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {opposites.systemTopAxes.map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`).join(' · ')}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
