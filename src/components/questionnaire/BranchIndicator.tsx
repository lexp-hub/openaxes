import { Clock, RotateCcw } from 'lucide-react';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { TestMode } from '@/engine/dag/types';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface BranchIndicatorProps {
  mode: TestMode;
  tier: 1 | 2 | 3;
  visitedCount: number;
  branchQueueLength: number;
  recalibrationCount: number;
  deferredCount?: number;
  remainingCount?: number;
  isReviewingDeferred?: boolean;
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
}: BranchIndicatorProps) {
  const locale = useLocaleStore((s) => s.locale);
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
    <div className="oa-card" style={{ padding: '0.95rem 1.2rem', background: 'rgba(255,255,255,0.66)' }}>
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
          <span className="oa-pill" style={{ color: '#1D4B3B', fontWeight: 700, background: '#FFFFFF' }}>
            {config.label}
          </span>
          <span className="oa-pill">{stageLabel}</span>
          {isReviewingDeferred && (
            <span
              className="oa-pill"
              style={{
                background: '#FEF3C7',
                borderColor: '#F59E0B',
                color: '#92400E',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <RotateCcw size={11} aria-hidden="true" />
              {isIt ? 'Ripasso carte rimandate' : 'Reviewing deferred cards'}
            </span>
          )}
          {!isReviewingDeferred && deferredCount > 0 && (
            <span
              className="oa-pill"
              style={{
                background: '#FEF3C7',
                borderColor: '#FBBF24',
                color: '#92400E',
                fontWeight: 600,
              }}
            >
              {deferredCount}{' '}
              {isIt
                ? deferredCount === 1 ? 'rimandata in fondo' : 'rimandate in fondo'
                : deferredCount === 1 ? 'deferred to end' : 'deferred to end'}
            </span>
          )}
          {branchQueueLength > 0 && (
            <span className="oa-pill" style={{ color: 'var(--accent-secondary)' }}>
              {branchQueueLength} {t.queued}
            </span>
          )}
          {recalibrationCount > 0 && (
            <span className="oa-pill" style={{ color: 'var(--accent-crimson)' }}>
              {recalibrationCount} {t.grafts}
            </span>
          )}
          {milestone && (
            <span
              className="oa-pill"
              style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#065F46', fontWeight: 700 }}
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
            color: '#4B5563',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: '#065F46',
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
                background: '#16A34A',
                display: 'inline-block',
              }}
            />
            {isIt ? 'Salvato' : 'Auto-saved'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} aria-hidden="true" />
            {timeLabel}
          </span>
          <span className="oa-mono" style={{ fontWeight: 700, color: '#111827' }}>
            {visitedCount} / {config.targetNodes} ({progressPct}%)
          </span>
        </div>
      </div>

      <div
        style={{
          width: '100%',
          height: '7px',
          borderRadius: '999px',
          background: 'rgba(47, 50, 47, 0.1)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: '100%',
            background: '#1D4B3B',
            borderRadius: '999px',
            transition: 'width 0.25s ease',
          }}
        />
      </div>
    </div>
  );
}
