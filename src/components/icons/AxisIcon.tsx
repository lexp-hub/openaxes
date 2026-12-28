/**
 * @fileoverview Unified open-source vector icon helpers (MIT-licensed lucide-react)
 * for OpenAxes' six foundational axes, plus plain-language beginner guides and
 * crisp inline SVG glyph paths for direct embedding inside TreeTopology nodes.
 */
import { Coins, Landmark, Scale, Sprout, Users, Zap } from 'lucide-react';
import type { AxisName } from '@/engine/dag/types';

export const AXIS_COLORS: Record<AxisName, string> = {
  Sovereignty: '#3B6B8C',
  Economy: '#B35243',
  Culture: '#2D6F5B',
  Progress: '#6B548A',
  Ecology: '#46784B',
  Justice: '#A67632',
};

/**
 * Everyday plain-language guide for each axis so users who are less familiar
 * with political theory immediately understand what a question is asking about.
 */
export const AXIS_PLAIN_GUIDE: Record<AxisName, { en: string; it: string }> = {
  Sovereignty: {
    en: 'Central national government or local communities - who sets the rules? Local regions are also part of this decision.',
    it: 'Chi decide le regole finali: uno Stato centrale forte o le comunità locali e le regioni?',
  },
  Economy: {
    en: 'We share land, work, and wealth in two ways: public or cooperative ownership, or private markets with prices.',
    it: 'Il lavoro e la ricchezza: si organizzano con proprietà comune o cooperativa, oppure attraverso il mercato privato?',
  },
  Culture: {
    en: 'Society handles identity and values. It keeps shared traditions or opens to diverse new norms.',
    it: 'Vivere l\'identità e i valori significa tutelare le tradizioni comuni o favorire pluralismo e cambiamento.',
  },
  Progress: {
    en: 'We adopt big technologies like AI, biotech, and energy at different speeds. Slow down for safety or push ahead?',
    it: 'Adottare nuove tecnologie come l\'IA, la bioetica e l\'energia: bisogna procedere con prudenza o spingere per una rapida implementazione?',
  },
  Ecology: {
    en: 'We treat nature one of two ways. Protect planetary limits first. Or prioritize industrial growth and output.',
    it: 'Trattare la natura significa scegliere: rispettare i limiti ecologici o dare la priorità a crescita e produzione.',
  },
  Justice: {
    en: 'Society responds to crime and harm in two ways. Strict deterrence and punishment is one approach. Or it tries to repair and reintegrate.',
    it: 'Reagire a un reato o un danno. Punizione e deterrenza sono opzioni, ma anche mediazione e riparazione.',
  },
};

export function AxisIcon({
  axis,
  size = 15,
  color,
  strokeWidth = 2.1,
}: {
  axis: AxisName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const c = color ?? AXIS_COLORS[axis] ?? '#2D6F5B';
  switch (axis) {
    case 'Sovereignty':
      return <Landmark size={size} color={c} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'Economy':
      return <Coins size={size} color={c} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'Culture':
      return <Users size={size} color={c} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'Progress':
      return <Zap size={size} color={c} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'Ecology':
      return <Sprout size={size} color={c} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'Justice':
      return <Scale size={size} color={c} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}

export function AxisBadge({
  axis,
  size = 30,
  iconSize,
  color,
}: {
  axis: AxisName;
  size?: number;
  iconSize?: number;
  color?: string;
}) {
  const c = color ?? AXIS_COLORS[axis] ?? '#2D6F5B';
  const iSize = iconSize ?? Math.round(size * 0.5);
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '10px',
        background: `${c}18`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <AxisIcon axis={axis} size={iSize} color={c} strokeWidth={2.05} />
    </span>
  );
}

/**
 * Renders crisp Lucide-compatible 24x24 vector path geometry directly inside
 * an inline `<svg>` element (e.g. TreeTopology node badges).
 */
export function AxisSvgGlyph({
  axis,
  x,
  y,
  size = 16,
  color,
}: {
  axis: AxisName;
  x: number;
  y: number;
  size?: number;
  color?: string;
}) {
  const scale = size / 24;
  const stroke = color ?? AXIS_COLORS[axis] ?? '#234739';

  return (
    <g
      transform={`translate(${x - size / 2}, ${y - size / 2}) scale(${scale})`}
      fill="none"
      stroke={stroke}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {axis === 'Sovereignty' && (
        <>
          <polygon points="12 3 21 8 3 8 12 3" />
          <line x1="6" y1="11" x2="6" y2="17" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
          <line x1="18" y1="11" x2="18" y2="17" />
          <line x1="3" y1="20" x2="21" y2="20" />
        </>
      )}
      {axis === 'Economy' && (
        <>
          <circle cx="9" cy="9" r="5.5" />
          <path d="M18.2 10.6a5.5 5.5 0 1 1-7.6 7.6" />
          <path d="M9 6.5v5" />
          <path d="M7.3 8.2h2.6a1.1 1.1 0 0 1 0 2.2H7.6" />
        </>
      )}
      {axis === 'Culture' && (
        <>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 19a6 6 0 0 1 12 0" />
          <circle cx="17" cy="9.5" r="2.5" />
          <path d="M16.5 19a4.5 4.5 0 0 0-1.5-3.4c.5-.4 1.2-.6 2-.6a4.5 4.5 0 0 1 4 4" />
        </>
      )}
      {axis === 'Progress' && (
        <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" />
      )}
      {axis === 'Ecology' && (
        <>
          <path d="M12 21V11" />
          <path d="M12 13C12 8.5 8 6 4 6c0 4 2.5 7 8 7Z" />
          <path d="M12 11c0-4.5 4-7 8-7 0 4-2.5 7-8 7Z" />
          <path d="M7 21h10" />
        </>
      )}
      {axis === 'Justice' && (
        <>
          <path d="M12 3v17" />
          <path d="M5 7h14" />
          <path d="M5 7l-2.5 6h5L5 7Z" />
          <path d="M19 7l-2.5 6h5L19 7Z" />
          <path d="M8 20h8" />
        </>
      )}
    </g>
  );
}
