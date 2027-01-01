import {
  Cog,
  Coins,
  Compass,
  Crown,
  Flag,
  Flame,
  Globe,
  Handshake,
  Hexagon,
  Landmark,
  Scale,
  Shield,
  Sparkles,
  Sprout,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { getFlagPrimitives } from '@/engine/flags/flagRenderer';
import type { EmblemIcon, IdeologyEmblem } from '@/engine/math/projectionsExtended';
import { EMBLEM_PL, pickText } from '@/i18n/pl_labels';
import type { Locale } from '@/i18n/useLocale';

/** Miniature crisp vexillological vector flag rendered from the unified 30×20 renderer. */
export function MiniFlag({
  id,
  colors,
  width = 24,
  height = 16,
}: {
  id?: string;
  colors?: string[];
  width?: number;
  height?: number;
}) {
  const prims = getFlagPrimitives(id, colors);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 30 20"
      preserveAspectRatio="xMidYMid slice"
      style={{
        borderRadius: '3px',
        border: '1px solid rgba(0, 0, 0, 0.16)',
        flexShrink: 0,
        display: 'block',
      }}
      aria-hidden="true"
    >
      {prims.map((p, idx) => {
        if (p.kind === 'rect') {
          return <rect key={idx} x={p.x} y={p.y} width={p.w} height={p.h} fill={p.fill} />;
        }
        if (p.kind === 'circle') {
          return <circle key={idx} cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} />;
        }
        if (p.kind === 'line') {
          return (
            <line
              key={idx}
              x1={p.x1}
              y1={p.y1}
              x2={p.x2}
              y2={p.y2}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
            />
          );
        }
        return (
          <polygon
            key={idx}
            points={p.points.map(([px, py]) => `${px},${py}`).join(' ')}
            fill={p.fill}
          />
        );
      })}
    </svg>
  );
}

function EmblemLucideIcon({ icon, color, size }: { icon: EmblemIcon; color: string; size: number }) {
  const props = { size, color, strokeWidth: 2.1, 'aria-hidden': true as const };
  switch (icon) {
    case 'scales':
      return <Scale {...props} />;
    case 'sprout':
      return <Sprout {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'cog':
      return <Cog {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'handshake':
      return <Handshake {...props} />;
    case 'landmark':
      return <Landmark {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'hexagon':
      return <Hexagon {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'coins':
      return <Coins {...props} />;
    case 'trending':
      return <TrendingUp {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'yin':
      return null;
  }
}

/**
 * Solid flat circular ideological identity emblem badge powered by open-source
 * lucide-react vector icons (no drop shadows, no gradients).
 */
export function IdentityEmblemBadge({
  emblem,
  locale,
  size = 76,
}: {
  emblem: IdeologyEmblem;
  locale: Locale;
  size?: number;
}) {
  const iconSize = Math.round(size * 0.44);
  const plEmblem = EMBLEM_PL[emblem.label_en];
  const label = locale === 'pl' ? (plEmblem?.label ?? emblem.label_en) : locale === 'it' ? emblem.label_it : emblem.label_en;
  const slot = locale === 'pl' ? (plEmblem?.slot ?? emblem.slot_en) : locale === 'it' ? emblem.slot_it : emblem.slot_en;
  void pickText;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px' }}>
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '999px',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: emblem.bg,
          border: '2px solid rgba(17, 24, 39, 0.16)',
          flexShrink: 0,
        }}
      >
        {emblem.secondaryBg && emblem.icon !== 'yin' && (
          <svg
            width={size}
            height={size}
            viewBox="0 0 48 48"
            style={{ position: 'absolute', inset: 0 }}
            aria-hidden="true"
          >
            <polygon points="0,48 48,0 48,48" fill={emblem.secondaryBg} />
          </svg>
        )}
        {emblem.icon === 'yin' ? (
          <svg width={size} height={size} viewBox="0 0 48 48" style={{ position: 'relative', display: 'block' }} aria-hidden="true">
            <circle cx="24" cy="24" r="24" fill="#000000" />
            <path d="M24 0 A24 24 0 0 1 24 48 A12 12 0 0 1 24 24 A12 12 0 0 0 24 0 Z" fill="#FFFFFF" />
            <circle cx="24" cy="12" r="4" fill="#FFFFFF" />
            <circle cx="24" cy="36" r="4" fill="#000000" />
          </svg>
        ) : (
          <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <EmblemLucideIcon icon={emblem.icon} color={emblem.accent} size={iconSize} />
          </span>
        )}
      </div>
      <div>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.2 }}>
          {label}
        </div>
        <div className="oa-mono" style={{ fontSize: '0.66rem', color: 'var(--quiet)', marginTop: '2px' }}>
          {slot}
        </div>
      </div>
    </div>
  );
}
