import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnchorMatch } from '@/engine/dag/types';
import { projectToCompass } from '@/engine/math/projection';
import { useThemeStore } from '@/engine/state/useTheme';
import { AXIS_INDEX_MAP, createPositionVector } from '@/engine/math/vector';
import { L, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface CompassProjectionProps {
  positions: Float64Array;
  doubt: Float64Array;
  topAnchors: AnchorMatch[];
  embedded?: boolean;
  borderless?: boolean;
}

/**
 * Calm Economist/NYT-inspired Cartesian coordinate plane:
 * - Standard orientation (Centralized / Authority TOP, Distributed / Liberty BOTTOM)
 * - Soft botanical canvas with whisper-subtle quadrant washes & hairline gridlines
 * - Top-6 ideological anchor dots with collision-avoided labels
 * - Clean solid user dot without outer halo circle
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

    // Calm Economist/NYT-inspired Cartesian plane surface
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, inner, inner, 10);
    ctx.clip();

    // Base surface
    ctx.fillStyle = isDark ? '#171F1C' : '#F4F6F2';
    ctx.fillRect(pad, pad, inner, inner);

    // Distinct, refined 4-quadrant political washes
    const half = inner / 2;
    const washes = isDark
      ? [
          [pad, pad, 'rgba(214, 96, 86, 0.22)'],
          [pad + half, pad, 'rgba(82, 148, 210, 0.22)'],
          [pad, pad + half, 'rgba(74, 172, 124, 0.23)'],
          [pad + half, pad + half, 'rgba(220, 168, 66, 0.23)'],
        ] as const
      : [
          [pad, pad, 'rgba(182, 74, 66, 0.19)'],
          [pad + half, pad, 'rgba(52, 114, 174, 0.19)'],
          [pad, pad + half, 'rgba(42, 136, 92, 0.20)'],
          [pad + half, pad + half, 'rgba(198, 144, 42, 0.20)'],
        ] as const;
    for (const [qx, qy, fill] of washes) {
      ctx.fillStyle = fill;
      ctx.fillRect(qx, qy, half, half);
    }

    // Subtle quadrant corner labels so all 4 poles read at a glance
    ctx.font = '700 8.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = isDark ? 'rgba(255, 198, 192, 0.68)' : 'rgba(128, 38, 32, 0.65)';
    ctx.fillText(isIt ? 'AUT · SIN' : 'AUTH-LEFT', pad + 8, pad + 14);
    ctx.fillStyle = isDark ? 'rgba(192, 232, 210, 0.68)' : 'rgba(24, 92, 58, 0.65)';
    ctx.fillText(isIt ? 'LIB · SIN' : 'LIB-LEFT', pad + 8, pad + inner - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = isDark ? 'rgba(192, 222, 250, 0.68)' : 'rgba(26, 72, 120, 0.65)';
    ctx.fillText(isIt ? 'AUT · DES' : 'AUTH-RIGHT', pad + inner - 8, pad + 14);
    ctx.fillStyle = isDark ? 'rgba(248, 226, 176, 0.68)' : 'rgba(128, 86, 14, 0.68)';
    ctx.fillText(isIt ? 'LIB · DES' : 'LIB-RIGHT', pad + inner - 8, pad + inner - 8);
    ctx.restore();

    // Crisp hairline gridlines at -50 / +50
    ctx.strokeStyle = isDark ? 'rgba(220, 232, 225, 0.08)' : 'rgba(21, 37, 30, 0.07)';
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

    // Center axes at 0
    ctx.strokeStyle = isDark ? 'rgba(220, 232, 225, 0.28)' : 'rgba(21, 37, 30, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(toPx(0), pad);
    ctx.lineTo(toPx(0), pad + inner);
    ctx.moveTo(pad, toPy(0));
    ctx.lineTo(pad + inner, toPy(0));
    ctx.stroke();

    // Clean outer frame
    ctx.strokeStyle = isDark ? 'rgba(220, 232, 225, 0.14)' : 'rgba(21, 37, 30, 0.14)';
    ctx.lineWidth = 1;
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
      ctx.fillStyle = active
        ? isDark ? '#DCE7E0' : '#182620'
        : isDark ? '#93A69B' : '#FFFFFF';
      ctx.strokeStyle = active
        ? isDark ? '#101513' : '#FFFFFF'
        : isDark ? '#171F1C' : 'rgba(21, 37, 30, 0.55)';
      ctx.lineWidth = active ? 2 : 1.3;
      ctx.beginPath();
      ctx.arc(ax, ay, active ? 5.2 : 3.8, 0, Math.PI * 2);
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
        ctx.strokeStyle = active
          ? isDark ? 'rgba(220, 232, 225, 0.65)' : 'rgba(24, 38, 32, 0.6)'
          : isDark ? 'rgba(220, 232, 225, 0.25)' : 'rgba(24, 38, 32, 0.28)';
        ctx.lineWidth = active ? 1.1 : 0.85;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(nearX, nearY);
        ctx.stroke();
      }

      ctx.fillStyle = active
        ? isDark ? '#DCE7E0' : '#182620'
        : isDark ? 'rgba(23, 31, 28, 0.94)' : 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = active
        ? isDark ? '#DCE7E0' : '#182620'
        : isDark ? 'rgba(220, 232, 225, 0.16)' : 'rgba(21, 37, 30, 0.15)';
      ctx.lineWidth = active ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.roundRect(chosen.x, chosen.y, chosen.w, chosen.h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active
        ? isDark ? '#101513' : '#FFFFFF'
        : isDark ? '#DCE7E0' : '#182620';
      ctx.textAlign = 'left';
      ctx.fillText(shortLbl, chosen.x + 5, chosen.y + 10.6);
    }

    // Respondent marker (single crisp solid dot, zero outer halo)
    ctx.fillStyle = isDark ? '#8EB3A0' : '#234739';
    ctx.beginPath();
    ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isDark ? '#101513' : '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
    ctx.stroke();

    // Outer edge labels
    ctx.fillStyle = isDark ? '#93A69B' : '#56635B';
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isIt ? 'AUTORITÀ' : 'AUTHORITY', size / 2, 18);
    ctx.fillText(isIt ? 'LIBERTÀ' : 'LIBERTY', size / 2, size - 11);
    ctx.save();
    ctx.translate(15, size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isIt ? 'SINISTRA' : 'LEFT', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(size - 12, size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isIt ? 'DESTRA' : 'RIGHT', 0, 0);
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

  const familyLabel =
    point.x < 0 && point.y >= 0
      ? L(locale, 'Distributed Commons', 'Comuni Distribuiti', 'Wspólnoty Rozproszone')
      : point.x < 0 && point.y < 0
      ? L(locale, 'Centralized Left', 'Sinistra Centralizzata', 'Lewica Centralna')
      : point.x >= 0 && point.y >= 0
      ? L(locale, 'Distributed Markets', 'Mercati Distribuiti', 'Rynki Rozproszone')
      : L(locale, 'Centralized Markets', 'Mercati Centralizzati', 'Rynki Centralne');

  return (
    <div
      className={embedded || borderless ? undefined : 'oa-card'}
      style={
        borderless
          ? { display: 'flex', flexDirection: 'column', gap: '14px' }
          : embedded
          ? {
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              padding: '1rem 1.1rem',
              borderRadius: '14px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
            }
          : {
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              height: '100%',
              justifyContent: 'space-between',
            }
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
            {t.compassTitle}
          </h3>
          <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '2px' }}>
            {familyLabel}
          </div>
        </div>
        <span className="oa-mono" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--quiet)', flexShrink: 0 }}>
          ({point.x.toFixed(0)}, {point.y.toFixed(0)})
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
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
            maxWidth: '380px',
            height: 'auto',
            aspectRatio: '1 / 1',
            display: 'block',
            cursor: hoveredId ? 'pointer' : 'crosshair',
          }}
        />
      </div>

      {/* Quiet single-line interactive thinker inspector */}
      <div
        style={{
          minHeight: '28px',
          paddingTop: '10px',
          borderTop: '1px solid var(--hair)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '0.82rem',
          color: activeAnchorMatch ? 'var(--ink-strong)' : 'var(--quiet)',
        }}
      >
        {activeAnchorMatch ? (
          <>
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <strong>{activeAnchorMatch.anchor.thinker_name}</strong> · {activeAnchorMatch.anchor.label}
            </span>
            <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--accent-em)', flexShrink: 0 }}>
              {Math.round(activeAnchorMatch.confidenceScore)}%
            </span>
          </>
        ) : (
          <span>
            {L(locale, 'Click a dot to inspect', 'Clicca un punto per i dettagli', 'Kliknij punkt, aby zobaczyć szczegóły')}
          </span>
        )}
      </div>
    </div>
  );
}
