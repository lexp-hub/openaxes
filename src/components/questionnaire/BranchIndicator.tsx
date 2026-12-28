import { Clock, RotateCcw } from 'lucide-react';
import { AXIS_COLORS } from '@/components/icons/AxisIcon';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import { AxisName, CORE_AXES_ORDER, TestMode } from '@/engine/dag/types';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { useThemeStore } from '@/engine/state/useTheme';

interface BranchIndicatorProps {
  mode: TestMode;
  tier: 1 | 2 | 3;
  visitedCount: number;
  branchQueueLength: number;
  recalibrationCount: number;
  deferredCount?: number;
  remainingCount?: number;
  isReviewingDeferred?: boolean;
  axisCounts?: Partial<Record<AxisName, number>>;
  doubt?: Float64Array;
}

export function BranchIndicator({
  mode,
  tier,
  visitedCount,
  branchQueueLength,
  recalibrationCount,
  deferredCount = 0,
  remainingCount,
  isReviewingDeferred = false,
  axisCounts,
  doubt,
}: BranchIndicatorProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
  const isIt = locale === 'it';
  const t = UI_COPY[locale].evaluate;
  const config = MODE_CONFIGS[mode];
  const progressPct = Math.min(100, Math.round((visitedCount / config.targetNodes) * 100));
  const stageLabel =
    tier === 1 ? t.stages.root : tier === 2 ? t.stages.branch : t.stages.canopy;

  const cardsLeft = remainingCount ?? Math.max(0, config.targetNodes - visitedCount);
  const estMinutes = Math.ceil((cardsLeft * 10) / 60);
  const timeLabel =
    cardsLeft <= 3
      ? isIt ? '< 1 min' : '< 1 min'
      : isIt ? `~${estMinutes} min rimasti` : `~${estMinutes} min left`;

  const milestone =
    progressPct >= 75 && progressPct < 100
      ? isIt ? 'Quasi finito!' : 'Almost done!'
      : progressPct >= 50 && progressPct < 75
      ? isIt ? 'A metà strada' : 'Halfway there'
      : progressPct >= 25 && progressPct < 50
      ? isIt ? 'Ottimo ritmo' : 'Great pace'
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingBottom: '4px' }}>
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
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px 16px',
          fontSize: '0.82rem',
          color: 'var(--quiet)',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <strong style={{ color: 'var(--ink-strong)', fontWeight: 600 }}>
            {config.label}
          </strong>
          <span className="oa-mono">
            {visitedCount} / {config.targetNodes}
          </span>
          <span className="oa-hide-mobile" aria-hidden="true" style={{ opacity: 0.4 }}>·</span>
          <span className="oa-hide-mobile">{stageLabel}</span>
          {(isReviewingDeferred || deferredCount > 0) && (
            <>
              <span aria-hidden="true" style={{ opacity: 0.4 }}>·</span>
              <span style={{ color: isDark ? '#FCD34D' : '#92400E', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <RotateCcw size={12} aria-hidden="true" />
                {isReviewingDeferred
                  ? isIt ? 'Ripasso rimandate' : 'Reviewing deferred'
                  : `${deferredCount} ${isIt ? (deferredCount === 1 ? 'rimandata' : 'rimandate') : 'deferred'}`}
              </span>
            </>
          )}
          {recalibrationCount > 0 && (
            <span className="oa-hide-mobile" style={{ color: 'var(--accent-crimson)', fontWeight: 500 }}>
              · {recalibrationCount} {t.grafts}
            </span>
          )}
          {milestone && (
            <span className="oa-hide-mobile" style={{ color: 'var(--accent-em)', fontWeight: 500 }}>
              · {milestone}
            </span>
          )}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', fontSize: '0.8rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} aria-hidden="true" />
            {timeLabel}
          </span>
          <span
            className="oa-hide-mobile"
            style={{ color: 'var(--quiet)' }}
            title={isIt ? 'I tuoi progressi vengono salvati automaticamente sul dispositivo' : 'Your progress is auto-saved on this device'}
          >
            {isIt ? 'Salvato' : 'Saved'}
          </span>
        </div>
      </div>
    </div>
  );
}
