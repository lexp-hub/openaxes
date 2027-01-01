import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { TestMode } from '@/engine/dag/types';
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface BranchIndicatorProps {
  mode: TestMode;
  visitedCount: number;
  isReviewingDeferred?: boolean;
}

export function BranchIndicator({
  mode,
  visitedCount,
  isReviewingDeferred = false,
}: BranchIndicatorProps) {
  const locale = useLocaleStore((s) => s.locale);
  const config = MODE_CONFIGS[mode];
  const current = Math.min(config.targetNodes, visitedCount + 1);
  const progressPct = Math.min(100, Math.round((visitedCount / config.targetNodes) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div
        className="oa-progress-rail"
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: '100%',
            background: 'var(--accent-em)',
            borderRadius: '999px',
            transition: 'width 0.2s ease',
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '0.88rem',
          fontWeight: 600,
          color: 'var(--ink-strong)',
        }}
      >
        <span className="oa-mono">
          {current} / {config.targetNodes}
        </span>
        {isReviewingDeferred && (
          <span style={{ fontSize: '0.82rem', color: 'var(--accent-em)', fontWeight: 500 }}>
            {L(locale, 'Reviewing skipped', 'Ripasso rimandate', 'Przegląd pominiętych')}
          </span>
        )}
      </div>
    </div>
  );
}
