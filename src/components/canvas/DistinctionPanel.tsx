import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import type { RecalibrationEvent, TheoreticalAnchor } from '@/engine/dag/types';
import { computeDistinctionProfile } from '@/engine/math/projectionsExtended';
import { AXIS_IT, AXIS_PL, L } from '@/i18n/translations';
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

  const profile = computeDistinctionProfile(positions, doubt, ANCHORS, recalibrationEvents);
  const { mostUnusual, mostTypical, internalTension } = profile;

  const unusualAxisName = L(locale, mostUnusual.axis, AXIS_IT[mostUnusual.axis].name, AXIS_PL[mostUnusual.axis].name);
  const typicalAxisName = L(locale, mostTypical.axis, AXIS_IT[mostTypical.axis].name, AXIS_PL[mostTypical.axis].name);
  const axisNegPole = (axis: typeof mostUnusual.axis) =>
    L(locale, '-100', AXIS_IT[axis].negative_pole, AXIS_PL[axis].negative_pole);
  const axisPosPole = (axis: typeof mostUnusual.axis) =>
    L(locale, '+100', AXIS_IT[axis].positive_pole, AXIS_PL[axis].positive_pole);
  const unusualPole = L(locale, mostUnusual.poleLabel_en, mostUnusual.poleLabel_it, mostUnusual.poleLabel_en);

  const posToPct = (p: number) => Math.max(2, Math.min(98, ((p + 100) / 200) * 100));

  const unusualColor = AXIS_COLORS[mostUnusual.axis] ?? '#234739';
  const typicalColor = AXIS_COLORS[mostTypical.axis] ?? '#234739';

  const rankPct =
    mostUnusual.position >= mostUnusual.median
      ? mostUnusual.percentile
      : Math.max(1, 100 - mostUnusual.percentile);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="oa-grid-2" style={{ gap: '28px 40px', alignItems: 'start' }}>
        {/* Most unusual axis */}
        <article
          className="oa-card"
          style={{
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
              {L(locale, 'Most unusual position', 'Posizione più distintiva', 'Najbardziej wyróżniająca pozycja')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-strong)' }}>
              <AxisIcon axis={mostUnusual.axis} size={15} color={unusualColor} />
              {unusualAxisName}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5, color: 'var(--ink)' }}>
            {locale === 'it' ? (
              <>
                Ti spingi verso <strong>{unusualPole}</strong> più del{' '}
                <strong>{rankPct}%</strong> delle ideologie nel catalogo.
              </>
            ) : locale === 'pl' ? (
              <>
                Skłaniasz się ku biegunowi <strong>{unusualPole}</strong> mocniej niż{' '}
                <strong>{rankPct}%</strong> ideologii w katalogu.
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
                title={L(locale, 'Catalog median', 'Mediana catalogo', 'Mediana katalogu')}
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
              <span>{axisNegPole(mostUnusual.axis)}</span>
              <span>{L(locale, 'Tick = median', 'Tacca = mediana', 'Znacznik = mediana')}</span>
              <span>{axisPosPole(mostUnusual.axis)}</span>
            </div>
          </div>
        </article>

        {/* Most typical axis */}
        <article
          className="oa-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span className="oa-pill" style={{ fontWeight: 600 }}>
              {L(locale, 'Most typical position', 'Posizione più comune', 'Najbardziej typowa pozycja')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-strong)' }}>
              <AxisIcon axis={mostTypical.axis} size={15} color={typicalColor} />
              {typicalAxisName}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5, color: 'var(--ink)' }}>
            {locale === 'it' ? (
              <>
                La tua posizione su <strong>{typicalAxisName}</strong> si colloca molto vicino alla mediana storica delle correnti analizzate.
              </>
            ) : locale === 'pl' ? (
              <>
                Twoje stanowisko na osi <strong>{typicalAxisName}</strong> znajduje się bardzo blisko mediany tradycji w katalogu.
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
              <span>{axisNegPole(mostTypical.axis)}</span>
              <span>{L(locale, `Gap ${mostTypical.deviation.toFixed(0)} pts`, `Scarto ${mostTypical.deviation.toFixed(0)} pt`, `Odchylenie ${mostTypical.deviation.toFixed(0)} pkt`)}</span>
              <span>{axisPosPole(mostTypical.axis)}</span>
            </div>
          </div>
        </article>
      </div>

      {/* Internal tension & graft synthesis strip */}
      {internalTension && (
        <article
          className="oa-card"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px 28px',
            padding: '20px 24px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--quiet)' }}>
              {L(locale, 'Your rarest internal tension', 'La tua tensione interna più rara', 'Twoje najrzadsze napięcie wewnętrzne')}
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
                {L(locale, internalTension.poleA_en, internalTension.poleA_it, internalTension.poleA_en)}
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
                {L(locale, internalTension.poleB_en, internalTension.poleB_it, internalTension.poleB_en)}
              </span>
            </div>
          </div>

          <div style={{ flex: '1 1 280px', maxWidth: '520px' }}>
            <p style={{ margin: '0 0 8px', fontSize: '0.88rem', lineHeight: 1.48, color: 'var(--ink)' }}>
              {locale === 'it' ? (
                <>
                  Solo <strong>{internalTension.sharedCount}</strong> ideologie su {internalTension.totalAnchors} mantengono entrambe queste posizioni insieme
                  {internalTension.graftCount > 0
                    ? ` · ${internalTension.graftCount} revisioni attivate nell’albero.`
                    : '.'}
                </>
              ) : locale === 'pl' ? (
                <>
                  Tylko <strong>{internalTension.sharedCount}</strong> z {internalTension.totalAnchors} ideologii łączy oba te stanowiska jednocześnie
                  {internalTension.graftCount > 0
                    ? ` · ${internalTension.graftCount} korekt w drzewie.`
                    : '.'}
                </>
              ) : (
                <>
                  Only <strong>{internalTension.sharedCount}</strong> of {internalTension.totalAnchors} ideologies hold both positions at once
                  {internalTension.graftCount > 0
                    ? ` · ${internalTension.graftCount} revision${internalTension.graftCount === 1 ? '' : 's'} triggered in your tree.`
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
