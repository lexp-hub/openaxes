/**
 * @fileoverview Unified open-source vector icon system (MIT-licensed lucide-react)
 * for OpenAxes' 12 analytical sub-axes, 4 analytical domains, 8 political spectrum
 * families, and 8 policy issues — ensuring consistent iconography across Home,
 * Results, FullDossierPanel, SpectraRoseChart, and Atlas.
 */
import {
  BookOpen,
  Briefcase,
  Coins,
  Compass,
  Cpu,
  Crown,
  Feather,
  Flame,
  Globe,
  HeartHandshake,
  KeyRound,
  Landmark,
  Leaf,
  Network,
  Percent,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Trees,
  TrendingUp,
  Users,
  Vote,
  Waypoints,
  Zap,
} from 'lucide-react';
import type { SpectrumFamilyId, SubAxisDomain } from '@/engine/math/projectionsExtended';

export function SubAxisIcon({
  id,
  size = 15,
  color = '#FFFFFF',
  strokeWidth = 2.1,
}: {
  id: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const props = { size, color, strokeWidth, 'aria-hidden': true as const };
  switch (id) {
    case 'sub_territorial':
      return <Network {...props} />;
    case 'sub_executive':
      return <Vote {...props} />;
    case 'sub_enforcement':
      return <ShieldCheck {...props} />;
    case 'sub_ownership':
      return <KeyRound {...props} />;
    case 'sub_coordination':
      return <TrendingUp {...props} />;
    case 'sub_welfare':
      return <HeartHandshake {...props} />;
    case 'sub_integration':
      return <Globe {...props} />;
    case 'sub_secularity':
      return <BookOpen {...props} />;
    case 'sub_rehab':
      return <RefreshCw {...props} />;
    case 'sub_ai_tech':
      return <Cpu {...props} />;
    case 'sub_climate':
      return <Leaf {...props} />;
    case 'sub_scale':
      return <Trees {...props} />;
    default:
      return <Compass {...props} />;
  }
}

export function SubAxisBadge({
  id,
  color,
  size = 26,
  iconSize = 14,
}: {
  id: string;
  color: string;
  size?: number;
  iconSize?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${Math.max(6, Math.round(size * 0.3))}px`,
        background: color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <SubAxisIcon id={id} size={iconSize} color="#FFFFFF" strokeWidth={2.15} />
    </span>
  );
}

export function DomainIcon({
  domain,
  size = 13,
  color = 'currentColor',
  strokeWidth = 2.1,
}: {
  domain: SubAxisDomain;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const props = { size, color, strokeWidth, 'aria-hidden': true as const };
  switch (domain) {
    case 'governance':
      return <Landmark {...props} />;
    case 'economy':
      return <Coins {...props} />;
    case 'society':
      return <Users {...props} />;
    case 'future_planet':
      return <Sprout {...props} />;
  }
}

export function SpectrumIcon({
  id,
  size = 14,
  color = '#FFFFFF',
  strokeWidth = 2.1,
}: {
  id: SpectrumFamilyId;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const props = { size, color, strokeWidth, 'aria-hidden': true as const };
  switch (id) {
    case 'radical_left':
      return <Flame {...props} />;
    case 'left':
      return <HeartHandshake {...props} />;
    case 'center':
      return <Compass {...props} />;
    case 'right':
      return <Briefcase {...props} />;
    case 'conservatism':
      return <Crown {...props} />;
    case 'heterodox':
      return <Sparkles {...props} />;
    case 'libertarian':
      return <Feather {...props} />;
    case 'anarchist':
      return <Waypoints {...props} />;
    default:
      return <Compass {...props} />;
  }
}

export function SpectrumBadge({
  id,
  color,
  size = 26,
  iconSize = 14,
}: {
  id: SpectrumFamilyId;
  color: string;
  size?: number;
  iconSize?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${Math.max(6, Math.round(size * 0.3))}px`,
        background: color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <SpectrumIcon id={id} size={iconSize} color="#FFFFFF" strokeWidth={2.15} />
    </span>
  );
}

export function PolicyIcon({
  id,
  size = 14,
  color = '#FFFFFF',
  strokeWidth = 2.1,
}: {
  id: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const props = { size, color, strokeWidth, 'aria-hidden': true as const };
  switch (id) {
    case 'healthcare_commons':
      return <Stethoscope {...props} />;
    case 'ai_tech_policy':
      return <Cpu {...props} />;
    case 'climate_caps':
      return <Leaf {...props} />;
    case 'criminal_justice':
      return <Scale {...props} />;
    case 'local_referenda':
      return <Vote {...props} />;
    case 'wealth_land_tax':
      return <Percent {...props} />;
    case 'civic_pluralism':
      return <Globe {...props} />;
    case 'energy_scale':
      return <Zap {...props} />;
    default:
      return <Compass {...props} />;
  }
}

export function PolicyBadge({
  id,
  color,
  size = 26,
  iconSize = 14,
}: {
  id: string;
  color: string;
  size?: number;
  iconSize?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${Math.max(6, Math.round(size * 0.3))}px`,
        background: color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <PolicyIcon id={id} size={iconSize} color="#FFFFFF" strokeWidth={2.15} />
    </span>
  );
}
