import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnchorMatch } from '@/engine/dag/types';
import { projectToCompass } from '@/engine/math/projection';
import { useThemeStore } from '@/engine/state/useTheme';
import { AXIS_INDEX_MAP, createPositionVector } from '@/engine/math/vector';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface CompassProjectionProps {
  positions: Float64Array;
  doubt: Float64Array;
  topAnchors: AnchorMatch[];
  embedded?: boolean;
  borderless?: boolean;
}

/**
 * Modern 4-corner gradient Political Compass card with:
 * - Standard orientation (Centralized / Authority TOP, Distributed / Liberty BOTTOM)
 * - Top-6 ideological anchor dots with crisp readable pill labels
 * - 3 companion vertical spectrum bars (Trad/Prog, Coll/Mkt, Ind/Eco)
 * - 3 tinted ideological summary pills
 */
export function CompassProjection({
  positions,
  doubt,
  topAnchors,
  embedded = false,
  borderless = false,
}: CompassProjectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';
  const t = UI_COPY[locale].results;
  const point = projectToCompass(positions);

  const plottedAnchors = useMemo(() => {
    const size = 400;
    const pad = 34;
    const inner = size - pad * 2;
    const toPx = (val: number) => pad + ((val + 100) / 200) * inner;
    const toPy = (val: number) => pad + ((val + 100) / 200) * inner;
    return topAnchors.slice(0, 6).map((match) => {
      const anchorVec = createPositionVector();
      for (const [axis, val] of Object.entries(match.anchor.target_vector)) {
        const idx = AXIS_INDEX_MAP[axis as keyof typeof AXIS_INDEX_MAP];
        if (idx !== undefined && typeof val === 'number') {
          anchorVec[idx] = val;
        }
      }
      const ap = projectToCompass(anchorVec);
      return {
        match,
        ax: toPx(ap.x),
        ay: toPy(ap.y),
      };
    });
  }, [topAnchors]);

  const activeAnchorMatch = useMemo(() => {
    const targetId = hoveredId ?? selectedId;
    if (!targetId) return null;
    return plottedAnchors.find((p) => p.match.anchor.anchor_id === targetId)?.match ?? null;
  }, [hoveredId, selectedId, plottedAnchors]);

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

    // Respondent coordinates
    const ux = toPx(point.x);
    const uy = toPy(point.y);

    // Draw anchor dots first
    for (const { match, ax, ay } of plottedAnchors) {
      const id = match.anchor.anchor_id;
      const active = id === hoveredId || id === selectedId;
      ctx.fillStyle = active ? '#15251E' : '#FFFFFF';
      ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(17, 24, 39, 0.65)';
      ctx.lineWidth = active ? 2.1 : 1.3;
      ctx.beginPath();
      ctx.arc(ax, ay, active ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Collision-avoided pill labels for top anchors
    interface Box { x: number; y: number; w: number; h: number; }
    const placed: Box[] = [{ x: ux - 11, y: uy - 11, w: 22, h: 22 }];
    // Reserve tiny dot circles so labels do not cover other dots unnecessarily
    const dotBoxes: { id: string; box: Box }[] = plottedAnchors.map(({ match, ax, ay }) => ({
      id: match.anchor.anchor_id,
      box: { x: ax - 5, y: ay - 5, w: 10, h: 10 },
    }));

    const overlaps = (a: Box, b: Box, gap = 3) =>
      a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;

    const minX = pad + 4;
    const maxX = pad + inner - 4;
    const minY = pad + 4;
    const maxY = pad + inner - 4;

    const candidateOffsets: [number, number][] = [
      [10, 0],
      [-10, 0],
      [0, -14],
      [0, 14],
      [14, -14],
      [-14, -14],
      [14, 14],
      [-14, 14],
      [22, -22],
      [-22, -22],
      [22, 22],
      [-22, 22],
      [0, -28],
      [0, 28],
      [28, 0],
      [-28, 0],
      [34, -16],
      [-34, -16],
      [34, 16],
      [-34, 16],
    ];

    // Order active hovered/selected label first so it always renders cleanly
    const ordered = [...plottedAnchors].sort((a, b) => {
      const aAct = a.match.anchor.anchor_id === hoveredId || a.match.anchor.anchor_id === selectedId ? 0 : 1;
      const bAct = b.match.anchor.anchor_id === hoveredId || b.match.anchor.anchor_id === selectedId ? 0 : 1;
      return aAct - bAct;
    });

    ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    for (const { match, ax, ay } of ordered) {
      const id = match.anchor.anchor_id;
      const active = id === hoveredId || id === selectedId;
      const shortLbl =
        match.anchor.thinker_name.split(' ').slice(-1)[0] ?? match.anchor.label.slice(0, 12);
      const textW = ctx.measureText(shortLbl).width;
      const pw = textW + 10;
      const ph = 15;

      let chosen: Box | null = null;
      for (const [ox, oy] of candidateOffsets) {
        let bx = ox > 0 ? ax + ox : ox < 0 ? ax + ox - pw : ax - pw / 2;
        let by = oy > 0 ? ay + oy : oy < 0 ? ay + oy - ph : ay - ph / 2;
        bx = Math.max(minX, Math.min(maxX - pw, bx));
        by = Math.max(minY, Math.min(maxY - ph, by));
        const box: Box = { x: bx, y: by, w: pw, h: ph };
        const hitsLabel = placed.some((b) => overlaps(box, b, 3));
        const hitsOtherDot = dotBoxes.some((d) => d.id !== id && overlaps(box, d.box, 2));
        if (!hitsLabel && !hitsOtherDot) {
          chosen = box;
          break;
        }
      }

      if (!chosen && active) {
        // Always display hovered/selected anchor label even if tight
        chosen = {
          x: Math.max(minX, Math.min(maxX - pw, ax + 10 + pw > maxX ? ax - pw - 10 : ax + 10)),
          y: Math.max(minY, Math.min(maxY - ph, ay - ph / 2)),
          w: pw,
          h: ph,
        };
      }

      if (!chosen) continue;
      placed.push(chosen);

      // Leader line if offset meaningfully away from the dot
      const nearX = Math.max(chosen.x, Math.min(ax, chosen.x + chosen.w));
      const nearY = Math.max(chosen.y, Math.min(ay, chosen.y + chosen.h));
      if (Math.hypot(nearX - ax, nearY - ay) > 8) {
        ctx.strokeStyle = active ? 'rgba(17, 24, 39, 0.78)' : 'rgba(17, 24, 39, 0.45)';
        ctx.lineWidth = active ? 1.2 : 0.9;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(nearX, nearY);
        ctx.stroke();
      }

      ctx.fillStyle = active ? '#15251E' : 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(17, 24, 39, 0.25)';
      ctx.lineWidth = active ? 1.3 : 0.8;
      ctx.beginPath();
      ctx.roundRect(chosen.x, chosen.y, chosen.w, chosen.h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active ? '#FFFFFF' : '#111827';
      ctx.textAlign = 'left';
      ctx.fillText(shortLbl, chosen.x + 5, chosen.y + 10.6);
    }

    // Respondent dot (clean marker without outer halo circle)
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
    ctx.fillStyle = isDark ? '#CBD7D0' : '#374151';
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
  }, [point.x, point.y, plottedAnchors, hoveredId, selectedId, isIt, isDark]);

  const hitTestAnchor = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const mx = ((clientX - rect.left) / rect.width) * 400;
    const my = ((clientY - rect.top) / rect.height) * 400;
    let bestId: string | null = null;
    let bestDist = 16;
    for (const { match, ax, ay } of plottedAnchors) {
      const d = Math.hypot(ax - mx, ay - my);
      if (d < bestDist) {
        bestDist = d;
        bestId = match.anchor.anchor_id;
      }
    }
    return bestId;
  };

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
      className={embedded || borderless ? undefined : 'oa-card'}
      style={
        borderless
          ? {
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }
          : embedded
          ? {
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              padding: '1rem 1.1rem',
              borderRadius: '16px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
            }
          : {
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
        <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--ink-strong)' }}>{t.compassTitle}</h3>
        <span
          className="oa-mono"
          style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: '999px',
            background: 'var(--card-soft)',
            color: 'var(--ink-strong)',
          }}
        >
          ({point.x.toFixed(0)}, {point.y.toFixed(0)})
        </span>
      </div>

      <div className="oa-compass-row">
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => setHoveredId(hitTestAnchor(e.clientX, e.clientY))}
          onMouseLeave={() => setHoveredId(null)}
          onClick={(e) => {
            const hit = hitTestAnchor(e.clientX, e.clientY);
            setSelectedId((prev) => (prev === hit ? null : hit));
          }}
          style={{
            width: '100%',
            maxWidth: borderless ? '410px' : '370px',
            height: 'auto',
            aspectRatio: '1 / 1',
            display: 'block',
            flex: '1 1 auto',
            minWidth: 0,
            cursor: hoveredId ? 'pointer' : 'crosshair',
          }}
        />

        {/* Companion vertical spectrum bars */}
        <div className="oa-compass-vbars">
          {vBars.map((vb) => {
            const pct = ((vb.val + 100) / 200) * 100;
            return (
              <div key={vb.topLbl} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <span className="oa-mono" style={{ fontSize: '9px', fontWeight: 700, color: 'var(--quiet)' }}>
                  {vb.topLbl}
                </span>
                <div
                  className="oa-compass-vbar-track"
                  style={{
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
                <span className="oa-mono" style={{ fontSize: '9px', fontWeight: 700, color: 'var(--quiet)' }}>
                  {vb.botLbl}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Thinker Tooltip / Hint */}
      <div
        style={{
          minHeight: '34px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '6px 10px',
          borderRadius: '10px',
          background: 'var(--card-soft)',
          border: '1px solid var(--card-border)',
          fontSize: '0.78rem',
          color: activeAnchorMatch ? 'var(--ink-strong)' : 'var(--quiet)',
        }}
      >
        {activeAnchorMatch ? (
          <>
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <strong>{activeAnchorMatch.anchor.thinker_name}</strong> — {activeAnchorMatch.anchor.label}
            </span>
            <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--accent-em)', flexShrink: 0 }}>
              {Math.round(activeAnchorMatch.confidenceScore)}%
            </span>
          </>
        ) : (
          <span>
            {isIt
              ? 'Passa il mouse o clicca un pallino bianco per ispezionare il pensatore.'
              : 'Hover or tap any white dot to inspect the thinker.'}
          </span>
        )}
      </div>

      {/* 3 Tinted summary pills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        <div style={{ padding: '8px 10px', borderRadius: '10px', background: 'var(--card-soft)' }}>
          <div className="oa-mono" style={{ fontSize: '9px', color: 'var(--quiet)', fontWeight: 700 }}>
            {isIt ? 'POLITICA' : 'POLITICALLY'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-strong)' }}>{familyLabel}</div>
        </div>
        <div style={{ padding: '8px 10px', borderRadius: '10px', background: isDark ? 'rgba(220, 38, 38, 0.14)' : '#FEE2E2' }}>
          <div className="oa-mono" style={{ fontSize: '9px', color: isDark ? '#FCA5A5' : '#991B1B', fontWeight: 700 }}>
            {isIt ? 'ECONOMIA' : 'ECONOMICALLY'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-strong)' }}>
            {econVal < -25 ? (isIt ? 'Collettivo' : 'Collective') : econVal > 25 ? (isIt ? 'Mercato' : 'Market') : (isIt ? 'Misto' : 'Mixed')}
          </div>
        </div>
        <div style={{ padding: '8px 10px', borderRadius: '10px', background: isDark ? 'rgba(14, 165, 233, 0.14)' : '#E0F2FE' }}>
          <div className="oa-mono" style={{ fontSize: '9px', color: isDark ? '#7DD3FC' : '#0369A1', fontWeight: 700 }}>
            {isIt ? 'SOCIETÀ' : 'SOCIALLY'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-strong)' }}>
            {cultVal > 20 ? (isIt ? 'Pluralista' : 'Pluralist') : cultVal < -20 ? (isIt ? 'Tradizione' : 'Traditional') : (isIt ? 'Equilibrato' : 'Balanced')}
          </div>
        </div>
      </div>
    </div>
  );
}
