import {
  Cog,
  Compass,
  Crown,
  Flag,
  Globe,
  Handshake,
  Hexagon,
  Landmark,
  Scale,
  Shield,
  Sparkles,
  Sprout,
  Users,
  Zap,
} from 'lucide-react';
import type { EmblemIcon, IdeologyEmblem } from '@/engine/math/projectionsExtended';

/** Miniature crisp vector flag rendered from 2 or 3 hex stripe colors. */
export function MiniFlag({
  colors,
  width = 24,
  height = 16,
}: {
  colors?: string[];
  width?: number;
  height?: number;
}) {
  const palette = colors && colors.length > 0 ? colors : ['#334155', '#E2E8F0'];
  const stripeH = height / palette.length;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        borderRadius: '3px',
        border: '1px solid rgba(0, 0, 0, 0.14)',
        flexShrink: 0,
        display: 'block',
      }}
      aria-hidden="true"
    >
      {palette.map((c, idx) => (
        <rect key={`${c}-${idx}`} x={0} y={idx * stripeH} width={width} height={stripeH + 0.3} fill={c} />
      ))}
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
  locale: 'en' | 'it';
  size?: number;
}) {
  const isIt = locale === 'it';
  const iconSize = Math.round(size * 0.44);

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
          <svg width={size} height={size} viewBox="0 0 48 48" style={{ position: 'relative' }} aria-hidden="true">
            <path d="M24 0a24 24 0 0 1 0 48 12 12 0 0 1 0-24 12 12 0 0 0 0-24Z" fill="#FFFFFF" />
            <path d="M24 0a24 24 0 0 0 0 48 12 12 0 0 0 0-24 12 12 0 0 1 0-24Z" fill="#111827" />
            <circle cx="24" cy="12" r="3.4" fill="#FFFFFF" />
            <circle cx="24" cy="36" r="3.4" fill="#111827" />
          </svg>
        ) : (
          <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <EmblemLucideIcon icon={emblem.icon} color={emblem.accent} size={iconSize} />
          </span>
        )}
      </div>
      <div>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.2 }}>
          {isIt ? emblem.label_it : emblem.label_en}
        </div>
        <div className="oa-mono" style={{ fontSize: '0.66rem', color: 'var(--quiet)', marginTop: '2px' }}>
          {isIt ? emblem.slot_it : emblem.slot_en}
        </div>
      </div>
    </div>
  );
}
