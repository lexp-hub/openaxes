import { AxisSvgGlyph } from '@/components/icons/AxisIcon';
import { CORE_AXES_ORDER, type AxisName } from '@/engine/dag/types';
import { useThemeStore } from '@/engine/state/useTheme';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface SpiderTopologyProps {
  positions: Float64Array;
  doubt: Float64Array;
}

const VERTEX_COLORS: Record<AxisName, { light: string; dark: string }> = {
  Sovereignty: { light: '#3B6B8C', dark: '#7CA8C7' },
  Economy: { light: '#B35243', dark: '#D68375' },
  Culture: { light: '#2D6F5B', dark: '#7FB3A1' },
  Progress: { light: '#6B548A', dark: '#A690C4' },
  Ecology: { light: '#46784B', dark: '#88BA8D' },
  Justice: { light: '#A67632', dark: '#D4A968' },
};

/** Circular 6-axis polar radar with radial gradient fill, subtle halo, and SVG axis glyphs. */
export function SpiderTopology({ positions, doubt }: SpiderTopologyProps) {
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;
  const size = 440;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 128;
  const count = CORE_AXES_ORDER.length;

  const valToRadius = (v: number) => ((v + 100) / 200) * (maxR * 0.86) + maxR * 0.14;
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

  const ringSteps = [0.25, 0.5, 0.75, 1];

  const outerFill = isDark ? '#141D19' : '#F4F6F2';
  const gridStroke = isDark ? 'rgba(220,232,225,0.1)' : 'rgba(21,37,30,0.09)';
  const zeroStroke = isDark ? 'rgba(220,232,225,0.24)' : 'rgba(21,37,30,0.22)';
  const labelFill = isDark ? '#E8EFE9' : '#182620';
  const pctFill = isDark ? '#9EB0A4' : '#56635B';
  const polyStroke = isDark ? '#8EB3A0' : '#234739';
  const gradId = isDark ? 'oa-radar-grad-dark' : 'oa-radar-grad-light';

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
        <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 600, color: 'var(--ink-strong)' }}>{t.polarTitle}</h3>
        <span className="oa-kicker" style={{ fontSize: '10.5px' }}>
          {t.polarSub}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', flex: 1, alignItems: 'center' }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          style={{ width: '100%', maxWidth: '410px', height: 'auto' }}
          role="img"
          aria-label="6-axis ideological radar profile"
        >
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isDark ? '#8EB3A0' : '#234739'} stopOpacity={isDark ? 0.34 : 0.24} />
              <stop offset="100%" stopColor={isDark ? '#8EB3A0' : '#234739'} stopOpacity={isDark ? 0.08 : 0.06} />
            </radialGradient>
          </defs>

          {/* 4 crisp concentric circular guide rings */}
          {ringSteps.map((step) => {
            const r = maxR * step;
            const isCenter = step === 0.5;
            return (
              <circle
                key={step}
                cx={cx}
                cy={cy}
                r={r}
                fill={step === 1 ? outerFill : 'none'}
                stroke={isCenter ? zeroStroke : gridStroke}
                strokeDasharray={isCenter ? '3 3' : undefined}
                strokeWidth={isCenter ? 1.2 : 1}
              />
            );
          })}

          {/* 6 clean radial spokes */}
          {CORE_AXES_ORDER.map((axis, i) => {
            const a = angleFor(i);
            const x2 = cx + maxR * Math.cos(a);
            const y2 = cy + maxR * Math.sin(a);
            return <line key={`spoke-${axis}`} x1={cx} y1={cy} x2={x2} y2={y2} stroke={gridStroke} strokeWidth="1" />;
          })}

          {/* Subtle translucent uncertainty halo */}
          <polygon
            points={buildPolygon(upperRadii)}
            fill={isDark ? 'rgba(142, 179, 160, 0.12)' : 'rgba(35, 71, 57, 0.07)'}
            stroke={isDark ? 'rgba(142, 179, 160, 0.34)' : 'rgba(35, 71, 57, 0.24)'}
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Primary Position Vector with radial gradient */}
          <polygon
            points={buildPolygon(posRadii)}
            fill={`url(#${gradId})`}
            stroke={polyStroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Harmonized vertex dots */}
          {posRadii.map((r, i) => {
            const a = angleFor(i);
            const axis = CORE_AXES_ORDER[i]!;
            const vCol = isDark ? VERTEX_COLORS[axis].dark : VERTEX_COLORS[axis].light;
            return (
              <circle
                key={`dot-${axis}`}
                cx={cx + r * Math.cos(a)}
                cy={cy + r * Math.sin(a)}
                r={5}
                fill={vCol}
                stroke={isDark ? '#141D19' : '#FFFFFF'}
                strokeWidth="2"
              />
            );
          })}

          {/* Perimeter SVG axis glyphs + labels + tabular % */}
          {CORE_AXES_ORDER.map((axis, i) => {
            const a = angleFor(i);
            const posVal = positions[i] ?? 0;
            const pct = Math.round(((posVal + 100) / 200) * 100);
            const vCol = isDark ? VERTEX_COLORS[axis].dark : VERTEX_COLORS[axis].light;
            const label = isIt ? AXIS_IT[axis].name : axis;
            const chipR = maxR + 48;
            const lx = cx + chipR * Math.cos(a);
            const ly = cy + chipR * Math.sin(a);
            const textAnchor =
              Math.cos(a) > 0.25 ? 'start' : Math.cos(a) < -0.25 ? 'end' : 'middle';
            const tx =
              textAnchor === 'start' ? lx + 16 : textAnchor === 'end' ? lx - 16 : lx;
            const labelY = Math.sin(a) < -0.6 ? ly - 24 : Math.sin(a) > 0.6 ? ly + 22 : ly - 3;
            const pctY = labelY + 13;

            return (
              <g key={`lbl-${axis}`}>
                <circle
                  cx={lx}
                  cy={ly}
                  r="12"
                  fill={isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF'}
                  stroke={vCol}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <AxisSvgGlyph axis={axis} x={lx} y={ly} size={13} color={vCol} />
                <text
                  x={tx}
                  y={labelY}
                  fill={labelFill}
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="var(--sans)"
                  textAnchor={textAnchor}
                >
                  {label}
                </text>
                <text
                  x={tx}
                  y={pctY}
                  fill={pctFill}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--sans)"
                  textAnchor={textAnchor}
                >
                  {pct}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="oa-muted" style={{ margin: '0.25rem 0 0', fontSize: '0.8rem' }}>
        {t.polarDesc}
      </p>
    </div>
  );
}
