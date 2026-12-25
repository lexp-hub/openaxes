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
  LayoutGrid,
  Leaf,
  Network,
  Percent,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Swords,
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

export type GovCategoryId =
  | 'participatory'
  | 'constitutional'
  | 'federal'
  | 'monarchic_trad'
  | 'authoritarian'
  | 'technocratic'
  | 'libertarian'
  | 'communitarian_eco';

export interface GovCategoryMeta {
  id: GovCategoryId;
  label_en: string;
  label_it: string;
  color: string;
}

export const GOV_CATEGORIES: GovCategoryMeta[] = [
  { id: 'participatory', label_en: 'Participatory & Direct', label_it: 'Partecipativa e Diretta', color: '#16A34A' },
  { id: 'constitutional', label_en: 'Constitutional & Parliamentary', label_it: 'Costituzionale e Parlamentare', color: '#2563EB' },
  { id: 'federal', label_en: 'Federal & Consociational', label_it: 'Federale e Consociativa', color: '#0D9488' },
  { id: 'monarchic_trad', label_en: 'Monarchic & Traditional', label_it: 'Monarchica e Tradizionale', color: '#B45309' },
  { id: 'authoritarian', label_en: 'Authoritarian & Sovereignist', label_it: 'Autoritaria e Sovranista', color: '#B91C1C' },
  { id: 'technocratic', label_en: 'Technocratic & Planned', label_it: 'Tecnocratica e Pianificata', color: '#7C3AED' },
  { id: 'libertarian', label_en: 'Libertarian & Polycentric', label_it: 'Libertaria e Policentrica', color: '#CA8A04' },
  { id: 'communitarian_eco', label_en: 'Communitarian & Ecological', label_it: 'Comunitaria ed Ecologica', color: '#15803D' },
];

export const GOV_CATEGORY_MAP: Record<GovCategoryId, GovCategoryMeta> = GOV_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GovCategoryId, GovCategoryMeta>
);

const GOV_ID_CATEGORY: Record<string, GovCategoryId> = {
  // Participatory & Direct
  confederal_direct: 'participatory',
  council_syndicalist: 'participatory',
  sortition_assembly: 'participatory',
  liquid_digital: 'participatory',
  guild_socialist: 'participatory',
  ancom_federation: 'participatory',
  citizens_assembly_mixed: 'participatory',
  digital_open_democracy: 'participatory',
  municipal_network: 'participatory',
  anarchist_federation: 'participatory',
  // Constitutional & Parliamentary
  parliamentary_welfare: 'constitutional',
  constitutional_liberal: 'constitutional',
  ordoliberal_social_market: 'constitutional',
  civic_republican: 'constitutional',
  codetermination_republic: 'constitutional',
  parliamentary_socialism: 'constitutional',
  // Federal & Consociational
  federal_consensus: 'federal',
  presidential_federal: 'federal',
  deliberative_federation: 'federal',
  cantonal_direct: 'federal',
  liberal_social_fed: 'federal',
  consociational_democracy: 'federal',
  // Monarchic & Traditional
  constitutional_monarchy: 'monarchic_trad',
  communitarian_commonwealth: 'monarchic_trad',
  distributist_subsidiary: 'monarchic_trad',
  ethical_charter: 'monarchic_trad',
  // Authoritarian & Sovereignist
  unitary_dirigiste: 'authoritarian',
  sovereign_realist: 'authoritarian',
  corporatist_chamber: 'authoritarian',
  integral_national_state: 'authoritarian',
  // Technocratic & Planned
  developmental_technocracy: 'technocratic',
  cybernetic_planning: 'technocratic',
  noocracy_epistocracy: 'technocratic',
  eco_modern_technate: 'technocratic',
  meritocratic_exam_state: 'technocratic',
  // Libertarian & Polycentric
  minarchist_republic: 'libertarian',
  polycentric_voluntary: 'libertarian',
  charter_polycentric: 'libertarian',
  merchant_thalassocracy: 'libertarian',
  agorist_polycentric: 'libertarian',
  georgist_commonwealth: 'libertarian',
  mutualist_federation: 'libertarian',
  network_charter_city: 'libertarian',
  // Communitarian & Ecological
  bioregional_commune: 'communitarian_eco',
  eco_stewardship: 'communitarian_eco',
  commons_trust_republic: 'communitarian_eco',
  steady_state_republic: 'communitarian_eco',
  traditional_subsidiary: 'communitarian_eco',
};

export function classifyGovernmentCategory(gov: { id: string; category_en?: string }): GovCategoryId {
  const mapped = GOV_ID_CATEGORY[gov.id];
  if (mapped) return mapped;
  const cat = (gov.category_en ?? '').toLowerCase();
  if (cat.includes('partic') || cat.includes('delib') || cat.includes('stateless')) return 'participatory';
  if (cat.includes('fed')) return 'federal';
  if (cat.includes('trad') || cat.includes('monarch')) return 'monarchic_trad';
  if (cat.includes('auth') || cat.includes('nation') || cat.includes('dirig')) return 'authoritarian';
  if (cat.includes('tech')) return 'technocratic';
  if (cat.includes('poly') || cat.includes('market') || cat.includes('libert')) return 'libertarian';
  if (cat.includes('eco') || cat.includes('communit')) return 'communitarian_eco';
  return 'constitutional';
}

export function GovernmentCategoryIcon({
  category,
  size = 15,
  color = '#FFFFFF',
  strokeWidth = 2.1,
}: {
  category: GovCategoryId;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const props = { size, color, strokeWidth, 'aria-hidden': true as const };
  switch (category) {
    case 'participatory':
      return <Vote {...props} />;
    case 'constitutional':
      return <Landmark {...props} />;
    case 'federal':
      return <Network {...props} />;
    case 'monarchic_trad':
      return <Crown {...props} />;
    case 'authoritarian':
      return <ShieldAlert {...props} />;
    case 'technocratic':
      return <Cpu {...props} />;
    case 'libertarian':
      return <Feather {...props} />;
    case 'communitarian_eco':
      return <Sprout {...props} />;
  }
}

export function GovernmentCategoryBadge({
  category,
  size = 32,
  iconSize = 16,
}: {
  category: GovCategoryId;
  size?: number;
  iconSize?: number;
}) {
  const meta = GOV_CATEGORY_MAP[category];
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${Math.max(7, Math.round(size * 0.28))}px`,
        background: meta.color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <GovernmentCategoryIcon category={category} size={iconSize} color="#FFFFFF" strokeWidth={2.15} />
    </span>
  );
}

export function ArchiveSubcatIcon({
  subcat,
  size = 13,
  color = 'currentColor',
  strokeWidth = 2.1,
}: {
  subcat: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const props = { size, color, strokeWidth, 'aria-hidden': true as const };
  switch (subcat) {
    case 'all':
      return <LayoutGrid {...props} />;
    case 'ideologies':
      return <Compass {...props} />;
    case 'democracy':
      return <Landmark {...props} />;
    case 'economics':
      return <Coins {...props} />;
    case 'ethics':
      return <Scale {...props} />;
    case 'geopolitics':
      return <Globe {...props} />;
    case 'tech_ecology':
      return <Cpu {...props} />;
    case 'scenarios':
      return <Swords {...props} />;
    default:
      return <Compass {...props} />;
  }
}
