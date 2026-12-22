import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import coreAxes from '@/data/axes/core_axes.json';
import { AxisDefinition, CORE_AXES_ORDER } from '@/engine/dag/types';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface UncertaintyBoundaryProps {
  positions: Float64Array;
  doubt: Float64Array;
}

const AXES_BY_NAME = new Map<string, AxisDefinition>(
  (coreAxes as AxisDefinition[]).map((a) => [a.name, a])
);

/**
 * Modern color-coded Dual-State Axis Coordinates card matching the white-card
 * editorial dossier system. Displays position P_i, epistemic doubt interval D_i,
 * and dominant pole percentage for all 6 foundational axes.
 */
export function UncertaintyBoundary({ positions, doubt }: UncertaintyBoundaryProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;

  return (
    <div
      className="oa-card"
      style={{
        background: 'rgba(255, 255, 255, 0.78)',
        border: '1px solid var(--hair-strong)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div>
        <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#1D4B3B', fontWeight: 700, letterSpacing: '0.07em' }}>
          {isIt ? '— VETTORI DUAL-STATE' : '— DUAL-STATE VECTORS'}
        </div>
        <h3 style={{ margin: '2px 0 0', fontSize: '1.08rem', color: '#111827' }}>
          {t.dualStateTitle}
        </h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {CORE_AXES_ORDER.map((axisName, idx) => {
          const def = AXES_BY_NAME.get(axisName);
          const it = isIt ? AXIS_IT[axisName] : null;
          const pos = positions[idx] ?? 0;
          const d = doubt[idx] ?? 100;
          const posPct = ((pos + 100) / 200) * 100;
          const domPct = Math.round(((Math.abs(pos) + 100) / 200) * 100);
          const halfBandPct = (d / 200) * 45;
          const bandLeft = Math.max(0, posPct - halfBandPct);
          const bandWidth = Math.min(100 - bandLeft, halfBandPct * 2);
          const color = AXIS_COLORS[axisName] ?? AXIS_COLORS.Sovereignty;
          const domPole =
            pos >= 0
              ? it?.positive_pole ?? def?.positive_pole
              : it?.negative_pole ?? def?.negative_pole;

          return (
            <div
              key={axisName}
              style={{
                padding: '10px 12px',
                borderRadius: '12px',
                background: '#F6F7F5',
                border: '1px solid #E5E7EB',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '6px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '7px',
                      background: color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AxisIcon axis={axisName} size={13} color="#FFFFFF" strokeWidth={2.2} />
                  </span>
                  <strong style={{ fontSize: '0.88rem', color: '#111827' }}>
                    {it ? it.name : axisName}
                  </strong>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: color,
                      background: `${color}15`,
                      padding: '1px 7px',
                      borderRadius: '999px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {domPole}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexShrink: 0 }}>
                  <span className="oa-mono" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#111827' }}>
                    {domPct}%
                  </span>
                  <span className="oa-mono" style={{ fontSize: '0.68rem', color: '#6B7280' }}>
                    P{pos >= 0 ? `+${pos.toFixed(0)}` : pos.toFixed(0)} · D{d.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div
                style={{
                  position: 'relative',
                  height: '9px',
                  borderRadius: '999px',
                  background: '#E5E7EB',
                  overflow: 'hidden',
                }}
              >
                {/* Doubt interval band */}
                <div
                  style={{
                    position: 'absolute',
                    left: `${bandLeft}%`,
                    width: `${bandWidth}%`,
                    top: 0,
                    bottom: 0,
                    background: `${color}38`,
                  }}
                />
                {/* Signed fill from center */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: pos >= 0 ? '50%' : `${posPct}%`,
                    width: `${Math.abs(posPct - 50)}%`,
                    background: color,
                    borderRadius: '999px',
                  }}
                />
                {/* Center neutral tick */}
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    bottom: 0,
                    width: '1.5px',
                    background: 'rgba(17, 24, 39, 0.45)',
                  }}
                />
                {/* Position handle */}
                <div
                  style={{
                    position: 'absolute',
                    left: `calc(${posPct}% - 4.5px)`,
                    top: '0px',
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    background: '#111827',
                    border: '1.5px solid #FFFFFF',
                  }}
                />
              </div>

              {def && (
                <div
                  className="oa-mono"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.67rem',
                    color: '#6B7280',
                    marginTop: '4px',
                  }}
                >
                  <span>{it ? it.negative_pole : def.negative_pole}</span>
                  <span>{it ? it.positive_pole : def.positive_pole}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
