import {
  Award,
  Briefcase,
  Coins,
  Compass,
  Cpu,
  Flag,
  Flame,
  Globe,
  Handshake,
  HeartHandshake,
  Home,
  KeyRound,
  Landmark,
  Layers,
  MapPin,
  MessageSquare,
  Network,
  Percent,
  Scale,
  Shield,
  Sparkles,
  Sprout,
  Star,
  Store,
  Sun,
  Trees,
  Users,
  Vote,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface CoreValueIconMeta {
  Icon: LucideIcon;
  color: string;
}

export const CORE_VALUE_ICON_MAP: Record<string, CoreValueIconMeta> = {
  autonomy_order: { Icon: Shield, color: '#234739' },
  commons_property: { Icon: Coins, color: '#8C3B38' },
  pluralism_heritage: { Icon: Users, color: '#345B7A' },
  acceleration_precaution: { Icon: Zap, color: '#5C4872' },
  biosphere_industry: { Icon: Sprout, color: '#346642' },
  restoration_deterrence: { Icon: Scale, color: '#2A6966' },
  subsidiarity_centralism: { Icon: MapPin, color: '#2B625D' },
  deliberation_decisiveness: { Icon: MessageSquare, color: '#6E4452' },
  equity_merit: { Icon: Award, color: '#9A5638' },
  open_inquiry_stability: { Icon: Compass, color: '#325F7D' },
  corporate_activism: { Icon: Briefcase, color: '#7F3B4A' },
  mutualism_monopoly: { Icon: Handshake, color: '#275E58' },
  distributism_scale: { Icon: Home, color: '#967330' },
  syndicalism_hierarchy: { Icon: Wrench, color: '#8C3B38' },
  monetary_commons: { Icon: Landmark, color: '#424B73' },
  civic_federalism: { Icon: Network, color: '#2E586E' },
  reform_revolution: { Icon: Flame, color: '#7C3F2C' },
  direct_indirect_democracy: { Icon: Vote, color: '#2E4A6F' },
  civil_libertarianism: { Icon: KeyRound, color: '#3A6E8C' },
  egoism_altruism: { Icon: HeartHandshake, color: '#783330' },
  internationalism_sovereignism: { Icon: Globe, color: '#275E6E' },
  europeanism_localism: { Icon: Star, color: '#2B4673' },
  anti_organicism_hierarchy: { Icon: Layers, color: '#48565E' },
  ecomodernism_ecocommunism: { Icon: Cpu, color: '#2E664E' },
  distributist_mutualism: { Icon: Store, color: '#2B625D' },
  progressive_flat_tax: { Icon: Percent, color: '#8E7034' },
  anthropological_pessimism: { Icon: Sun, color: '#475569' },
  post_left_party: { Icon: Sparkles, color: '#242B27' },
  communalism_atomism: { Icon: Trees, color: '#3E6642' },
  national_syndicalism_guilds: { Icon: Flag, color: '#6E2F2C' },
};

const FALLBACK_META: CoreValueIconMeta = { Icon: Compass, color: '#234739' };

export function getCoreValueMeta(id: string): CoreValueIconMeta {
  return CORE_VALUE_ICON_MAP[id] ?? FALLBACK_META;
}

export function CoreValueIcon({
  id,
  size = 16,
  color,
  strokeWidth = 2,
}: {
  id: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const meta = getCoreValueMeta(id);
  const Icon = meta.Icon;
  return <Icon size={size} color={color ?? meta.color} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function CoreValueBadge({
  id,
  size = 34,
  iconSize,
}: {
  id: string;
  size?: number;
  iconSize?: number;
}) {
  const meta = getCoreValueMeta(id);
  const Icon = meta.Icon;
  const iSize = iconSize ?? Math.round(size * 0.48);

  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '10px',
        background: `${meta.color}18`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon size={iSize} color={meta.color} strokeWidth={2.05} />
    </span>
  );
}
