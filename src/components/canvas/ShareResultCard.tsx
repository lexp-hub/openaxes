import { useEffect, useRef, useState } from 'react';
import coreAxes from '@/data/axes/core_axes.json';
import {
  AnchorMatch,
  AxisDefinition,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { projectToCompass } from '@/engine/math/projection';
import { buildEpistemicTreeData } from './TreeRenderer';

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

  const top = rankedAnchors[0];
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !top) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 840;
    const H = 1120;
    canvas.width = W;
    canvas.height = H;

    let cancelled = false;

    const renderCard = (portrait: HTMLImageElement | null) => {
      if (cancelled) return;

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
      ctx.font = '600 20px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 48, 56);

      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`MY RESULT · ${modeLabel.toUpperCase()}`, W - 48, 54);

      // Ideology Title
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(top.anchor.school_of_thought.toUpperCase(), 48, 102);

      ctx.fillStyle = '#F3F5F1';
      ctx.font = '400 42px Georgia, serif';
      ctx.fillText(top.anchor.label, 48, 148);

      // Left column: Portrait + Thinker + Top 3
      const lx = 48;
      const ly = 180;
      const pw = 310;
      const ph = 350;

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

      // Bottom gradient overlay on portrait for legible text
      const pGrad = ctx.createLinearGradient(lx, ly + ph - 165, lx, ly + ph);
      pGrad.addColorStop(0, 'rgba(20, 22, 20, 0)');
      pGrad.addColorStop(1, 'rgba(20, 22, 20, 0.94)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(lx, ly + ph - 165, pw, 165);
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 34px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, lx + 20, ly + ph - 78);

      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('MOST COMPATIBLE THINKER', lx + 20, ly + ph - 58);

      ctx.fillStyle = '#F3F5F1';
      ctx.font = '700 22px Georgia, serif';
      ctx.fillText(top.anchor.thinker_name, lx + 20, ly + ph - 32);

      ctx.fillStyle = '#B5BCB2';
      ctx.font = '13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(top.anchor.thinker_role, lx + 20, ly + ph - 12);

      // Top 3 Thinkers box
      const t3y = ly + ph + 24;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, lx, t3y, pw, 200, 16);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('CLOSEST THINKERS', lx + 18, t3y + 30);

      rankedAnchors.slice(0, 3).forEach((m, idx) => {
        const rowY = t3y + 68 + idx * 44;
        ctx.fillStyle = '#E6EAE4';
        ctx.font = '600 15px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${m.anchor.thinker_name}`, lx + 18, rowY);

        ctx.fillStyle = '#9FA59D';
        ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(m.anchor.label, lx + 18, rowY + 17);

        ctx.fillStyle = '#D3D8D1';
        ctx.font = '700 15px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(m.confidenceScore)}%`, lx + pw - 18, rowY + 4);
        ctx.textAlign = 'left';
      });

      // Coherence & Grafts box
      const cby = t3y + 220;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, lx, cby, pw, 120, 16);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('EPISTEMIC TREE', lx + 18, cby + 30);

      ctx.fillStyle = '#F3F5F1';
      ctx.font = '700 26px Georgia, serif';
      ctx.fillText(`${Math.round(coherence)}% Coherence`, lx + 18, cby + 68);

      ctx.fillStyle = '#B5BCB2';
      ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(
        `${graftCount} revision ${graftCount === 1 ? 'graft' : 'grafts'} recorded`,
        lx + 18,
        cby + 96
      );

      // Right column: Your 6 Axes
      const rx = 396;
      const rw = 396;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, rx, ly, rw, 360, 18);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('YOUR 6 AXES', rx + 22, ly + 32);

      const barColors = ['#34D399', '#FB7185', '#38BDF8', '#A78BFA', '#4ADE80', '#FBBF24'];
      CORE_AXES_ORDER.forEach((axisName, idx) => {
        const val = positions[idx] ?? 0;
        const def = AXES_DEF.get(axisName);
        const pole = val >= 0 ? def?.positive_pole : def?.negative_pole;
        const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
        const rowY = ly + 70 + idx * 47;

        ctx.fillStyle = '#E6EAE4';
        ctx.font = '600 14px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${axisName} · ${pole ?? ''}`, rx + 22, rowY);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 14px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${pct}%`, rx + rw - 22, rowY);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        drawRoundedRect(ctx, rx + 22, rowY + 9, rw - 44, 7, 3.5);
        ctx.fill();

        ctx.fillStyle = barColors[idx % barColors.length]!;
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

      // Right column bottom: Branched Epistemic Tree + Mini Political Compass
      const compY = ly + 380;
      const compH = 334;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, rx, compY, rw, compH, 18);
      ctx.fill();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('EPISTEMIC TREE & COMPASS', rx + 22, compY + 30);

      // 1) Mini Branched Epistemic Tree (left side of bottom-right panel)
      const treeData = buildEpistemicTreeData(responses, recalibrationEvents, doubt);
      const tx = rx + 12;
      const ty = compY + 48;
      const tw = 236;
      const th = 225;
      const sx = (v: number) => tx + (v / 720) * tw;
      const sy = (v: number) => ty + (v / 460) * th;

      // Canopy backdrop
      ctx.save();
      ctx.fillStyle = 'rgba(211, 216, 209, 0.06)';
      ctx.strokeStyle = 'rgba(211, 216, 209, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx(380), sy(175), (255 / 720) * tw, (135 / 460) * th, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Roots
      const base = { x: 380, y: 345 };
      treeData.roots.forEach((r, i) => {
        const spread = (i - (treeData.roots.length - 1) / 2) * 75;
        const endX = base.x + spread;
        const endY = 415 + (i % 2) * 14;
        ctx.strokeStyle = 'rgba(163, 184, 173, 0.65)';
        ctx.lineWidth = Math.max(1.2, ((100 - r.doubt) / 28));
        ctx.beginPath();
        ctx.moveTo(sx(base.x), sy(base.y));
        ctx.bezierCurveTo(
          sx(base.x + spread * 0.3),
          sy(375),
          sx(endX),
          sy(385),
          sx(endX),
          sy(endY)
        );
        ctx.stroke();
      });

      // Trunk
      ctx.strokeStyle = '#9BB8A9';
      ctx.lineWidth = Math.max(3, (treeData.coherence / 11) * (tw / 720) * 1.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx(380), sy(345));
      ctx.lineTo(sx(380), sy(270));
      ctx.stroke();

      // Ghost branches, active branches & nodes
      treeData.nodes.forEach((n) => {
        if (n.ghostFrom && typeof n.ghostX === 'number') {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(154, 163, 158, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx(n.ghostFrom.x), sy(n.ghostFrom.y));
          ctx.quadraticCurveTo(
            sx((n.ghostFrom.x + n.ghostX) / 2),
            sy(n.y + 20),
            sx(n.ghostX),
            sy(n.y)
          );
          ctx.stroke();
          ctx.restore();
        }

        if (n.parent) {
          const isGraft = n.status === 'revised';
          ctx.strokeStyle = isGraft ? '#D97757' : 'rgba(163, 196, 181, 0.78)';
          ctx.lineWidth = isGraft ? 1.8 : 1.4;
          ctx.beginPath();
          ctx.moveTo(sx(n.parent.x), sy(n.parent.y));
          ctx.bezierCurveTo(
            sx(n.parent.x),
            sy((n.parent.y + n.y) / 2),
            sx(n.x),
            sy((n.parent.y + n.y) / 2),
            sx(n.x),
            sy(n.y)
          );
          ctx.stroke();
        }

        const nodeColor =
          n.status === 'revised'
            ? '#D97757'
            : n.doubt > 45
            ? '#E5B34B'
            : '#A3C4B5';

        if (n.doubt > 35) {
          ctx.fillStyle =
            n.status === 'revised'
              ? 'rgba(217, 119, 87, 0.25)'
              : 'rgba(229, 179, 75, 0.25)';
          ctx.beginPath();
          ctx.arc(sx(n.x), sy(n.y), 6.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = nodeColor;
        ctx.strokeStyle = '#1E2421';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx(n.x), sy(n.y), 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Micro legend under tree
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A3C4B5';
      ctx.fillText('● Confirmed', tx + 8, compY + compH - 22);
      ctx.fillStyle = '#D97757';
      ctx.fillText('● Graft', tx + 92, compY + compH - 22);
      ctx.fillStyle = '#E5B34B';
      ctx.fillText('● Doubt', tx + 158, compY + compH - 22);
      ctx.restore();

      // 2) Compact Political Compass (right side of bottom-right panel)
      const gx = rx + 258;
      const gy = compY + 78;
      const gs = 116;
      const half = gs / 2;

      ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
      ctx.fillRect(gx, gy, half, half);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(gx + half, gy, half, half);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
      ctx.fillRect(gx, gy + half, half, half);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.fillRect(gx + half, gy + half, half, half);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(gx, gy, gs, gs);
      ctx.beginPath();
      ctx.moveTo(gx + half, gy);
      ctx.lineTo(gx + half, gy + gs);
      ctx.moveTo(gx, gy + half);
      ctx.lineTo(gx + gs, gy + half);
      ctx.stroke();

      ctx.fillStyle = '#B5BCB2';
      ctx.font = '9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DISTRIBUTED', gx + half, gy - 8);
      ctx.fillText('CENTRALIZED', gx + half, gy + gs + 14);

      // User dot + doubt halo
      const ux = gx + ((compass.x + 100) / 200) * gs;
      const uy = gy + ((100 - compass.y) / 200) * gs;
      const haloR = Math.max(6, (meanDoubt / 100) * 20);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ux, uy, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ux, uy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#D3D8D1';
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`(${compass.x.toFixed(0)}, ${compass.y.toFixed(0)})`, gx + half, gy + gs + 34);

      // Footer
      ctx.strokeStyle = 'rgba(211, 216, 209, 0.14)';
      ctx.beginPath();
      ctx.moveTo(48, H - 72);
      ctx.lineTo(W - 48, H - 72);
      ctx.stroke();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('OPENAXES · BRANCHING EPISTEMIC DIAGNOSTIC', 48, H - 38);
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
  }, [top, modeLabel, positions, doubt, rankedAnchors, graftCount, responses, recalibrationEvents, coherence, compass.x, compass.y, meanDoubt]);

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
            Shareable Result Card
          </h3>
          <span className="oa-muted" style={{ fontSize: '14px' }}>
            Includes your closest thinker, 6-axis breakdown, and political compass.
          </span>
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-primary"
          disabled={!ready}
          onClick={handleDownloadPng}
        >
          Export PNG Image ↓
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
