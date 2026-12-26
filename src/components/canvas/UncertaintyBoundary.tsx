import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import coreAxes from '@/data/axes/core_axes.json';
import { AxisDefinition, CORE_AXES_ORDER } from '@/engine/dag/types';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface UncertaintyBoundaryProps {
  positions: Float64Array;
  doubt: Float64Array;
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
  simulating = false,
  onToggleSimulate,
  onChangeAxis,
  onResetSimulation,
}: UncertaintyBoundaryProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;
  const view = useInView<HTMLDivElement>();

  return (
    <div
      ref={view.ref}
      data-reveal-group={simulating ? 'revealed-down' : view.state}
      className="oa-card"
      style={{
        background: 'var(--card-bg)',
        border: simulating ? '1.5px solid #1D4B3B' : '1px solid var(--card-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--ink-strong)' }}>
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
              className="oa-btn"
              style={{
                padding: '4px 11px',
                fontSize: '0.74rem',
                fontWeight: 600,
                background: simulating ? '#1D4B3B' : 'var(--card-soft)',
                borderColor: simulating ? '#1D4B3B' : 'var(--hair-strong)',
                color: simulating ? '#FFFFFF' : 'var(--ink-strong)',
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
        <p style={{ margin: '-6px 0 0', fontSize: '0.78rem', color: 'var(--brand)', fontWeight: 500 }}>
          {isIt
            ? 'Trascina gli slider per vedere aggiornarsi in tempo reale ideologia, pensatori, spettri e poster.'
            : 'Drag any slider to watch ideology matches, thinkers, spectra, and posters update live.'}
        </p>
      )}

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
                background: 'var(--card-soft)',
                border: '1px solid var(--card-border)',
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
                  <strong style={{ fontSize: '0.88rem', color: 'var(--ink-strong)' }}>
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
                  <span className="oa-mono" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-strong)' }}>
                    {domPct}%
                  </span>
                  <span className="oa-mono" style={{ fontSize: '0.68rem', color: 'var(--quiet)' }}>
                    P{pos >= 0 ? `+${pos.toFixed(0)}` : pos.toFixed(0)} · D{d.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div
                style={{
                  position: 'relative',
                  height: simulating ? '22px' : '9px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '9px',
                    borderRadius: '999px',
                    background: 'rgba(125, 139, 130, 0.24)',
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
                    className={simulating ? undefined : 'oa-antenna-seg'}
                    style={
                      simulating
                        ? {
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: pos >= 0 ? '50%' : `${posPct}%`,
                            width: `${Math.abs(posPct - 50)}%`,
                            background: color,
                            borderRadius: '999px',
                          }
                        : staggerStyle(idx, {
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: pos >= 0 ? '50%' : `${posPct}%`,
                            width: `${Math.abs(posPct - 50)}%`,
                            background: color,
                            borderRadius: '999px',
                          })
                    }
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
                  {/* Position handle (hidden when interactive thumb is active) */}
                  {!simulating && (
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
                  )}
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
                    fontSize: '0.67rem',
                    color: 'var(--quiet)',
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
