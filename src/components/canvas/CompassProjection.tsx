import { useEffect, useRef } from 'react';
import type { AnchorMatch } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { projectToCompass } from '@/engine/math/projection';
import { AXIS_INDEX_MAP, createPositionVector } from '@/engine/math/vector';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface CompassProjectionProps {
  positions: Float64Array;
  doubt: Float64Array;
  topAnchors: AnchorMatch[];
  embedded?: boolean;
}

export function CompassProjection({
  positions,
  doubt,
  topAnchors,
  embedded = false,
}: CompassProjectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;
  const point = projectToCompass(positions);
  const meanDoubt = computeAggregateMeanDoubt(doubt);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 400;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 36;
    const inner = size - pad * 2;
    const toPx = (val: number) => pad + ((val + 100) / 200) * inner;
    // Standard compass orientation: Centralized (-Y) at TOP, Distributed (+Y) at BOTTOM
    const toPy = (val: number) => pad + ((val + 100) / 200) * inner;

    ctx.clearRect(0, 0, size, size);

    // Background quadrant grid
    ctx.fillStyle = '#faf8f3';
    ctx.fillRect(pad, pad, inner, inner);

    ctx.strokeStyle = '#e2dfd5';
    ctx.lineWidth = 1;
    for (const tick of [-50, 0, 50]) {
      const gx = toPx(tick);
      const gy = toPy(tick);
      ctx.beginPath();
      ctx.moveTo(gx, pad);
      ctx.lineTo(gx, pad + inner);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pad, gy);
      ctx.lineTo(pad + inner, gy);
      ctx.stroke();
    }

    // Primary axes
    ctx.strokeStyle = '#b5afa2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toPx(0), pad);
    ctx.lineTo(toPx(0), pad + inner);
    ctx.moveTo(pad, toPy(0));
    ctx.lineTo(pad + inner, toPy(0));
    ctx.stroke();

    // Border
    ctx.strokeRect(pad, pad, inner, inner);

    // Plot top 5 theoretical anchors projected onto the same 2D plane
    for (const match of topAnchors.slice(0, 5)) {
      const anchorVec = createPositionVector();
      for (const [axis, val] of Object.entries(match.anchor.target_vector)) {
        const idx = AXIS_INDEX_MAP[axis as keyof typeof AXIS_INDEX_MAP];
        if (idx !== undefined && typeof val === 'number') {
          anchorVec[idx] = val;
        }
      }
      const ap = projectToCompass(anchorVec);
      const ax = toPx(ap.x);
      const ay = toPy(ap.y);

      ctx.fillStyle = 'rgba(139, 18, 36, 0.8)';
      ctx.beginPath();
      ctx.arc(ax, ay, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#525a65';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(match.anchor.label.slice(0, 18), ax + 6, ay + 3);
    }

    // Respondent uncertainty radius halo
    const ux = toPx(point.x);
    const uy = toPy(point.y);
    const radius = Math.max(8, (meanDoubt / 100) * 58);

    ctx.fillStyle = 'rgba(13, 49, 40, 0.14)';
    ctx.strokeStyle = 'rgba(13, 49, 40, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(ux, uy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Respondent coordinate marker
    ctx.fillStyle = '#0d3128';
    ctx.beginPath();
    ctx.arc(ux, uy, 6, 0, Math.PI * 2);
    ctx.fill();

    // Axis labels (well-spaced outside grid): Centralized on TOP, Distributed on BOTTOM
    ctx.fillStyle = '#525a65';
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(locale === 'it' ? 'Centralizzato (-Y)' : 'Centralized (-Y)', size / 2, 16);
    ctx.fillText(locale === 'it' ? 'Distribuito (+Y)' : 'Distributed (+Y)', size / 2, size - 10);
    ctx.textAlign = 'left';
    ctx.fillText(locale === 'it' ? 'Beni Comuni (-X)' : 'Commons (-X)', pad, pad - 7);
    ctx.textAlign = 'right';
    ctx.fillText(locale === 'it' ? 'Mercati (+X)' : 'Markets (+X)', pad + inner, pad - 7);
  }, [point.x, point.y, meanDoubt, topAnchors]);

  return (
    <div
      className={embedded ? undefined : 'oa-card'}
      style={
        embedded
          ? {
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              padding: '1rem 1.1rem',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.42)',
              border: '1px solid var(--hair)',
            }
          : undefined
      }
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.5rem',
        }}
      >
        <div>
          <h3 className={embedded ? 'oa-serif' : undefined} style={{ margin: 0, fontSize: embedded ? '20px' : '1rem' }}>
            {t.compassTitle}
          </h3>
          {embedded && (
            <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)' }}>
              Generated from canopy barycenter
            </div>
          )}
        </div>
        <span className="oa-mono" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
          ({point.x.toFixed(1)}, {point.y.toFixed(1)})
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', maxWidth: embedded ? '340px' : '400px', height: 'auto', aspectRatio: '1 / 1' }}
        />
      </div>
      <p className="oa-muted" style={{ fontSize: '0.78rem', margin: '0.65rem 0 0' }}>
        Halo radius scales with aggregate epistemic doubt ({meanDoubt.toFixed(1)}%). Markers show
        closest theoretical anchors projected onto the same plane.
      </p>
    </div>
  );
}
