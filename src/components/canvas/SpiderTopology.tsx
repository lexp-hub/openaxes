import { CORE_AXES_ORDER } from '@/engine/dag/types';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface SpiderTopologyProps {
  positions: Float64Array;
  doubt: Float64Array;
}

export function SpiderTopology({ positions, doubt }: SpiderTopologyProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;
  const size = 420;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 145;
  const count = CORE_AXES_ORDER.length;

  // Map [-100, 100] -> [0.15 * maxR, maxR] so -100 is inner, 0 is mid, +100 is outer
  const valToRadius = (v: number) => ((v + 100) / 200) * (maxR * 0.85) + maxR * 0.15;

  const angleFor = (i: number) => (Math.PI * 2 * i) / count - Math.PI / 2;

  const buildPolygon = (radii: number[]) =>
    radii
      .map((r, i) => {
        const a = angleFor(i);
        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
      })
      .join(' ');

  const posRadii = CORE_AXES_ORDER.map((_, i) => valToRadius(positions[i] ?? 0));
  const upperRadii = CORE_AXES_ORDER.map((_, i) =>
    valToRadius(Math.min(100, (positions[i] ?? 0) + (doubt[i] ?? 0) * 0.35))
  );
  const lowerRadii = CORE_AXES_ORDER.map((_, i) =>
    valToRadius(Math.max(-100, (positions[i] ?? 0) - (doubt[i] ?? 0) * 0.35))
  );

  const ringValues = [-100, -50, 0, 50, 100];

  return (
    <div className="oa-card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.75rem',
        }}
      >
        <h3 style={{ margin: 0, fontSize: '1rem' }}>{t.polarTitle}</h3>
        <span className="oa-mono" style={{ fontSize: '0.8rem', color: 'var(--accent-secondary)' }}>
          {t.polarSub}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          style={{ width: '100%', maxWidth: '420px', height: 'auto' }}
          role="img"
          aria-label="10-axis ideological spider topology"
        >
          {ringValues.map((rv) => (
            <circle
              key={rv}
              cx={cx}
              cy={cy}
              r={valToRadius(rv)}
              fill="none"
              stroke={rv === 0 ? '#b5afa2' : '#e2dfd5'}
              strokeDasharray={rv === 0 ? '4 3' : undefined}
              strokeWidth={rv === 0 ? 1.25 : 1}
            />
          ))}

          {CORE_AXES_ORDER.map((axis, i) => {
            const a = angleFor(i);
            const x2 = cx + maxR * Math.cos(a);
            const y2 = cy + maxR * Math.sin(a);
            const lx = cx + (maxR + 24) * Math.cos(a);
            const ly = cy + (maxR + 24) * Math.sin(a);
            const shortLabel = (locale === 'it' ? AXIS_IT[axis].name : axis)
              .replace('Epistemic ', 'Ep. ')
              .replace('Information ', 'Info ')
              .replace('Resource ', 'Res. ')
              .replace('International ', 'Intl. ')
              .replace('Justice & Penal Theory', 'Justice');

            return (
              <g key={axis}>
                <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#e2dfd5" strokeWidth="1" />
                <text
                  x={lx}
                  y={ly}
                  fill="#525a65"
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          {/* Uncertainty outer band */}
          <polygon
            points={buildPolygon(upperRadii)}
            fill="rgba(91, 63, 166, 0.1)"
            stroke="rgba(91, 63, 166, 0.35)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Uncertainty inner band */}
          <polygon
            points={buildPolygon(lowerRadii)}
            fill="#ffffff"
            fillOpacity="0.45"
            stroke="rgba(91, 63, 166, 0.25)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Primary Position Vector */}
          <polygon
            points={buildPolygon(posRadii)}
            fill="rgba(13, 49, 40, 0.18)"
            stroke="#0d3128"
            strokeWidth="2"
          />

          {posRadii.map((r, i) => {
            const a = angleFor(i);
            return (
              <circle
                key={CORE_AXES_ORDER[i]}
                cx={cx + r * Math.cos(a)}
                cy={cy + r * Math.sin(a)}
                r={3.5}
                fill="#8b1224"
              />
            );
          })}
        </svg>
      </div>

      <p className="oa-muted" style={{ fontSize: '0.8rem', margin: '0.75rem 0 0' }}>
        {t.polarDesc}
      </p>
    </div>
  );
}
