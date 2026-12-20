import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import coreValuesData from '@/data/values/core_values.json';
import subAxesData from '@/data/values/sub_axes.json';
import {
  AnchorMatch,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import {
  CoreValueDef,
  FormOfGovernment,
  SubAxisDef,
  SubAxisDomain,
  SystemVectorRef,
  buildIdealCabinet,
  computeCoreValues,
  computeFarthestOpposites,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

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
  const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
  const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* 1. Ideal Form of Government */}
      {topGov && (
        <section className="oa-card">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '12px',
              marginBottom: '1rem',
            }}
          >
            <div>
              <span
                className="oa-mono"
                style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}
              >
                {isIt ? 'ARCHITETTURA ISTITUZIONALE' : 'INSTITUTIONAL ARCHITECTURE'}
              </span>
              <h2 className="oa-serif" style={{ margin: '2px 0 0', fontSize: '28px' }}>
                {isIt ? 'Forma di Governo Ideale' : 'Ideal Form of Government'}
              </h2>
            </div>
            <span
              className="oa-pill"
              style={{ fontWeight: 700, color: 'var(--ink)', borderColor: 'var(--hair-strong)' }}
            >
              {isIt ? topGov.government.category_it : topGov.government.category_en} ·{' '}
              {Math.round(topGov.fitPct)}%
            </span>
          </div>

          <div
            style={{
              padding: '1.15rem 1.25rem',
              borderRadius: '16px',
              background: 'var(--bg-elevated)',
              border: '1.5px solid var(--ink)',
              marginBottom: '1rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: '8px',
                marginBottom: '6px',
              }}
            >
              <strong style={{ fontSize: '1.2rem' }}>
                {isIt ? topGov.government.name_it : topGov.government.name_en}
              </strong>
              <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                {Math.round(topGov.fitPct)}% {isIt ? 'compatibilità' : 'fit'}
              </span>
            </div>
            <p className="oa-muted" style={{ margin: '0 0 12px', fontSize: '0.94rem' }}>
              {isIt ? topGov.government.summary_it : topGov.government.summary_en}
            </p>
            <div className="oa-grid-3" style={{ gap: '12px', fontSize: '0.84rem' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginBottom: '2px' }}>
                  {isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}
                </div>
                {isIt ? topGov.government.institutions_it : topGov.government.institutions_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginBottom: '2px' }}>
                  {isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}
                </div>
                {isIt ? topGov.government.checks_it : topGov.government.checks_en}
              </div>
              <div>
                <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)', marginBottom: '2px' }}>
                  {isIt ? 'RIFERIMENTI' : 'EXAMPLES'}
                </div>
                {isIt ? topGov.government.examples_it : topGov.government.examples_en}
              </div>
            </div>
          </div>

          <div className="oa-grid-2" style={{ gap: '12px' }}>
            {rankedGovs.slice(1, 3).map((item, idx) => (
              <div
                key={item.government.id}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '14px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--hair)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <strong>
                    {idx + 2}. {isIt ? item.government.name_it : item.government.name_en}
                  </strong>
                  <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                    {Math.round(item.fitPct)}%
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '3px' }}>
                  {isIt ? item.government.category_it : item.government.category_en} —{' '}
                  {isIt ? item.government.summary_it : item.government.summary_en}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. 10 Core Values (NeoAxes-inspired) */}
      <section className="oa-card">
        <span
          className="oa-mono"
          style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}
        >
          {isIt ? 'PROIEZIONE VALORICA' : 'VALUE PROJECTION'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 4px', fontSize: '28px' }}>
          {isIt ? '10 Valori Fondamentali' : '10 Core Values'}
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 1.1rem', fontSize: '0.9rem' }}>
          {isIt
            ? 'Derivazione pesata sul dubbio dai tuoi sei assi principali senza domande aggiuntive.'
            : 'Doubt-weighted projections derived directly from your six core axes.'}
        </p>

        <div className="oa-grid-2" style={{ gap: '14px' }}>
          {coreValues.map((cv) => {
            const dominantPositive = cv.score >= 0;
            const dominantPct = dominantPositive ? cv.pct : 100 - cv.pct;
            const dominantLabel = dominantPositive
              ? isIt ? cv.def.pos_label_it : cv.def.pos_label_en
              : isIt ? cv.def.neg_label_it : cv.def.neg_label_en;
            const leftLabel = isIt ? cv.def.neg_label_it : cv.def.neg_label_en;
            const rightLabel = isIt ? cv.def.pos_label_it : cv.def.pos_label_en;

            return (
              <div
                key={cv.def.id}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '14px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--hair)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '8px',
                    marginBottom: '6px',
                  }}
                >
                  <strong style={{ fontSize: '0.92rem' }}>
                    {isIt ? cv.def.name_it : cv.def.name_en}
                  </strong>
                  <span className="oa-mono" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    {dominantPct}% {dominantLabel}
                  </span>
                </div>

                <div
                  style={{
                    width: '100%',
                    height: '8px',
                    borderRadius: '999px',
                    background: 'rgba(47, 50, 47, 0.14)',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: dominantPositive ? '50%' : `${cv.pct}%`,
                      width: `${Math.abs(cv.pct - 50)}%`,
                      background: cv.def.color,
                      borderRadius: '999px',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      bottom: 0,
                      width: '1.5px',
                      background: 'rgba(47, 50, 47, 0.35)',
                    }}
                  />
                </div>

                <div
                  className="oa-mono"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.68rem',
                    color: 'var(--quiet)',
                    marginTop: '5px',
                  }}
                >
                  <span>{leftLabel}</span>
                  <span>{rightLabel}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. 12 Analytical Sub-Axes grouped by domain */}
      <section className="oa-card">
        <span
          className="oa-mono"
          style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}
        >
          {isIt ? 'SOTTOCATEGORIE ANALITICHE' : 'ANALYTICAL SUBCATEGORIES'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
          {isIt ? '12 Sottocategorie per Dominio' : '12 Domain Sub-Axes'}
        </h2>

        <div className="oa-grid-2" style={{ gap: '16px' }}>
          {DOMAINS.map((domain) => {
            const items = subAxes.filter((s) => s.def.domain === domain);
            return (
              <div
                key={domain}
                style={{
                  padding: '1rem 1.1rem',
                  borderRadius: '16px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--hair)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div className="oa-mono" style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.06em' }}>
                  {isIt ? DOMAIN_META[domain].it.toUpperCase() : DOMAIN_META[domain].en.toUpperCase()}
                </div>
                {items.map((sa) => (
                  <div key={sa.def.id}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '8px',
                        fontSize: '0.84rem',
                        marginBottom: '4px',
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>
                        {isIt ? sa.def.name_it : sa.def.name_en}
                      </span>
                      <span className="oa-mono" style={{ fontSize: '0.76rem', color: 'var(--quiet)' }}>
                        {sa.score >= 0 ? '+' : ''}
                        {sa.score.toFixed(0)}
                      </span>
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: '6px',
                        borderRadius: '999px',
                        background: 'rgba(47, 50, 47, 0.14)',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          left: sa.score >= 0 ? '50%' : `${sa.pct}%`,
                          width: `${Math.abs(sa.pct - 50)}%`,
                          background: sa.def.color,
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: 0,
                          bottom: 0,
                          width: '1px',
                          background: 'rgba(47, 50, 47, 0.3)',
                        }}
                      />
                    </div>
                    <div
                      className="oa-mono"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.66rem',
                        color: 'var(--quiet)',
                        marginTop: '2px',
                      }}
                    >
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

      {/* 4. Ideal Cabinet (5 distinct thinkers) */}
      <section className="oa-card">
        <span
          className="oa-mono"
          style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}
        >
          {isIt ? 'GOVERNO IDEALE' : 'IDEAL CABINET'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 4px', fontSize: '28px' }}>
          {isIt ? 'I 5 Ministeri del Tuo Gabinetto' : 'Your 5-Seat Ideal Cabinet'}
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 1.1rem', fontSize: '0.9rem' }}>
          {isIt
            ? 'Cinque pensatori distinti selezionati in base al peso specifico di ciascun portafoglio.'
            : 'Five distinct thinkers selected using portfolio-specific axis weights.'}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
            gap: '12px',
          }}
        >
          {cabinet.map((seat) => (
            <div
              key={seat.seat_id}
              style={{
                padding: '0.9rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--hair)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                className="oa-mono"
                style={{ fontSize: '0.68rem', color: 'var(--quiet)', letterSpacing: '0.05em' }}
              >
                {isIt ? seat.title_it.toUpperCase() : seat.title_en.toUpperCase()}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={`${BASE_PATH}/portraits/${seat.anchor.anchor_id}.jpg`}
                  alt={seat.anchor.thinker_name}
                  width={46}
                  height={46}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '10px',
                    objectFit: 'cover',
                    objectPosition: 'top center',
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.2 }}>
                    {seat.anchor.thinker_name}
                  </div>
                  <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>
                    {Math.round(seat.confidenceScore)}% {isIt ? 'affinità' : 'fit'}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--quiet)', lineHeight: 1.35 }}>
                {seat.anchor.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Ideological Opposites */}
      <section className="oa-card">
        <span
          className="oa-mono"
          style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}
        >
          {isIt ? 'CONTRASTO EPISTEMICO' : 'EPISTEMIC CONTRAST'}
        </span>
        <h2 className="oa-serif" style={{ margin: '2px 0 1rem', fontSize: '28px' }}>
          {isIt ? 'I Tuoi Poli Opposti' : 'Ideological Opposites'}
        </h2>

        <div className="oa-grid-2" style={{ gap: '14px' }}>
          {opposites.anchor && (
            <div
              style={{
                padding: '1rem 1.15rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                borderLeft: '3px solid var(--accent-crimson)',
              }}
            >
              <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                {isIt ? 'IDEOLOGIA PIÙ LONTANA' : 'FARTHEST IDEOLOGY'}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '8px',
                  marginTop: '4px',
                }}
              >
                <strong style={{ fontSize: '1.05rem' }}>
                  {opposites.anchor.anchor.label} ({opposites.anchor.anchor.thinker_name})
                </strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--accent-crimson)' }}>
                  {opposites.anchorDivergencePct}% {isIt ? 'distanza' : 'apart'}
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {isIt ? 'Assi di maggiore attrito: ' : 'Top diverging axes: '}
                {opposites.anchorTopAxes
                  .map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`)
                  .join(' · ')}
              </div>
            </div>
          )}

          {opposites.system && (
            <div
              style={{
                padding: '1rem 1.15rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                borderLeft: '3px solid var(--accent-crimson)',
              }}
            >
              <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                {isIt ? 'SISTEMA POLITICO PIÙ LONTANO' : 'FARTHEST POLITICAL SYSTEM'}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '8px',
                  marginTop: '4px',
                }}
              >
                <strong style={{ fontSize: '1.05rem' }}>
                  {isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en}
                </strong>
                <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--accent-crimson)' }}>
                  {opposites.systemDivergencePct}% {isIt ? 'distanza' : 'apart'}
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '6px' }}>
                {isIt ? 'Assi di maggiore attrito: ' : 'Top diverging axes: '}
                {opposites.systemTopAxes
                  .map((ax) => `${isIt ? AXIS_IT[ax.axis].name : ax.axis} (Δ${Math.round(ax.gap)})`)
                  .join(' · ')}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
