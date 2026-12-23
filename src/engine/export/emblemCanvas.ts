/**
 * @fileoverview Pure HTML5 Canvas vector renderer for all 8 circular
 * Identity Emblems (shared across Compact/Horizontal/Vertical posters and
 * Carousel ZIP / PDF slides).
 */
import type { EmblemIcon, IdeologyEmblem } from '@/engine/math/projectionsExtended';

function drawIconStrokes(
  ctx: CanvasRenderingContext2D,
  icon: EmblemIcon,
  color: string
): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (icon) {
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(12, 2.5);
      ctx.lineTo(20, 5.5);
      ctx.lineTo(20, 12);
      ctx.quadraticCurveTo(20, 18.2, 12, 21.8);
      ctx.quadraticCurveTo(4, 18.2, 4, 12);
      ctx.lineTo(4, 5.5);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'scales':
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(12, 20);
      ctx.moveTo(8, 20);
      ctx.lineTo(16, 20);
      ctx.moveTo(4, 7.5);
      ctx.lineTo(20, 7.5);
      ctx.moveTo(6, 7.5);
      ctx.lineTo(3.5, 13.5);
      ctx.lineTo(8.5, 13.5);
      ctx.closePath();
      ctx.moveTo(18, 7.5);
      ctx.lineTo(15.5, 13.5);
      ctx.lineTo(20.5, 13.5);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'sprout':
      ctx.beginPath();
      ctx.moveTo(12, 21);
      ctx.lineTo(12, 9);
      ctx.moveTo(12, 14);
      ctx.quadraticCurveTo(5, 14, 5, 7);
      ctx.quadraticCurveTo(12, 7, 12, 14);
      ctx.moveTo(12, 11);
      ctx.quadraticCurveTo(19, 11, 19, 4);
      ctx.quadraticCurveTo(12, 4, 12, 11);
      ctx.stroke();
      break;
    case 'flag':
      ctx.beginPath();
      ctx.moveTo(5, 21);
      ctx.lineTo(5, 4);
      ctx.lineTo(19, 4);
      ctx.lineTo(16, 9);
      ctx.lineTo(19, 14);
      ctx.lineTo(5, 14);
      ctx.stroke();
      break;
    case 'cog':
      ctx.beginPath();
      ctx.arc(12, 12, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, 12, 7.4, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(12 + Math.cos(a) * 7.4, 12 + Math.sin(a) * 7.4);
        ctx.lineTo(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10);
        ctx.stroke();
      }
      break;
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(3, 18);
      ctx.lineTo(5, 8);
      ctx.lineTo(9.5, 13);
      ctx.lineTo(12, 6);
      ctx.lineTo(14.5, 13);
      ctx.lineTo(19, 8);
      ctx.lineTo(21, 18);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'globe':
      ctx.beginPath();
      ctx.arc(12, 12, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(12, 12, 4.2, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(3, 12);
      ctx.lineTo(21, 12);
      ctx.stroke();
      break;
    case 'handshake':
      ctx.beginPath();
      ctx.moveTo(3.5, 12);
      ctx.lineTo(8, 7.5);
      ctx.lineTo(12, 11.5);
      ctx.lineTo(16, 7.5);
      ctx.lineTo(20.5, 12);
      ctx.moveTo(8, 14.5);
      ctx.lineTo(12, 18.5);
      ctx.lineTo(16, 14.5);
      ctx.stroke();
      break;
    case 'landmark':
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(21, 8);
      ctx.lineTo(3, 8);
      ctx.closePath();
      ctx.moveTo(6, 10.5);
      ctx.lineTo(6, 17);
      ctx.moveTo(10, 10.5);
      ctx.lineTo(10, 17);
      ctx.moveTo(14, 10.5);
      ctx.lineTo(14, 17);
      ctx.moveTo(18, 10.5);
      ctx.lineTo(18, 17);
      ctx.moveTo(3, 20);
      ctx.lineTo(21, 20);
      ctx.stroke();
      break;
    case 'zap':
      ctx.beginPath();
      ctx.moveTo(13, 2.5);
      ctx.lineTo(4.5, 13.5);
      ctx.lineTo(11.5, 13.5);
      ctx.lineTo(10.5, 21.5);
      ctx.lineTo(19.5, 10.5);
      ctx.lineTo(12.5, 10.5);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'compass':
      ctx.beginPath();
      ctx.arc(12, 12, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16.2, 7.8);
      ctx.lineTo(10, 10);
      ctx.lineTo(7.8, 16.2);
      ctx.lineTo(14, 14);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'users':
      // Front person (left-center, x in 3..15)
      ctx.beginPath();
      ctx.arc(9, 7.5, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(3, 20);
      ctx.lineTo(3, 18.2);
      ctx.arc(9, 18.2, 6, Math.PI, 0, false);
      ctx.lineTo(15, 20);
      ctx.stroke();
      // Back person (strictly to the right of front person — zero overlap)
      ctx.beginPath();
      ctx.arc(16.2, 7.8, 2.5, -Math.PI * 0.48, Math.PI * 0.48, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(17.5, 14.3);
      ctx.quadraticCurveTo(21, 15.2, 21, 18.4);
      ctx.lineTo(21, 20);
      ctx.stroke();
      break;
    case 'coins':
      ctx.beginPath();
      ctx.arc(9.5, 10, 5.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(15.2, 14.8, 5.2, -Math.PI * 0.52, Math.PI * 0.96, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9.5, 7.2);
      ctx.lineTo(9.5, 12.8);
      ctx.stroke();
      break;
    case 'trending':
      ctx.beginPath();
      ctx.moveTo(3, 17);
      ctx.lineTo(9.5, 10.5);
      ctx.lineTo(13.5, 14.5);
      ctx.lineTo(21, 7);
      ctx.moveTo(15.5, 7);
      ctx.lineTo(21, 7);
      ctx.lineTo(21, 12.5);
      ctx.stroke();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(12, 2.5);
      ctx.bezierCurveTo(17.5, 8.2, 19.5, 12.8, 17.5, 17);
      ctx.arc(12, 15.6, 5.6, 0.25, Math.PI - 0.25, false);
      ctx.bezierCurveTo(4.5, 12.8, 6.5, 8.2, 12, 2.5);
      ctx.stroke();
      break;
    case 'hexagon':
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(20, 7.5);
      ctx.lineTo(20, 16.5);
      ctx.lineTo(12, 21);
      ctx.lineTo(4, 16.5);
      ctx.lineTo(4, 7.5);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'sparkles':
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(14.2, 9.8);
      ctx.lineTo(21, 12);
      ctx.lineTo(14.2, 14.2);
      ctx.lineTo(12, 21);
      ctx.lineTo(9.8, 14.2);
      ctx.lineTo(3, 12);
      ctx.lineTo(9.8, 9.8);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'yin':
      break;
  }
}

export function drawEmblemCanvas(
  ctx: CanvasRenderingContext2D,
  emblem: IdeologyEmblem,
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  if (emblem.icon === 'yin') {
    // Pure exact 2-color Taijitu: #000000 & #FFFFFF only (zero grey bleed)
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
    ctx.arc(cx, cy + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, false);
    ctx.arc(cx, cy - r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true);
    ctx.closePath();
    ctx.fill();

    // Top white dot inside black bulb
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy - r / 2, r / 6, 0, Math.PI * 2);
    ctx.fill();

    // Bottom black dot inside white bulb
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, cy + r / 2, r / 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = emblem.bg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    if (emblem.secondaryBg) {
      ctx.fillStyle = emblem.secondaryBg;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + r);
      ctx.lineTo(cx + r, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.closePath();
      ctx.fill();
    }

    const scale = (r * 0.94) / 12;
    ctx.translate(cx - 12 * scale, cy - 12 * scale);
    ctx.scale(scale, scale);
    drawIconStrokes(ctx, emblem.icon, emblem.accent);
  }
  ctx.restore();

  // Subtle crisp outer ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.stroke();
  ctx.restore();
}
