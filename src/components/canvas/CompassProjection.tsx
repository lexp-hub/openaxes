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

/**
 * Modern 4-corner gradient Political Compass card with:
 * - Standard orientation (Centralized / Authority TOP, Distributed / Liberty BOTTOM)
 * - Top-5 ideological anchor dots with crisp readable pill labels
 * - 3 companion vertical spectrum bars (Trad/Prog, Coll/Mkt, Ind/Eco)
 * - 3 tinted ideological summary pills
 */
export function CompassProjection({
  positions,
  doubt,
  topAnchors,
  embedded = false,
}: CompassProjectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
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

    const pad = 34;
    const inner = size - pad * 2;
    const toPx = (val: number) => pad + ((val + 100) / 200) * inner;
    // Standard compass orientation: Centralized (-Y) at TOP, Distributed (+Y) at BOTTOM
    const toPy = (val: number) => pad + ((val + 100) / 200) * inner;

    ctx.clearRect(0, 0, size, size);

    // Smooth 4-corner color gradient matching the poster compass
    const steps = 18;
    const cw = inner / steps;
    const tl: [number, number, number] = [235, 92, 118]; // Auth-Left
    const tr: [number, number, number] = [88, 152, 235]; // Auth-Right
    const bl: [number, number, number] = [104, 206, 134]; // Lib-Left
    const br: [number, number, number] = [245, 208, 92]; // Lib-Right

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, inner, inner, 10);
    ctx.clip();
    for (let iy = 0; iy < steps; iy++) {
      const ty = iy / (steps - 1);
      for (let ix = 0; ix < steps; ix++) {
        const tx = ix / (steps - 1);
        const r = Math.round(
          (1 - tx) * (1 - ty) * tl[0] +
            tx * (1 - ty) * tr[0] +
            (1 - tx) * ty * bl[0] +
            tx * ty * br[0]
        );
        const g = Math.round(
          (1 - tx) * (1 - ty) * tl[1] +
            tx * (1 - ty) * tr[1] +
            (1 - tx) * ty * bl[1] +
            tx * ty * br[1]
        );
        const b = Math.round(
          (1 - tx) * (1 - ty) * tl[2] +
            tx * (1 - ty) * tr[2] +
            (1 - tx) * ty * bl[2] +
            tx * ty * br[2]
        );
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(pad + ix * cw, pad + iy * cw, cw + 0.8, cw + 0.8);
      }
    }
    ctx.restore();

    // Subtle gridlines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1;
    for (const tick of [-50, 50]) {
      const gx = toPx(tick);
      const gy = toPy(tick);
      ctx.beginPath();
      ctx.moveTo(gx, pad);
      ctx.lineTo(gx, pad + inner);
      ctx.moveTo(pad, gy);
      ctx.lineTo(pad + inner, gy);
      ctx.stroke();
    }

    // Center axes
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(toPx(0), pad);
    ctx.lineTo(toPx(0), pad + inner);
    ctx.moveTo(pad, toPy(0));
    ctx.lineTo(pad + inner, toPy(0));
    ctx.stroke();

    // Border
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.25)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(pad, pad, inner, inner, 10);
    ctx.stroke();

    // Plot top 5 theoretical anchors with crisp white pill labels
    ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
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

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ax, ay, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const shortLbl = match.anchor.thinker_name.split(' ').slice(-1)[0] ?? match.anchor.label.slice(0, 12);
      const tw = ctx.measureText(shortLbl).width;
      const lx = ax + tw + 16 > pad + inner ? ax - tw - 12 : ax + 7;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.roundRect(lx - 3, ay - 7, tw + 6, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'left';
      ctx.fillText(shortLbl, lx, ay + 3.2);
    }

    // Respondent uncertainty radius halo
    const ux = toPx(point.x);
    const uy = toPy(point.y);
    const radius = Math.max(10, (meanDoubt / 100) * 44);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(ux, uy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Respondent dot
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(ux, uy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ux, uy, 7.5, 0, Math.PI * 2);
    ctx.stroke();

    // Outer labels
    ctx.fillStyle = '#374151';
    ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isIt ? 'CENTRALIZZATO / AUTORITÀ' : 'AUTHORITY / CENTRALIZED', size / 2, 18);
    ctx.fillText(isIt ? 'DISTRIBUITO / LIBERTÀ' : 'LIBERTY / DISTRIBUTED', size / 2, size - 11);
    ctx.save();
    ctx.translate(15, size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isIt ? 'COMUNI (-X)' : 'COMMONS (-X)', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(size - 12, size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isIt ? 'MERCATI (+X)' : 'MARKETS (+X)', 0, 0);
    ctx.restore();
  }, [point.x, point.y, meanDoubt, topAnchors, isIt]);

  const vBars = [
    { val: positions[2] ?? 0, topLbl: 'TRAD', botLbl: 'PROG', topC: '#3B82F6', botC: '#10B981' },
    { val: positions[1] ?? 0, topLbl: 'COLL', botLbl: 'MKT', topC: '#EF4444', botC: '#0EA5E9' },
    { val: positions[4] ?? 0, topLbl: 'IND', botLbl: 'ECO', topC: '#6B7280', botC: '#22C55E' },
  ];

  const econVal = positions[1] ?? 0;
  const cultVal = positions[2] ?? 0;
  const familyLabel =
    point.x < 0 && point.y >= 0
      ? isIt ? 'Comuni Distribuiti' : 'Distributed Commons'
      : point.x < 0 && point.y < 0
      ? isIt ? 'Sinistra Central.' : 'Centralized Left'
      : point.x >= 0 && point.y >= 0
      ? isIt ? 'Mercato Libero' : 'Distributed Markets'
      : isIt ? 'Ordine Mercato' : 'Centralized Markets';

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
              background: '#FFFFFF',
              border: '1px solid #DCDFD9',
            }
          : {
              background: '#FFFFFF',
              border: '1px solid #DCDFD9',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }
      }
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        <div>
          <div className="oa-mono" style={{ fontSize: '0.68rem', color: '#6B7280', letterSpacing: '0.07em' }}>
            {isIt ? '— PROIEZIONE 2D' : '— 2D PROJECTION'}
          </div>
          <h3 style={{ margin: '2px 0 0', fontSize: '1.08rem', color: '#111827' }}>{t.compassTitle}</h3>
        </div>
        <span
          className="oa-mono"
          style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: '999px',
            background: '#F3F4F6',
            color: '#111827',
          }}
        >
          ({point.x.toFixed(0)}, {point.y.toFixed(0)})
        </span>
      </div>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center', flexWrap: 'nowrap' }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            maxWidth: '370px',
            height: 'auto',
            aspectRatio: '1 / 1',
            display: 'block',
            flex: '1 1 auto',
            minWidth: 0,
          }}
        />

        {/* Companion vertical spectrum bars */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0, paddingRight: '4px' }}>
          {vBars.map((vb) => {
            const pct = ((vb.val + 100) / 200) * 100;
            return (
              <div key={vb.topLbl} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <span className="oa-mono" style={{ fontSize: '9px', fontWeight: 700, color: '#4B5563' }}>
                  {vb.topLbl}
                </span>
                <div
                  style={{
                    width: '14px',
                    height: '210px',
                    borderRadius: '999px',
                    background: `linear-gradient(to bottom, ${vb.topC}, ${vb.botC})`,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: '-3px',
                      right: '-3px',
                      top: `calc(${pct}% - 2px)`,
                      height: '4px',
                      borderRadius: '2px',
                      background: '#111827',
                      boxShadow: '0 0 0 1.5px #FFFFFF',
                    }}
                  />
                </div>
                <span className="oa-mono" style={{ fontSize: '9px', fontWeight: 700, color: '#4B5563' }}>
                  {vb.botLbl}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Tinted summary pills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        <div style={{ padding: '8px 10px', borderRadius: '10px', background: '#F3F4F6' }}>
          <div className="oa-mono" style={{ fontSize: '9px', color: '#6B7280', fontWeight: 700 }}>
            {isIt ? 'POLITICA' : 'POLITICALLY'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#111827' }}>{familyLabel}</div>
        </div>
        <div style={{ padding: '8px 10px', borderRadius: '10px', background: '#FEE2E2' }}>
          <div className="oa-mono" style={{ fontSize: '9px', color: '#991B1B', fontWeight: 700 }}>
            {isIt ? 'ECONOMIA' : 'ECONOMICALLY'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#111827' }}>
            {econVal < -25 ? (isIt ? 'Collettivo' : 'Collective') : econVal > 25 ? (isIt ? 'Mercato' : 'Market') : (isIt ? 'Misto' : 'Mixed')}
          </div>
        </div>
        <div style={{ padding: '8px 10px', borderRadius: '10px', background: '#E0F2FE' }}>
          <div className="oa-mono" style={{ fontSize: '9px', color: '#0369A1', fontWeight: 700 }}>
            {isIt ? 'SOCIETÀ' : 'SOCIALLY'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#111827' }}>
            {cultVal > 20 ? (isIt ? 'Pluralista' : 'Pluralist') : cultVal < -20 ? (isIt ? 'Tradizione' : 'Traditional') : (isIt ? 'Equilibrato' : 'Balanced')}
          </div>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: '0.78rem', color: '#6B7280' }}>
        {t.compassSub}
      </p>
    </div>
  );
}
