import { useEffect, useRef } from 'react';
import type { AnchorMatch } from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { projectToCompass } from '@/engine/math/projection';
import { AXIS_INDEX_MAP, createPositionVector } from '@/engine/math/vector';

interface CompassProjectionProps {
  positions: Float64Array;
  doubt: Float64Array;
  topAnchors: AnchorMatch[];
}

export function CompassProjection({
  positions,
  doubt,
  topAnchors,
}: CompassProjectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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
    const toPy = (val: number) => pad + ((100 - val) / 200) * inner;

    ctx.clearRect(0, 0, size, size);

    // Background quadrant grid
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(pad, pad, inner, inner);

    ctx.strokeStyle = '#1f283b';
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
    ctx.strokeStyle = '#394867';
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

      ctx.fillStyle = 'rgba(167, 139, 250, 0.75)';
      ctx.beginPath();
      ctx.arc(ax, ay, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#9aa7c0';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(match.anchor.label.slice(0, 18), ax + 6, ay + 3);
    }

    // Respondent uncertainty radius halo
    const ux = toPx(point.x);
    const uy = toPy(point.y);
    const radius = Math.max(8, (meanDoubt / 100) * 58);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(ux, uy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Respondent coordinate marker
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(ux, uy, 6, 0, Math.PI * 2);
    ctx.fill();

    // Axis labels
    ctx.fillStyle = '#9aa7c0';
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Polycentric / Pluralist (+Y)', size / 2, 20);
    ctx.fillText('Centralist / Traditional (-Y)', size / 2, size - 12);
    ctx.textAlign = 'left';
    ctx.fillText('Collective (-X)', pad, pad - 8);
    ctx.textAlign = 'right';
    ctx.fillText('Market (+X)', pad + inner, pad - 8);
  }, [point.x, point.y, meanDoubt, topAnchors]);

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
        <h3 style={{ margin: 0, fontSize: '1rem' }}>2D Orthogonal Compass Projection</h3>
        <span className="oa-mono" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)' }}>
          ({point.x.toFixed(1)}, {point.y.toFixed(1)})
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', maxWidth: '400px', height: 'auto', aspectRatio: '1 / 1' }}
        />
      </div>
      <p className="oa-muted" style={{ fontSize: '0.8rem', margin: '0.75rem 0 0' }}>
        Halo radius scales with aggregate epistemic doubt ({meanDoubt.toFixed(1)}%). Purple
        nodes represent closest theoretical anchors projected onto the same plane.
      </p>
    </div>
  );
}
