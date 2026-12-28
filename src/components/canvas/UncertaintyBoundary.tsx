import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { AxisIcon } from '@/components/icons/AxisIcon';
import coreAxes from '@/data/axes/core_axes.json';
import { AxisDefinition, AxisName, CORE_AXES_ORDER } from '@/engine/dag/types';
import { useThemeStore } from '@/engine/state/useTheme';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const HARMONIZED_AXIS_COLORS: Record<AxisName, { light: string; dark: string }> = {
  Sovereignty: { light: '#3B6B8C', dark: '#7CA8C7' },
  Economy: { light: '#B35243', dark: '#D68375' },
  Culture: { light: '#2D6F5B', dark: '#7FB3A1' },
  Progress: { light: '#6B548A', dark: '#A690C4' },
  Ecology: { light: '#46784B', dark: '#88BA8D' },
  Justice: { light: '#A67632', dark: '#D4A968' },
};

interface UncertaintyBoundaryProps {
  positions: Float64Array;
  doubt: Float64Array;
  columns?: 1 | 2;
  simulating?: boolean;
  onToggleSimulate?: () => void;
  onChangeAxis?: (axisIdx: number, value: number) => void;
  onResetSimulation?: () => void;
}

const AXES_BY_NAME = new Map<string, AxisDefinition>(
  (coreAxes as AxisDefinition[]).map((a) => [a.name, a])
);

/**
 * Modern color-coded Dual-State Axis Coordinates card matching the white-card
 * editorial dossier system. Displays position P_i, epistemic doubt interval D_i,
 * and dominant pole percentage for all 6 foundational axes.
 * Optionally supports live "Simulate freely" range sliders to explore what-if profiles.
 */
export function UncertaintyBoundary({
  positions,
  doubt,
  columns = 2,
  simulating = false,
  onToggleSimulate,
  onChangeAxis,
  onResetSimulation,
}: UncertaintyBoundaryProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;

  return (
    <div
      className="oa-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        padding: 'clamp(20px, 2.4vw, 26px)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <h3 style={{ margin: 0, fontSize: '1.12rem', color: 'var(--ink-strong)' }}>
          {t.dualStateTitle}
        </h3>
        {onToggleSimulate && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {simulating && onResetSimulation && (
              <button
                type="button"
                className="oa-btn oa-btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                onClick={onResetSimulation}
              >
                <RotateCcw size={12} aria-hidden="true" />
                {isIt ? 'Ripristina' : 'Reset'}
              </button>
            )}
            <button
              type="button"
              className={simulating ? 'oa-btn oa-btn-primary' : 'oa-btn oa-btn-secondary'}
              style={{
                padding: '5px 12px',
                fontSize: '0.76rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
              onClick={onToggleSimulate}
            >
              <SlidersHorizontal size={12} aria-hidden="true" />
              {simulating
                ? isIt ? 'Esci da simulazione' : 'Done simulating'
                : isIt ? 'Simula liberamente' : 'Simulate freely'}
            </button>
          </div>
        )}
      </div>

      {simulating && (
        <p style={{ margin: '-6px 0 0', fontSize: '0.8rem', color: 'var(--accent-em)', fontWeight: 500 }}>
          {isIt
            ? 'Trascina gli slider per vedere aggiornarsi in tempo reale ideologia, pensatori, spettri e poster.'
            : 'Drag any slider to watch ideology matches, thinkers, spectra, and posters update live.'}
        </p>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            columns === 2
              ? 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))'
              : '1fr',
          gap: columns === 2 ? '18px 36px' : '0',
        }}
      >
        {CORE_AXES_ORDER.map((axisName, idx) => {
          const def = AXES_BY_NAME.get(axisName);
          const it = isIt ? AXIS_IT[axisName] : null;
          const pos = positions[idx] ?? 0;
          const d = doubt[idx] ?? 100;
          const posPct = ((pos + 100) / 200) * 100;
          const rightPct = Math.round(posPct);
          const leftPct = 100 - rightPct;
          const domPct = Math.max(leftPct, rightPct);
          const halfBandPct = (d / 200) * 45;
          const bandLeft = Math.max(0, posPct - halfBandPct);
          const bandWidth = Math.min(100 - bandLeft, halfBandPct * 2);
          const palette = HARMONIZED_AXIS_COLORS[axisName];
          const color = isDark ? palette.dark : palette.light;
          const domPole =
            pos >= 0
              ? it?.positive_pole ?? def?.positive_pole
              : it?.negative_pole ?? def?.negative_pole;

          return (
            <div
              key={axisName}
              style={{
                padding: columns === 2 ? '12px 0' : '13px 0',
                borderBottom:
                  columns === 1 && idx === CORE_AXES_ORDER.length - 1
                    ? 'none'
                    : '1px solid var(--hair)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '10px',
                  marginBottom: '8px',
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '999px',
                      background: `${color}18`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AxisIcon axis={axisName} size={13} color={color} strokeWidth={2.05} />
                  </span>
                  <strong style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
                    {it ? it.name : axisName}
                  </strong>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: '6px', flexShrink: 0, textAlign: 'right' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--quiet)' }}>
                    {domPole}
                  </span>
                  <span className="oa-mono" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {domPct}%
                  </span>
                </div>
              </div>

              <div
                style={{
                  position: 'relative',
                  height: simulating ? '22px' : '6px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '6px',
                    borderRadius: '999px',
                    background: 'var(--hair-strong)',
                    overflow: 'hidden',
                  }}
                >
                  {/* Subtle doubt interval band */}
                  <div
                    style={{
                      position: 'absolute',
                      left: `${bandLeft}%`,
                      width: `${bandWidth}%`,
                      top: 0,
                      bottom: 0,
                      background: `${color}28`,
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
                  {/* Clean center neutral tick */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      bottom: 0,
                      width: '1.5px',
                      background: 'var(--card-bg)',
                    }}
                  />
                </div>

                {simulating && onChangeAxis && (
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={1}
                    value={Math.round(pos)}
                    aria-label={it ? it.name : axisName}
                    className="oa-sim-range"
                    style={{ position: 'absolute', inset: 0 }}
                    onChange={(e) => onChangeAxis(idx, Number(e.target.value))}
                  />
                )}
              </div>

              {def && (
                <div
                  className="oa-mono"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.74rem',
                    color: 'var(--quiet)',
                    marginTop: '6px',
                  }}
                >
                  <span>
                    <strong style={{ fontWeight: leftPct >= rightPct ? 600 : 400, color: leftPct >= rightPct ? 'var(--ink-strong)' : 'var(--quiet)' }}>
                      {leftPct}%
                    </strong>{' '}
                    {it ? it.negative_pole : def.negative_pole}
                  </span>
                  <span>
                    {it ? it.positive_pole : def.positive_pole}{' '}
                    <strong style={{ fontWeight: rightPct > leftPct ? 600 : 400, color: rightPct > leftPct ? 'var(--ink-strong)' : 'var(--quiet)' }}>
                      {rightPct}%
                    </strong>
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
