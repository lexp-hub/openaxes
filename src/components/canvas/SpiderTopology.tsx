import { CORE_AXES_ORDER } from '@/engine/dag/types';
import { useThemeStore } from '@/engine/state/useTheme';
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
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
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

  const outerFill = isDark ? '#1A2320' : '#F4F6F2';
  const gridStroke = isDark ? 'rgba(220,232,225,0.12)' : '#E2E7E0';
  const zeroStroke = isDark ? 'rgba(220,232,225,0.28)' : '#94A097';
  const labelFill = isDark ? '#E3EBE6' : '#1F2937';
  const polyFill = isDark ? 'rgba(142, 179, 160, 0.2)' : 'rgba(35, 71, 57, 0.16)';
  const polyStroke = isDark ? '#8EB3A0' : '#234739';
  const lowerFill = isDark ? '#171F1C' : '#FCFDFC';

  return (
    <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <h3 style={{ margin: 0, fontSize: '1.12rem', color: 'var(--ink-strong)' }}>{t.polarTitle}</h3>
        <span
          className="oa-mono"
          style={{
            fontSize: '0.74rem',
            padding: '4px 10px',
            borderRadius: '999px',
            background: 'var(--brand-soft)',
            color: 'var(--accent-em)',
            fontWeight: 600,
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
              fill={rv === 100 ? outerFill : 'none'}
              stroke={rv === 0 ? zeroStroke : gridStroke}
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
                <line x1={cx} y1={cy} x2={x2} y2={y2} stroke={gridStroke} strokeWidth="1" />
                <text
                  x={lx}
                  y={ly}
                  fill={labelFill}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--sans)"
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
            fill={isDark ? 'rgba(142, 179, 160, 0.14)' : 'rgba(35, 71, 57, 0.08)'}
            stroke={isDark ? 'rgba(142, 179, 160, 0.42)' : 'rgba(35, 71, 57, 0.32)'}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <polygon
            points={buildPolygon(lowerRadii)}
            fill={lowerFill}
            fillOpacity="0.5"
            stroke={isDark ? 'rgba(142, 179, 160, 0.28)' : 'rgba(35, 71, 57, 0.22)'}
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Primary Position Vector */}
          <polygon
            points={buildPolygon(posRadii)}
            fill={polyFill}
            stroke={polyStroke}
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
                stroke={isDark ? '#15201B' : '#FFFFFF'}
                strokeWidth="2"
              />
            );
          })}
        </svg>
      </div>

      <p className="oa-muted" style={{ margin: '0.5rem 0 0', fontSize: '0.8rem' }}>
        {t.polarDesc}
      </p>
    </div>
  );
}
