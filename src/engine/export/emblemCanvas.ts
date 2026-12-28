/**
 * @fileoverview Pure HTML5 Canvas vector renderer for all 8 circular
 * Identity Emblems (shared across Compact/Horizontal/Vertical posters and
 * Carousel ZIP / PDF slides). Uses the exact Lucide 24×24 vector geometry
 * at the same 0.44× diameter ratio as IdentityEmblemBadge.tsx.
 */
import type { EmblemIcon, IdeologyEmblem } from '@/engine/math/projectionsExtended';

interface LucideShape {
  readonly paths: readonly string[];
  readonly circles?: readonly (readonly [number, number, number])[];
}

const LUCIDE_SHAPES: Record<Exclude<EmblemIcon, 'yin'>, LucideShape> = {
  scales: {
    paths: [
      'M12 3v18',
      'm19 8 3 8a5 5 0 0 1-6 0zV7',
      'M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1',
      'm5 8 3 8a5 5 0 0 1-6 0zV7',
      'M7 21h10',
    ],
  },
  sprout: {
    paths: [
      'M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3',
      'M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4',
      'M5 21h14',
    ],
  },
  crown: {
    paths: [
      'M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z',
      'M5 21h14',
    ],
  },
  cog: {
    paths: [
      'M11 10.27 7 3.34',
      'm11 13.73-4 6.93',
      'M12 22v-2',
      'M12 2v2',
      'M14 12h8',
      'm17 20.66-1-1.73',
      'm17 3.34-1 1.73',
      'M2 12h2',
      'm20.66 17-1.73-1',
      'm20.66 7-1.73 1',
      'm3.34 17 1.73-1',
      'm3.34 7 1.73 1',
    ],
    circles: [
      [12, 12, 2],
      [12, 12, 8],
    ],
  },
  globe: {
    paths: [
      'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20',
      'M2 12h20',
    ],
    circles: [[12, 12, 10]],
  },
  flag: {
    paths: [
      'M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528',
    ],
  },
  shield: {
    paths: [
      'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
    ],
  },
  handshake: {
    paths: [
      'm11 17 2 2a1 1 0 1 0 3-3',
      'm14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4',
      'm21 3 1 11h-2',
      'M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3',
      'M3 4h8',
    ],
  },
  landmark: {
    paths: [
      'M10 18v-7',
      'M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z',
      'M14 18v-7',
      'M18 18v-7',
      'M3 22h18',
      'M6 18v-7',
    ],
  },
  zap: {
    paths: [
      'M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z',
    ],
  },
  compass: {
    paths: [
      'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z',
    ],
    circles: [[12, 12, 10]],
  },
  users: {
    paths: [
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
      'M16 3.128a4 4 0 0 1 0 7.744',
      'M22 21v-2a4 4 0 0 0-3-3.87',
    ],
    circles: [[9, 7, 4]],
  },
  hexagon: {
    paths: [
      'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16',
    ],
  },
  sparkles: {
    paths: [
      'M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z',
      'M20 2v4',
      'M22 4h-4',
    ],
    circles: [[4, 20, 2]],
  },
  coins: {
    paths: [
      'M13.744 17.736a6 6 0 1 1-7.48-7.48',
      'M15 6h1v4',
      'm6.134 14.768.866-.5 2 3.464',
    ],
    circles: [[16, 8, 6]],
  },
  trending: {
    paths: ['M16 7h6v6', 'm22 7-8.5 8.5-5-5L2 17'],
  },
  flame: {
    paths: [
      'M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4',
    ],
  },
};

function drawIconStrokes(
  ctx: CanvasRenderingContext2D,
  icon: EmblemIcon,
  color: string
): void {
  if (icon === 'yin') return;
  const shape = LUCIDE_SHAPES[icon];
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const d of shape.paths) {
    ctx.stroke(new Path2D(d));
  }
  if (shape.circles) {
    for (const [cx, cy, cr] of shape.circles) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.stroke();
    }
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

    // Exact 1:1 match with IdentityEmblemBadge.tsx: iconSize = diameter * 0.44
    const scale = (r * 0.44) / 12;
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
