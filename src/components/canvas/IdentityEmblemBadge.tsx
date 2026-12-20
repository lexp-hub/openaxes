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

function EmblemGlyph({ icon, color }: { icon: EmblemIcon; color: string }) {
  switch (icon) {
    case 'scales':
      return (
        <g stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 20h24M24 14v22M17 36h14M14 20l-3 7h6l-3-7ZM34 20l-3 7h6l-3-7Z" />
        </g>
      );
    case 'leaf':
      return (
        <path
          d="M15 33c0-10 8-18 19-19-1 11-9 19-19 19Zm0 0 11-11"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'crown':
      return (
        <path
          d="M12 31l2-14 7 6 3-9 3 9 7-6 2 14H12Zm0 4h24"
          stroke={color}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'gear':
      return (
        <g stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <circle cx="24" cy="24" r="6" />
          <path d="M24 12v4M24 32v4M12 24h4M32 24h4M15.5 15.5l2.8 2.8M29.7 29.7l2.8 2.8M32.5 15.5l-2.8 2.8M18.3 29.7l-2.8 2.8" />
        </g>
      );
    case 'globe':
      return (
        <g stroke={color} strokeWidth="2.2" fill="none">
          <circle cx="24" cy="24" r="11" />
          <ellipse cx="24" cy="24" rx="5" ry="11" />
          <path d="M13 24h22M15 18h18M15 30h18" />
        </g>
      );
    case 'flag':
      return (
        <g stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M16 36V13M16 14h16l-3 5.5 3 5.5H16" />
        </g>
      );
    case 'shield':
      return (
        <path
          d="M24 12l11 4v8c0 7-5 11-11 13-6-2-11-6-11-13v-8l11-4Z"
          stroke={color}
          strokeWidth="2.4"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'flame':
      return (
        <path
          d="M24 12c2 5 9 8 9 15a9 9 0 1 1-18 0c0-4 2-7 5-10 0 3 2 4 4 4-1-3-1-6 0-9Z"
          stroke={color}
          strokeWidth="2.3"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'hex':
      return (
        <path
          d="M24 12l10.4 6v12L24 36l-10.4-6V18L24 12Z"
          stroke={color}
          strokeWidth="2.4"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'columns':
      return (
        <g stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 18l12-6 12 6H12ZM16 22v10M24 22v10M32 22v10M12 35h24" />
        </g>
      );
    case 'spark':
      return (
        <path
          d="M26 11L15 26h8l-2 11 12-15h-8l1-11Z"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'yin':
      return (
        <g>
          <path d="M24 4a20 20 0 0 1 0 40 10 10 0 0 1 0-20 10 10 0 0 0 0-20Z" fill="#FFFFFF" />
          <path d="M24 4a20 20 0 0 0 0 40 10 10 0 0 0 0-20 10 10 0 0 1 0-20Z" fill="#111827" />
          <circle cx="24" cy="14" r="3" fill="#FFFFFF" />
          <circle cx="24" cy="34" r="3" fill="#111827" />
        </g>
      );
  }
}

/** Circular ideological identity emblem badge derived from the 6-axis profile. */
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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px' }}>
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.14))' }}>
        {emblem.icon === 'yin' ? (
          <>
            <circle cx="24" cy="24" r="21" fill="#111827" stroke="#18181B" strokeWidth="2" />
            <EmblemGlyph icon="yin" color={emblem.accent} />
          </>
        ) : emblem.secondaryBg ? (
          <>
            <defs>
              <clipPath id={`clip-${emblem.id}`}>
                <circle cx="24" cy="24" r="21" />
              </clipPath>
            </defs>
            <g clipPath={`url(#clip-${emblem.id})`}>
              <rect x="0" y="0" width="48" height="48" fill={emblem.bg} />
              <polygon points="0,48 48,0 48,48" fill={emblem.secondaryBg} />
            </g>
            <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="2" />
            <EmblemGlyph icon={emblem.icon} color={emblem.accent} />
          </>
        ) : (
          <>
            <circle cx="24" cy="24" r="21" fill={emblem.bg} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
            <EmblemGlyph icon={emblem.icon} color={emblem.accent} />
          </>
        )}
      </svg>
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
