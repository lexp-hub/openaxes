import { useEffect, useRef, useState } from 'react';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import movementsData from '@/data/movements/movements.json';
import {
  AnchorMatch,
  AxisDefinition,
  AxisName,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { computeVectorMatchPct, projectToCompass } from '@/engine/math/projection';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface CountrySystem {
  id: string;
  name_en: string;
  name_it: string;
  vector: Partial<Record<AxisName, number>>;
}

interface MovementEntry {
  id: string;
  name_en: string;
  name_it: string;
  vector: Partial<Record<AxisName, number>>;
}

interface ShareResultCardProps {
  modeLabel: string;
  positions: Float64Array;
  doubt: Float64Array;
  rankedAnchors: AnchorMatch[];
  graftCount: number;
  responses?: readonly ResponseRecord[];
  recalibrationEvents?: readonly RecalibrationEvent[];
  previewOnly?: boolean;
}

const AXES_DEF = new Map<string, AxisDefinition>(
  (coreAxes as AxisDefinition[]).map((a) => [a.name, a])
);
const SYSTEMS = systemsData as CountrySystem[];
const MOVEMENTS = movementsData as MovementEntry[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draws a crisp 14x14 vector glyph next to each of the 6 axes on the exportable PNG card.
 */
function drawAxisVectorIcon(
  ctx: CanvasRenderingContext2D,
  axis: AxisName,
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (axis) {
    case 'Sovereignty':
      // Crown / node triangle
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 4);
      ctx.lineTo(cx - 5, cy - 2);
      ctx.lineTo(cx, cy + 1);
      ctx.lineTo(cx + 5, cy - 2);
      ctx.lineTo(cx + 5, cy + 4);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'Economy':
      // Balance / coin circle
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx, cy + 3);
      ctx.stroke();
      break;
    case 'Culture':
      // Intersecting rings
      ctx.beginPath();
      ctx.arc(cx - 2.2, cy, 4, 0, Math.PI * 2);
      ctx.arc(cx + 2.2, cy, 4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'Progress':
      // Upward spark / arrow
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx + 4, cy);
      ctx.lineTo(cx + 1, cy);
      ctx.lineTo(cx + 1, cy + 6);
      ctx.lineTo(cx - 1, cy + 6);
      ctx.lineTo(cx - 1, cy);
      ctx.lineTo(cx - 4, cy);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'Ecology':
      // Leaf silhouette
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 4);
      ctx.quadraticCurveTo(cx - 4, cy - 5, cx + 5, cy - 5);
      ctx.quadraticCurveTo(cx + 5, cy + 4, cx - 4, cy + 4);
      ctx.stroke();
      break;
    case 'Justice':
      // Scales beam
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy - 2);
      ctx.lineTo(cx + 5.5, cy - 2);
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 5);
      ctx.moveTo(cx - 3, cy + 5);
      ctx.lineTo(cx + 3, cy + 5);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

export function ShareResultCard({
  modeLabel,
  positions,
  doubt,
  rankedAnchors,
  graftCount,
  responses = [],
  recalibrationEvents = [],
  previewOnly = false,
}: ShareResultCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;

  const top = rankedAnchors[0];
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);

  const topSystem = SYSTEMS.map((s) => ({
    ...s,
    ...computeVectorMatchPct(positions, doubt, s.vector),
  })).sort((a, b) => a.distance - b.distance)[0];

  const topMovement = MOVEMENTS.map((m) => ({
    ...m,
    ...computeVectorMatchPct(positions, doubt, m.vector),
  })).sort((a, b) => a.distance - b.distance)[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !top) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 840;
    const H = 1140;
    canvas.width = W;
    canvas.height = H;

    let cancelled = false;

    const renderCard = (portrait: HTMLImageElement | null) => {
      if (cancelled) return;
      const isIt = locale === 'it';
      const SOFT_SANS =
        '"Montserrat", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

      // Solid background color per compass quadrant (flat, no gradient)
      const cardBg =
        compass.x < 0 && compass.y >= 0
          ? '#1E3A2F' // Distributed + Commons (Deep Sage/Forest)
          : compass.x >= 0 && compass.y >= 0
          ? '#1E2D40' // Distributed + Markets (Slate Blue)
          : compass.x < 0 && compass.y < 0
          ? '#34234A' // Centralized + Commons (Plum)
          : '#3D2E1A'; // Centralized + Markets (Bronze/Ochre)

      ctx.fillStyle = cardBg;
      drawRoundedRect(ctx, 0, 0, W, H, 28);
      ctx.fill();

      ctx.strokeStyle = 'rgba(211, 216, 209, 0.16)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 1, 1, W - 2, H - 2, 27);
      ctx.stroke();

      // Header
      ctx.fillStyle = '#D3D8D1';
      ctx.font = `700 20px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 48, 56);

      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${isIt ? 'RISULTATO' : 'MY RESULT'} · ${modeLabel.toUpperCase()}`,
        W - 48,
        54
      );

      // Ideology Title
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(top.anchor.school_of_thought.toUpperCase(), 48, 102);

      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 38px ${SOFT_SANS}`;
      ctx.fillText(top.anchor.label, 48, 148);

      // Left column: Portrait + Thinker + Top 3 + Closest Country/Movement
      const lx = 48;
      const ly = 180;
      const pw = 310;
      const ph = 330;

      ctx.save();
      drawRoundedRect(ctx, lx, ly, pw, ph, 18);
      ctx.clip();
      ctx.fillStyle = '#181A18';
      ctx.fillRect(lx, ly, pw, ph);

      if (portrait && portrait.naturalWidth > 0) {
        const imgAspect = portrait.naturalWidth / portrait.naturalHeight;
        const boxAspect = pw / ph;
        let sx = 0,
          sy = 0,
          sw = portrait.naturalWidth,
          sh = portrait.naturalHeight;
        if (imgAspect > boxAspect) {
          sw = portrait.naturalHeight * boxAspect;
          sx = (portrait.naturalWidth - sw) / 2;
        } else {
          sh = portrait.naturalWidth / boxAspect;
          sy = (portrait.naturalHeight - sh) * 0.15;
        }
        ctx.drawImage(portrait, sx, sy, sw, sh, lx, ly, pw, ph);
      }

      const pGrad = ctx.createLinearGradient(lx, ly + ph - 165, lx, ly + ph);
      pGrad.addColorStop(0, 'rgba(20, 22, 20, 0)');
      pGrad.addColorStop(1, 'rgba(20, 22, 20, 0.94)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(lx, ly + ph - 165, pw, 165);
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 32px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, lx + 20, ly + ph - 76);

      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(
        isIt ? 'PENSATORE PIÙ COMPATIBILE' : 'MOST COMPATIBLE THINKER',
        lx + 20,
        ly + ph - 56
      );

      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.fillText(top.anchor.thinker_name, lx + 20, ly + ph - 30);

      ctx.fillStyle = '#B5BCB2';
      ctx.font = `13px ${SOFT_SANS}`;
      ctx.fillText(top.anchor.thinker_role, lx + 20, ly + ph - 11);

      // Top 3 Thinkers box
      const t3y = ly + ph + 18;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, lx, t3y, pw, 186, 16);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(isIt ? 'PENSATORI PIÙ VICINI' : 'CLOSEST THINKERS', lx + 18, t3y + 26);

      rankedAnchors.slice(0, 3).forEach((m, idx) => {
        const rowY = t3y + 58 + idx * 44;
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 14.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${m.anchor.thinker_name}`, lx + 18, rowY);

        ctx.fillStyle = '#9FA59D';
        ctx.font = `11.5px ${SOFT_SANS}`;
        ctx.fillText(m.anchor.label, lx + 18, rowY + 16);

        ctx.fillStyle = '#D3D8D1';
        ctx.font = '700 14px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(m.confidenceScore)}%`, lx + pw - 18, rowY + 4);
        ctx.textAlign = 'left';
      });

      // Closest Country / System & Movement + Tree Coherence box
      const cby = t3y + 202;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, lx, cby, pw, 194, 16);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(
        isIt ? 'SISTEMA & MOVIMENTO AFFINI' : 'CLOSEST SYSTEM & MOVEMENT',
        lx + 18,
        cby + 28
      );

      if (topSystem) {
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 14px ${SOFT_SANS}`;
        const sysName = isIt ? topSystem.name_it : topSystem.name_en;
        ctx.fillText(
          sysName.length > 26 ? `${sysName.slice(0, 25)}…` : sysName,
          lx + 18,
          cby + 58
        );
        ctx.textAlign = 'right';
        ctx.font = '700 13.5px ui-monospace, monospace';
        ctx.fillText(`${Math.round(topSystem.fitPct)}%`, lx + pw - 18, cby + 58);
        ctx.textAlign = 'left';
      }

      if (topMovement) {
        ctx.fillStyle = '#B5BCB2';
        ctx.font = `13px ${SOFT_SANS}`;
        const movName = isIt ? topMovement.name_it : topMovement.name_en;
        ctx.fillText(
          movName.length > 28 ? `${movName.slice(0, 27)}…` : movName,
          lx + 18,
          cby + 84
        );
        ctx.textAlign = 'right';
        ctx.font = '700 13px ui-monospace, monospace';
        ctx.fillText(`${Math.round(topMovement.fitPct)}%`, lx + pw - 18, cby + 84);
        ctx.textAlign = 'left';
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.moveTo(lx + 18, cby + 106);
      ctx.lineTo(lx + pw - 18, cby + 106);
      ctx.stroke();

      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.fillText(
        `${Math.round(coherence)}% ${isIt ? 'Coerenza' : 'Coherence'}`,
        lx + 18,
        cby + 142
      );

      ctx.fillStyle = '#B5BCB2';
      ctx.font = `13px ${SOFT_SANS}`;
      ctx.fillText(
        isIt
          ? `${graftCount} ${graftCount === 1 ? 'innesto' : 'innesti'} di revisione`
          : `${graftCount} revision ${graftCount === 1 ? 'graft' : 'grafts'} recorded`,
        lx + 18,
        cby + 168
      );

      // Right column: Your 6 Axes with vector icons
      const rx = 396;
      const rw = 396;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, rx, ly, rw, 376, 18);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'I TUOI 6 ASSI' : 'YOUR 6 AXES', rx + 22, ly + 32);

      const barColors = ['#34D399', '#FB7185', '#38BDF8', '#A78BFA', '#4ADE80', '#FBBF24'];
      CORE_AXES_ORDER.forEach((axisName, idx) => {
        const val = positions[idx] ?? 0;
        const def = AXES_DEF.get(axisName);
        const itDef = isIt ? AXIS_IT[axisName] : null;
        const displayAxis = itDef ? itDef.name : axisName;
        const pole =
          val >= 0
            ? itDef?.positive_pole ?? def?.positive_pole
            : itDef?.negative_pole ?? def?.negative_pole;
        const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
        const rowY = ly + 72 + idx * 49;
        const color = barColors[idx % barColors.length]!;

        // Small vector icon next to axis label
        drawAxisVectorIcon(ctx, axisName, rx + 30, rowY - 5, color);

        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 13px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${displayAxis} · ${pole ?? ''}`, rx + 46, rowY);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13.5px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${pct}%`, rx + rw - 22, rowY);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        drawRoundedRect(ctx, rx + 22, rowY + 9, rw - 44, 7, 3.5);
        ctx.fill();

        ctx.fillStyle = color;
        drawRoundedRect(
          ctx,
          rx + 22,
          rowY + 9,
          Math.max(10, ((rw - 44) * pct) / 100),
          7,
          3.5
        );
        ctx.fill();
      });

      // Right column bottom: Political Compass (Centralized TOP, Distributed BOTTOM)
      const compY = ly + 394;
      const compH = 336;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, rx, compY, rw, compH, 18);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(isIt ? 'COMPASSO POLITICO' : 'POLITICAL COMPASS', rx + 22, compY + 30);

      const gs = 220;
      const gx = rx + (rw - gs) / 2;
      const gy = compY + 62;
      const half = gs / 2;

      // Top-Left (Centralized + Commons), Top-Right (Centralized + Markets)
      ctx.fillStyle = 'rgba(167, 139, 250, 0.18)';
      ctx.fillRect(gx, gy, half, half);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.fillRect(gx + half, gy, half, half);
      // Bottom-Left (Distributed + Commons), Bottom-Right (Distributed + Markets)
      ctx.fillStyle = 'rgba(52, 211, 153, 0.18)';
      ctx.fillRect(gx, gy + half, half, half);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fillRect(gx + half, gy + half, half, half);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(gx, gy, gs, gs);
      ctx.beginPath();
      ctx.moveTo(gx + half, gy);
      ctx.lineTo(gx + half, gy + gs);
      ctx.moveTo(gx, gy + half);
      ctx.lineTo(gx + gs, gy + half);
      ctx.stroke();

      ctx.fillStyle = '#B5BCB2';
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isIt ? 'CENTRALIZZATO' : 'CENTRALIZED', gx + half, gy - 10);
      ctx.fillText(isIt ? 'DISTRIBUITO' : 'DISTRIBUTED', gx + half, gy + gs + 18);
      ctx.textAlign = 'right';
      ctx.fillText(isIt ? 'COMUNI' : 'COMMONS', gx - 10, gy + half + 3);
      ctx.textAlign = 'left';
      ctx.fillText(isIt ? 'MERCATI' : 'MARKETS', gx + gs + 10, gy + half + 3);

      // Standard compass orientation: y = -100 at TOP, y = +100 at BOTTOM
      const ux = gx + ((compass.x + 100) / 200) * gs;
      const uy = gy + ((compass.y + 100) / 200) * gs;
      const haloR = Math.max(10, (meanDoubt / 100) * 34);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ux, uy, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Footer
      ctx.strokeStyle = 'rgba(211, 216, 209, 0.14)';
      ctx.beginPath();
      ctx.moveTo(48, H - 72);
      ctx.lineTo(W - 48, H - 72);
      ctx.stroke();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('OPENAXES · OPEN SOURCE DIAGNOSTIC', 48, H - 38);
      ctx.textAlign = 'right';
      ctx.fillText('LEXP-HUB.GITHUB.IO/OPENAXES', W - 48, H - 38);

      setReady(true);
    };

    const img = new Image();
    img.onload = () => renderCard(img);
    img.onerror = () => renderCard(null);
    img.src = `${BASE_PATH}/portraits/${top.anchor.anchor_id}.jpg`;

    return () => {
      cancelled = true;
    };
  }, [
    top,
    topSystem,
    topMovement,
    modeLabel,
    positions,
    doubt,
    rankedAnchors,
    graftCount,
    responses,
    recalibrationEvents,
    coherence,
    compass.x,
    compass.y,
    meanDoubt,
    locale,
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${top?.anchor.anchor_id.toLowerCase() ?? 'result'}.png`;
    a.click();
  };

  if (previewOnly) {
    return (
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          maxWidth: '410px',
          height: 'auto',
          borderRadius: '22px',
          boxShadow: '0 24px 60px rgba(47, 50, 47, 0.18)',
          display: 'block',
        }}
      />
    );
  }

  return (
    <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '24px' }}>
            {t.shareTitle}
          </h3>
          <span className="oa-muted" style={{ fontSize: '14px' }}>
            {t.shareDesc}
          </span>
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-primary"
          disabled={!ready}
          onClick={handleDownloadPng}
        >
          {t.exportPng}
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            maxWidth: '460px',
            height: 'auto',
            borderRadius: '18px',
            boxShadow: '0 20px 44px rgba(47, 50, 47, 0.18)',
          }}
        />
      </div>
    </div>
  );
}
