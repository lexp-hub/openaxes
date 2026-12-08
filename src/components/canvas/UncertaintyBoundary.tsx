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

export function UncertaintyBoundary({ positions, doubt }: UncertaintyBoundaryProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;

  return (
    <div className="oa-card">
      <h3 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>
        {t.dualStateTitle}
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {CORE_AXES_ORDER.map((axisName, idx) => {
          const def = AXES_BY_NAME.get(axisName);
          const it = locale === 'it' ? AXIS_IT[axisName] : null;
          const pos = positions[idx] ?? 0;
          const d = doubt[idx] ?? 100;
          const posPct = ((pos + 100) / 200) * 100;
          const halfBandPct = (d / 200) * 50;
          const bandLeft = Math.max(0, posPct - halfBandPct);
          const bandWidth = Math.min(100 - bandLeft, halfBandPct * 2);

          return (
            <div key={axisName}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  fontSize: '0.84rem',
                  marginBottom: '0.3rem',
                }}
              >
                <span style={{ fontWeight: 600 }}>{it ? it.name : axisName}</span>
                <span className="oa-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  P={pos >= 0 ? `+${pos.toFixed(1)}` : pos.toFixed(1)} · D={d.toFixed(1)}%
                </span>
              </div>

              <div
                style={{
                  position: 'relative',
                  height: '12px',
                  borderRadius: '999px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  overflow: 'hidden',
                }}
              >
                {/* Center line */}
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    bottom: 0,
                    width: '1px',
                    background: 'var(--border-strong)',
                  }}
                />
                {/* Doubt interval */}
                <div
                  style={{
                    position: 'absolute',
                    left: `${bandLeft}%`,
                    width: `${bandWidth}%`,
                    top: 0,
                    bottom: 0,
                    background: 'rgba(167, 139, 250, 0.3)',
                  }}
                />
                {/* Position marker */}
                <div
                  style={{
                    position: 'absolute',
                    left: `calc(${posPct}% - 4px)`,
                    top: '1px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: 'var(--accent-primary)',
                  }}
                />
              </div>

              {def && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    marginTop: '0.2rem',
                  }}
                >
                  <span>{it ? it.negative_pole : def.negative_pole} (-100)</span>
                  <span>{it ? it.positive_pole : def.positive_pole} (+100)</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
