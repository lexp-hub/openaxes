import Link from 'next/link';
import { MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import { AXIS_COLORS, AxisIcon } from '@/components/icons/AxisIcon';
import {
  GovernmentCategoryBadge,
  SpectrumIcon,
  classifyGovernmentCategory,
} from '@/components/icons/SubAxisIcon';
import coreAxes from '@/data/axes/core_axes.json';
import type { AnchorMatch, AxisDefinition, AxisName } from '@/engine/dag/types';
import {
  FormOfGovernment,
  SPECTRUM_FAMILIES,
  classifyAnchorFamily,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const AXES_DEF = coreAxes as AxisDefinition[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export interface HeroCountryPreview {
  id: string;
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  fitPct: number;
}

interface HeroPreviewCardProps {
  positions: Float64Array;
  topAnchor: AnchorMatch;
  topGov: { government: FormOfGovernment; fitPct: number };
  topState: HeroCountryPreview;
}

/**
 * Dedicated, high-contrast, theme-aware result preview card for the Home hero.
 * Uses OpenAxes light/dark semantic tokens so every label and bar stays crisp
 * in both modes instead of shrinking a dense poster.
 */
export function HeroPreviewCard({
  positions,
  topAnchor,
  topGov,
  topState,
}: HeroPreviewCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  const familyId = classifyAnchorFamily(topAnchor.anchor);
  const familyMeta =
    SPECTRUM_FAMILIES.find((f) => f.id === familyId) ?? SPECTRUM_FAMILIES[2]!;
  const govCat = classifyGovernmentCategory(topGov.government);
  const matchPct = Math.round(topAnchor.confidenceScore);

  return (
    <div
      className="oa-card oa-hero-stagger oa-d3"
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '22px',
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        overflow: 'hidden',
      }}
    >
      {/* Card Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--hair)',
        }}
      >
        <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--quiet)', letterSpacing: '0.01em' }}>
          {isIt ? 'Anteprima risultato' : 'Result preview'}
        </span>
        <Link
          href="/results?demo=1"
          className="oa-btn oa-btn-secondary"
          style={{ padding: '6px 13px', fontSize: '12px' }}
        >
          {isIt ? 'Vedi esempio →' : 'View sample →'}
        </Link>
      </div>

      {/* Top Match Identity Block */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <img
          src={`${BASE_PATH}/portraits/${topAnchor.anchor.anchor_id}.jpg`}
          alt={topAnchor.anchor.thinker_name}
          width={54}
          height={54}
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            objectFit: 'cover',
            objectPosition: 'top center',
            border: '1px solid var(--card-border)',
            flexShrink: 0,
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'var(--card-soft)',
              border: '1px solid var(--card-border)',
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--ink-strong)',
              marginBottom: '4px',
            }}
          >
            <SpectrumIcon id={familyId} size={11} color={familyMeta.color} />
            {isIt ? familyMeta.title_it : familyMeta.title_en}
          </span>
          <h3
            className="oa-serif"
            style={{
              margin: 0,
              fontSize: 'clamp(19px, 2.2vw, 22px)',
              lineHeight: 1.15,
              color: 'var(--ink-strong)',
            }}
          >
            {topAnchor.anchor.label}
          </h3>
          <div style={{ fontSize: '12.5px', color: 'var(--quiet)', marginTop: '2px' }}>
            {topAnchor.anchor.thinker_name}
          </div>
        </div>
        <div
          style={{
            minWidth: '54px',
            height: '54px',
            padding: '0 10px',
            borderRadius: '999px',
            border: '2px solid var(--accent-em)',
            background: 'var(--brand-soft)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <span
            className="oa-mono"
            style={{
              fontSize: '16px',
              fontWeight: 800,
              color: 'var(--accent-em)',
              lineHeight: 1,
            }}
          >
            {matchPct}%
          </span>
        </div>
      </div>

      {/* 6 Crisp Bipolar Axis Bars */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          padding: '14px 14px',
          borderRadius: '14px',
          background: 'var(--card-soft)',
          border: '1px solid var(--card-border)',
        }}
      >
        {AXES_DEF.map((ax, idx) => {
          const val = positions[idx] ?? 0;
          const pct = Math.min(99, Math.max(51, Math.round(50 + Math.abs(val) / 2)));
          const axIt = isIt ? AXIS_IT[ax.name as AxisName] : null;
          const pole =
            val >= 0
              ? axIt
                ? axIt.positive_pole
                : ax.positive_pole
              : axIt
              ? axIt.negative_pole
              : ax.negative_pole;
          const color = AXIS_COLORS[ax.name];
          return (
            <div key={ax.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--ink-strong)',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '6px',
                      background: color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AxisIcon axis={ax.name} size={11} color="#FFFFFF" strokeWidth={2.2} />
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {pole}
                  </span>
                </span>
                <span
                  className="oa-mono"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--ink-strong)',
                    flexShrink: 0,
                  }}
                >
                  {pct}%
                </span>
              </div>
              <div
                style={{
                  height: '6px',
                  borderRadius: '999px',
                  background: 'var(--hair-strong)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer: Ideal Government + Closest State */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '10px 11px',
            borderRadius: '12px',
            background: 'var(--card-soft)',
            border: '1px solid var(--card-border)',
            minWidth: 0,
          }}
        >
          <GovernmentCategoryBadge category={govCat} size={28} iconSize={14} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isIt ? 'Governo' : 'Government'}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--ink-strong)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {isIt ? topGov.government.name_it : topGov.government.name_en}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '10px 11px',
            borderRadius: '12px',
            background: 'var(--card-soft)',
            border: '1px solid var(--card-border)',
            minWidth: 0,
          }}
        >
          <MiniFlag colors={topState.flag_colors} id={topState.id} width={28} height={19} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--quiet)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isIt ? 'Paese affine' : 'Closest state'}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--ink-strong)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {isIt ? topState.name_it : topState.name_en} · {Math.round(topState.fitPct)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
