import { useRef } from 'react';
import { Download } from 'lucide-react';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import type { TheoreticalAnchor } from '@/engine/dag/types';
import { computeSpectrumBreakdown } from '@/engine/math/projectionsExtended';
import { useThemeStore } from '@/engine/state/useTheme';
import { SPECTRUM_PL } from '@/i18n/pl_labels';
import { L } from '@/i18n/translations';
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
  const svgRef = useRef<SVGSVGElement | null>(null);
  const specTitle = (id: string, en: string, it: string) =>
    locale === 'pl' ? (SPECTRUM_PL[id]?.title ?? en) : locale === 'it' ? it : en;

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
    ctx.fillText(L(locale, 'Political spectra · OpenAxes', 'Spettri politici · OpenAxes', 'Spektra polityczne · OpenAxes'), 40, 52);

    const serialized = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      ctx.drawImage(img, 24, 96, 390, 390);
      URL.revokeObjectURL(url);

      let y = 122;
      breakdown.forEach((row, idx) => {
        const label = specTitle(row.family.id, row.family.title_en, row.family.title_it);
        const barCol = idx === 0 ? '#234739' : '#94A39B';
        ctx.fillStyle = barCol;
        ctx.fillRect(452, y - 10, 8, 8);
        ctx.fillStyle = '#17221D';
        ctx.font = `${idx === 0 ? 700 : 500} 16px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif`;
        ctx.fillText(label, 468, y);
        ctx.fillStyle = '#5A625C';
        ctx.font = '400 13px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
        ctx.fillText(row.topAnchor.anchor.label, 468, y + 18);

        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(452, y + 26, 420, 4);
        ctx.fillStyle = barCol;
        ctx.fillRect(452, y + 26, (420 * row.scorePct) / 100, 4);

        ctx.fillStyle = '#17221D';
        ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${row.scorePct}%`, 916, y);
        ctx.textAlign = 'left';
        y += 50;
      });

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
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
        padding: 'clamp(20px, 2.8vw, 28px)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
          {L(locale, 'Political spectra', 'Spettri politici', 'Spektra polityczne')}
        </h3>

        <button
          type="button"
          className="oa-ghost-btn"
          style={{ padding: '5px 10px', border: '1px solid var(--card-border)' }}
          onClick={handleExportPng}
        >
          <Download size={13} aria-hidden="true" />
          PNG
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
          gap: '24px',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg
            ref={svgRef}
            viewBox="0 0 280 280"
            width="240"
            height="240"
            style={{ maxWidth: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label={L(locale, 'Political spectra polar rose chart', 'Grafico a rosa degli spettri politici', 'Wykres polarny spektrów politycznych')}
          >
            {/* Subtle concentric guide rings */}
            {[0.25, 0.5, 0.75, 1].map((t) => {
              const ringR = innerR + (maxR - innerR) * t;
              return (
                <circle
                  key={t}
                  cx={cx}
                  cy={cy}
                  r={ringR}
                  fill="none"
                  stroke={isDark ? 'rgba(220,232,225,0.1)' : 'rgba(21,37,30,0.08)'}
                  strokeWidth="1"
                />
              );
            })}
            {breakdown.map((entry, idx) => {
              const startDeg = idx * step + gap / 2;
              const endDeg = (idx + 1) * step - gap / 2;
              const rVal = innerR + ((maxR - innerR) * Math.max(8, entry.scorePct)) / 100;
              const alpha = idx === 0 ? 1 : Math.max(0.18, 0.52 - idx * 0.05);
              const wedgeFill = isDark
                ? idx === 0 ? '#8EB3A0' : `rgba(142, 179, 160, ${alpha.toFixed(2)})`
                : idx === 0 ? '#234739' : `rgba(35, 71, 57, ${alpha.toFixed(2)})`;
              return (
                <g key={entry.family.id}>
                  <path
                    d={wedgePath(cx, cy, innerR, maxR, startDeg, endDeg)}
                    fill={isDark ? 'rgba(220,232,225,0.04)' : 'rgba(21,37,30,0.035)'}
                  />
                  <path d={wedgePath(cx, cy, innerR, rVal, startDeg, endDeg)} fill={wedgeFill}>
                    <title>
                      {`${specTitle(entry.family.id, entry.family.title_en, entry.family.title_it)}: ${entry.scorePct}% (${entry.topAnchor.anchor.label})`}
                    </title>
                  </path>
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={innerR - 2} fill={isDark ? '#171F1C' : '#FFFFFF'} stroke={isDark ? 'rgba(220,232,225,0.14)' : 'rgba(21,37,30,0.09)'} />
            <text
              x={cx}
              y={cy - 3}
              textAnchor="middle"
              fontSize="24"
              fontWeight="700"
              fill={isDark ? '#F2F6F3' : '#15211C'}
            >
              {top.scorePct}%
            </text>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill={isDark ? '#93A69B' : '#56635B'}
            >
              {specTitle(top.family.id, top.family.title_en, top.family.title_it)}
            </text>
          </svg>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {breakdown.map((row, idx) => (
            <div
              key={row.family.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                padding: '7px 0',
                borderBottom: idx === breakdown.length - 1 ? 'none' : '1px solid var(--hair)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '7px', minWidth: 0 }}>
                  <strong
                    style={{
                      fontSize: '0.84rem',
                      fontWeight: idx === 0 ? 700 : 500,
                      color: idx === 0 ? 'var(--accent-em)' : 'var(--ink-strong)',
                    }}
                  >
                    {specTitle(row.family.id, row.family.title_en, row.family.title_it)}
                  </strong>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--quiet)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {row.topAnchor.anchor.label}
                  </span>
                </div>
                <span className="oa-mono" style={{ fontSize: '0.82rem', fontWeight: idx === 0 ? 700 : 500, color: idx === 0 ? 'var(--accent-em)' : 'var(--ink-strong)', flexShrink: 0 }}>
                  {row.scorePct}%
                </span>
              </div>
              <div style={{ height: '4px', borderRadius: '999px', background: 'var(--hair-strong)', overflow: 'hidden' }}>
                <div
                  className="oa-antenna-seg"
                  style={staggerStyle(idx, {
                    width: `${row.scorePct}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background: idx === 0 ? 'var(--accent-em)' : 'var(--quiet)',
                    opacity: idx === 0 ? 1 : 0.45,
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
