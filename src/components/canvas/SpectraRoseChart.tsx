import { useRef } from 'react';
import { Download } from 'lucide-react';
import { SpectrumBadge } from '@/components/icons/SubAxisIcon';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import type { TheoreticalAnchor } from '@/engine/dag/types';
import { computeSpectrumBreakdown } from '@/engine/math/projectionsExtended';
import { useThemeStore } from '@/engine/state/useTheme';
import { useLocaleStore } from '@/i18n/useLocale';

interface SpectraRoseChartProps {
  positions: Float64Array;
  doubt: Float64Array;
}

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];

function polarToCart(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function wedgePath(cx: number, cy: number, innerR: number, outerR: number, startDeg: number, endDeg: number) {
  const p1 = polarToCart(cx, cy, outerR, startDeg);
  const p2 = polarToCart(cx, cy, outerR, endDeg);
  const p3 = polarToCart(cx, cy, innerR, endDeg);
  const p4 = polarToCart(cx, cy, innerR, startDeg);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function SpectraRoseChart({ positions, doubt }: SpectraRoseChartProps) {
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';
  const svgRef = useRef<SVGSVGElement | null>(null);

  const breakdown = computeSpectrumBreakdown(positions, doubt, ANCHORS);
  const top = breakdown[0]!;

  const handleExportPng = () => {
    const svg = svgRef.current;
    if (!svg || typeof window === 'undefined') return;
    const width = 960;
    const height = 540;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#17221D';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    ctx.fillText(isIt ? 'Spettri politici · OpenAxes' : 'Political spectra · OpenAxes', 40, 52);

    const serialized = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      ctx.drawImage(img, 24, 96, 390, 390);
      URL.revokeObjectURL(url);

      let y = 122;
      for (const row of breakdown) {
        const label = isIt ? row.family.title_it : row.family.title_en;
        ctx.fillStyle = row.family.color;
        ctx.fillRect(452, y - 11, 12, 12);
        ctx.fillStyle = '#17221D';
        ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
        ctx.fillText(label, 474, y);
        ctx.fillStyle = '#5A625C';
        ctx.font = '400 13px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
        ctx.fillText(row.topAnchor.anchor.label, 474, y + 18);

        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(452, y + 26, 420, 5);
        ctx.fillStyle = row.family.color;
        ctx.fillRect(452, y + 26, (420 * row.scorePct) / 100, 5);

        ctx.fillStyle = '#17221D';
        ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${row.scorePct}%`, 916, y);
        ctx.textAlign = 'left';
        y += 50;
      }

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'openaxes-spectra.png';
      a.click();
    };
    img.src = url;
  };

  const cx = 140;
  const cy = 140;
  const innerR = 46;
  const maxR = 124;
  const step = 360 / breakdown.length;
  const gap = 3;
  const { ref, state } = useInView<HTMLElement>();

  return (
    <article
      ref={ref}
      data-reveal-group={state}
      className="oa-card"
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <div>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '21px', color: 'var(--ink-strong)' }}>
            {isIt ? 'Spettri politici' : 'Political spectra'}
          </h3>
          <p className="oa-muted" style={{ margin: '2px 0 0', fontSize: '0.84rem' }}>
            {isIt
              ? 'La tua affinità media e la corrente più vicina in ciascuna delle 8 famiglie.'
              : 'Your proximity and closest tradition inside each of the 8 political families.'}
          </p>
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-secondary"
          style={{ padding: '6px 12px', fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          onClick={handleExportPng}
        >
          <Download size={13} aria-hidden="true" />
          {isIt ? 'Esporta PNG' : 'Export PNG'}
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '24px',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg
            ref={svgRef}
            viewBox="0 0 280 280"
            width="280"
            height="280"
            style={{ maxWidth: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label={isIt ? 'Grafico a rosa degli spettri politici' : 'Political spectra polar rose chart'}
          >
            {breakdown.map((entry, idx) => {
              const startDeg = idx * step + gap / 2;
              const endDeg = (idx + 1) * step - gap / 2;
              const rVal = innerR + ((maxR - innerR) * Math.max(8, entry.scorePct)) / 100;
              return (
                <g key={entry.family.id}>
                  <path
                    d={wedgePath(cx, cy, innerR, maxR, startDeg, endDeg)}
                    fill={entry.family.color}
                    opacity={0.14}
                  />
                  <path
                    d={wedgePath(cx, cy, innerR, rVal, startDeg, endDeg)}
                    fill={entry.family.color}
                  >
                    <title>
                      {`${isIt ? entry.family.title_it : entry.family.title_en}: ${entry.scorePct}% (${entry.topAnchor.anchor.label})`}
                    </title>
                  </path>
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={innerR - 3} fill={isDark ? '#15201B' : '#FCFDFC'} stroke={isDark ? 'rgba(214,232,222,0.16)' : 'rgba(23,34,29,0.08)'} />
            <text
              x={cx}
              y={cy - 4}
              textAnchor="middle"
              fontSize="24"
              fontWeight="800"
              fill={isDark ? '#F2F6F3' : '#15211C'}
            >
              {top.scorePct}%
            </text>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill={isDark ? '#93A69B' : '#56635B'}
            >
              {isIt ? top.family.title_it : top.family.title_en}
            </text>
          </svg>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {breakdown.map((row, idx) => (
            <div key={row.family.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <SpectrumBadge id={row.family.id} color={row.family.color} size={22} iconSize={12} />
                  <strong style={{ fontSize: '0.86rem', color: 'var(--ink-strong)' }}>
                    {isIt ? row.family.title_it : row.family.title_en}
                  </strong>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--quiet)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {row.topAnchor.anchor.label}
                  </span>
                </div>
                <span className="oa-mono" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-strong)', flexShrink: 0 }}>
                  {row.scorePct}%
                </span>
              </div>
              <div style={{ height: '5px', borderRadius: '999px', background: 'rgba(125, 139, 130, 0.18)', overflow: 'hidden' }}>
                <div
                  className="oa-antenna-seg"
                  style={staggerStyle(idx, {
                    width: `${row.scorePct}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background: row.family.color,
                  })}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
