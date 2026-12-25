import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import type { RecalibrationEvent, TheoreticalAnchor } from '@/engine/dag/types';
import { computeDistinctionProfile } from '@/engine/math/projectionsExtended';
import { AXIS_IT } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface DistinctionPanelProps {
  positions: Float64Array;
  doubt: Float64Array;
  recalibrationEvents?: readonly RecalibrationEvent[];
}

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];

export function DistinctionPanel({
  positions,
  doubt,
  recalibrationEvents = [],
}: DistinctionPanelProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  const profile = computeDistinctionProfile(positions, doubt, ANCHORS, recalibrationEvents);
  const { mostUnusual, mostTypical, internalTension } = profile;

  const unusualAxisName = isIt ? AXIS_IT[mostUnusual.axis].name : mostUnusual.axis;
  const typicalAxisName = isIt ? AXIS_IT[mostTypical.axis].name : mostTypical.axis;
  const unusualPole = isIt ? mostUnusual.poleLabel_it : mostUnusual.poleLabel_en;

  const posToPct = (p: number) => Math.max(2, Math.min(98, ((p + 100) / 200) * 100));

  const unusualColor = AXIS_COLORS[mostUnusual.axis] ?? '#1D4B3B';
  const typicalColor = AXIS_COLORS[mostTypical.axis] ?? '#1D4B3B';

  const rankPct =
    mostUnusual.position >= mostUnusual.median
      ? mostUnusual.percentile
      : Math.max(1, 100 - mostUnusual.percentile);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className="oa-grid-2" style={{ gap: '14px', alignItems: 'stretch' }}>
        {/* Most unusual axis */}
        <article
          className="oa-card"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span
              className="oa-pill"
              style={{
                background: `${unusualColor}1A`,
                borderColor: `${unusualColor}44`,
                color: unusualColor,
                fontWeight: 600,
              }}
            >
              {isIt ? 'Posizione più distintiva' : 'Most unusual position'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-strong)' }}>
              <AxisIcon axis={mostUnusual.axis} size={15} color={unusualColor} />
              {unusualAxisName}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5, color: 'var(--ink)' }}>
            {isIt ? (
              <>
                Ti spingi verso <strong>{unusualPole}</strong> più del{' '}
                <strong>{rankPct}%</strong> delle ideologie nel catalogo.
              </>
            ) : (
              <>
                You lean further toward <strong>{unusualPole}</strong> than{' '}
                <strong>{rankPct}%</strong> of the ideologies in the catalog.
              </>
            )}
          </p>

          <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
            <div style={{ position: 'relative', height: '8px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)' }}>
              {/* Catalog median tick */}
              <div
                title={isIt ? 'Mediana catalogo' : 'Catalog median'}
                style={{
                  position: 'absolute',
                  left: `${posToPct(mostUnusual.median)}%`,
                  top: '-4px',
                  bottom: '-4px',
                  width: '2px',
                  background: 'var(--ink-strong)',
                  opacity: 0.45,
                }}
              />
              {/* Segment between median and user */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${Math.min(posToPct(mostUnusual.median), posToPct(mostUnusual.position))}%`,
                  width: `${Math.abs(posToPct(mostUnusual.position) - posToPct(mostUnusual.median))}%`,
                  background: unusualColor,
                  borderRadius: '999px',
                }}
              />
              {/* User dot */}
              <div
                style={{
                  position: 'absolute',
                  left: `calc(${posToPct(mostUnusual.position)}% - 6px)`,
                  top: '-2px',
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: unusualColor,
                  border: '2px solid #FFFFFF',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '6px' }}>
              <span>{isIt ? AXIS_IT[mostUnusual.axis].negative_pole : '-100'}</span>
              <span>{isIt ? 'Tacca = mediana' : 'Tick = median'}</span>
              <span>{isIt ? AXIS_IT[mostUnusual.axis].positive_pole : '+100'}</span>
            </div>
          </div>
        </article>

        {/* Most typical axis */}
        <article
          className="oa-card"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span className="oa-pill" style={{ fontWeight: 600 }}>
              {isIt ? 'Posizione più comune' : 'Most typical position'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-strong)' }}>
              <AxisIcon axis={mostTypical.axis} size={15} color={typicalColor} />
              {typicalAxisName}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5, color: 'var(--ink)' }}>
            {isIt ? (
              <>
                La tua posizione su <strong>{typicalAxisName}</strong> si colloca molto vicino alla mediana storica delle correnti analizzate.
              </>
            ) : (
              <>
                Your stance on <strong>{typicalAxisName}</strong> sits right near the median of the traditions in the catalog.
              </>
            )}
          </p>

          <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
            <div style={{ position: 'relative', height: '8px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.22)' }}>
              <div
                style={{
                  position: 'absolute',
                  left: `${posToPct(mostTypical.median)}%`,
                  top: '-4px',
                  bottom: '-4px',
                  width: '2px',
                  background: 'var(--ink-strong)',
                  opacity: 0.45,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: `calc(${posToPct(mostTypical.position)}% - 6px)`,
                  top: '-2px',
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: 'var(--ink-strong)',
                  border: '2px solid #FFFFFF',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '6px' }}>
              <span>{isIt ? AXIS_IT[mostTypical.axis].negative_pole : '-100'}</span>
              <span>{isIt ? `Scarto ${mostTypical.deviation.toFixed(0)} pt` : `Gap ${mostTypical.deviation.toFixed(0)} pts`}</span>
              <span>{isIt ? AXIS_IT[mostTypical.axis].positive_pole : '+100'}</span>
            </div>
          </div>
        </article>
      </div>

      {/* Internal tension & graft synthesis card */}
      {internalTension && (
        <article
          className="oa-card"
          style={{
            background: 'var(--card-soft)',
            border: '1px solid var(--card-border)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            padding: '16px 20px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--quiet)' }}>
              {isIt ? 'La tua tensione interna più rara' : 'Your rarest internal tension'}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <span
                className="oa-pill"
                style={{
                  borderColor: AXIS_COLORS[internalTension.axisA],
                  color: AXIS_COLORS[internalTension.axisA],
                  fontWeight: 700,
                }}
              >
                {isIt ? internalTension.poleA_it : internalTension.poleA_en}
              </span>
              <span style={{ fontWeight: 700, color: 'var(--quiet)' }}>+</span>
              <span
                className="oa-pill"
                style={{
                  borderColor: AXIS_COLORS[internalTension.axisB],
                  color: AXIS_COLORS[internalTension.axisB],
                  fontWeight: 700,
                }}
              >
                {isIt ? internalTension.poleB_it : internalTension.poleB_en}
              </span>
            </div>
          </div>

          <div style={{ flex: '1 1 280px', maxWidth: '520px' }}>
            <p style={{ margin: '0 0 8px', fontSize: '0.88rem', lineHeight: 1.48, color: 'var(--ink)' }}>
              {isIt ? (
                <>
                  Solo <strong>{internalTension.sharedCount}</strong> ideologie su {internalTension.totalAnchors} mantengono entrambe queste posizioni insieme
                  {internalTension.graftCount > 0
                    ? ` · ${internalTension.graftCount} innesti di revisione attivati nell’albero.`
                    : '.'}
                </>
              ) : (
                <>
                  Only <strong>{internalTension.sharedCount}</strong> of {internalTension.totalAnchors} ideologies hold both positions at once
                  {internalTension.graftCount > 0
                    ? ` · ${internalTension.graftCount} revision graft${internalTension.graftCount === 1 ? '' : 's'} triggered in your tree.`
                    : '.'}
                </>
              )}
            </p>
            {internalTension.matchingAnchors.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {internalTension.matchingAnchors.map((a) => (
                  <span key={a.anchor_id} className="oa-pill" style={{ fontSize: '0.73rem' }}>
                    {a.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
