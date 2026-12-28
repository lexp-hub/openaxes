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
    <div className="oa-card" style={{ padding: '0.95rem 1.2rem', background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.6rem',
          marginBottom: '0.65rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          <span className="oa-pill" style={{ color: 'var(--accent-em)', fontWeight: 700, background: 'var(--card-soft)' }}>
            {config.label}
          </span>
          <span className="oa-pill oa-hide-mobile">{stageLabel}</span>
          {isReviewingDeferred && (
            <span
              className="oa-pill"
              style={{
                background: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
                borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : '#F59E0B',
                color: isDark ? '#FCD34D' : '#92400E',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <RotateCcw size={11} aria-hidden="true" />
              {isIt ? 'Ripasso rimandate' : 'Deferred'}
            </span>
          )}
          {!isReviewingDeferred && deferredCount > 0 && (
            <span
              className="oa-pill"
              style={{
                background: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
                borderColor: isDark ? 'rgba(245, 158, 11, 0.45)' : '#FBBF24',
                color: isDark ? '#FCD34D' : '#92400E',
                fontWeight: 600,
              }}
            >
              {deferredCount}{' '}
              {isIt
                ? deferredCount === 1 ? 'rimandata' : 'rimandate'
                : 'deferred'}
            </span>
          )}
          {branchQueueLength > 0 && (
            <span className="oa-pill oa-hide-mobile" style={{ color: 'var(--accent-secondary)' }}>
              {branchQueueLength} {t.queued}
            </span>
          )}
          {recalibrationCount > 0 && (
            <span className="oa-pill oa-hide-mobile" style={{ color: 'var(--accent-crimson)' }}>
              {recalibrationCount} {t.grafts}
            </span>
          )}
          {milestone && (
            <span
              className="oa-pill oa-hide-mobile"
              style={{ background: 'var(--brand-soft)', borderColor: 'var(--accent-em)', color: 'var(--accent-em)', fontWeight: 700 }}
            >
              {milestone}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            fontSize: '0.78rem',
            color: 'var(--quiet)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: 'var(--accent-em)',
              fontWeight: 600,
              fontSize: '0.72rem',
            }}
            title={isIt ? 'I tuoi progressi vengono salvati automaticamente sul dispositivo' : 'Your progress is auto-saved on this device'}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '999px',
                background: 'var(--accent-em)',
                display: 'inline-block',
              }}
            />
            {isIt ? 'Salvato' : 'Auto-saved'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} aria-hidden="true" />
            {timeLabel}
          </span>
          <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>
            {visitedCount} / {config.targetNodes} ({progressPct}%)
          </span>
        </div>
      </div>

      {/* 6-segment per-axis progress strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: '6px',
        }}
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {CORE_AXES_ORDER.map((axis, idx) => {
          const perAxisTarget = Math.max(1, config.targetNodes / 6);
          const answeredForAxis = axisCounts?.[axis] ?? 0;
          const countPct = Math.min(100, Math.round((answeredForAxis / perAxisTarget) * 100));
          const certaintyPct = doubt ? Math.min(100, Math.max(0, Math.round(100 - (doubt[idx] ?? 100)))) : 0;
          const fillPct = axisCounts ? Math.max(countPct, certaintyPct * 0.25) : progressPct;
          const color = AXIS_COLORS[axis] ?? '#234739';
          const label = isIt ? AXIS_IT[axis].name : axis;
          return (
            <div
              key={axis}
              title={`${label}: ${answeredForAxis} ${isIt ? 'risposte' : 'answered'}${doubt ? ` · ${certaintyPct}% ${isIt ? 'chiarezza' : 'clarity'}` : ''}`}
              style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}
            >
              <div
                style={{
                  width: '100%',
                  height: '7px',
                  borderRadius: '999px',
                  background: 'rgba(125, 139, 130, 0.18)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, fillPct)}%`,
                    height: '100%',
                    background: color,
                    borderRadius: '999px',
                    transition: 'width 0.18s ease',
                  }}
                />
              </div>
              <span
                className="oa-hide-mobile"
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  color: answeredForAxis > 0 ? 'var(--ink)' : 'var(--quiet)',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
