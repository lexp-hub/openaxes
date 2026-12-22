import { CORE_AXES_ORDER } from '@/engine/dag/types';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface SpiderTopologyProps {
  positions: Float64Array;
  doubt: Float64Array;
}

const VERTEX_COLORS = ['#2563EB', '#DC2626', '#059669', '#7C3AED', '#D97706', '#0D9488'];

/** Modern 6-axis hexagonal radar profile with translucent doubt envelope. */
export function SpiderTopology({ positions, doubt }: SpiderTopologyProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;
  const size = 400;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 136;
  const count = CORE_AXES_ORDER.length;

  const valToRadius = (v: number) => ((v + 100) / 200) * (maxR * 0.84) + maxR * 0.16;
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
    <div
      className="oa-card"
      style={{
        background: 'rgba(255, 255, 255, 0.78)',
        border: '1px solid var(--hair-strong)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '0.75rem',
        }}
      >
        <div>
          <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#1D4B3B', fontWeight: 700, letterSpacing: '0.07em' }}>
            {isIt ? '— PROFILO RADAR' : '— RADAR PROFILE'}
          </div>
          <h3 style={{ margin: '2px 0 0', fontSize: '1.08rem', color: '#111827' }}>{t.polarTitle}</h3>
        </div>
        <span
          className="oa-mono"
          style={{
            fontSize: '0.74rem',
            padding: '4px 10px',
            borderRadius: '999px',
            background: '#ECFDF5',
            color: '#065F46',
            fontWeight: 700,
          }}
        >
          {t.polarSub}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          style={{ width: '100%', maxWidth: '390px', height: 'auto' }}
          role="img"
          aria-label="6-axis ideological radar profile"
        >
          {ringValues.map((rv) => (
            <polygon
              key={rv}
              points={buildPolygon(CORE_AXES_ORDER.map(() => valToRadius(rv)))}
              fill={rv === 100 ? '#F9FAFB' : 'none'}
              stroke={rv === 0 ? '#9CA3AF' : '#E5E7EB'}
              strokeDasharray={rv === 0 ? '4 3' : undefined}
              strokeWidth={rv === 0 ? 1.3 : 1}
            />
          ))}

          {CORE_AXES_ORDER.map((axis, i) => {
            const a = angleFor(i);
            const x2 = cx + maxR * Math.cos(a);
            const y2 = cy + maxR * Math.sin(a);
            const lx = cx + (maxR + 30) * Math.cos(a);
            const ly = cy + (maxR + 24) * Math.sin(a);
            const label = isIt ? AXIS_IT[axis].name : axis;

            return (
              <g key={axis}>
                <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#E5E7EB" strokeWidth="1" />
                <text
                  x={lx}
                  y={ly}
                  fill="#1F2937"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily='-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif'
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Uncertainty outer & inner bands */}
          <polygon
            points={buildPolygon(upperRadii)}
            fill="rgba(16, 185, 129, 0.1)"
            stroke="rgba(16, 185, 129, 0.4)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <polygon
            points={buildPolygon(lowerRadii)}
            fill="#FFFFFF"
            fillOpacity="0.55"
            stroke="rgba(16, 185, 129, 0.25)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Primary Position Vector */}
          <polygon
            points={buildPolygon(posRadii)}
            fill="rgba(29, 75, 59, 0.22)"
            stroke="#1D4B3B"
            strokeWidth="2.4"
          />

          {posRadii.map((r, i) => {
            const a = angleFor(i);
            return (
              <circle
                key={CORE_AXES_ORDER[i]}
                cx={cx + r * Math.cos(a)}
                cy={cy + r * Math.sin(a)}
                r={5.5}
                fill={VERTEX_COLORS[i % VERTEX_COLORS.length]}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            );
          })}
        </svg>
      </div>

      <p style={{ margin: '0.5rem 0 0', fontSize: '0.78rem', color: '#6B7280' }}>{t.polarDesc}</p>
    </div>
  );
}
