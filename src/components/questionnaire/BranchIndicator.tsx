import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { TestMode } from '@/engine/dag/types';

interface BranchIndicatorProps {
  mode: TestMode;
  tier: 1 | 2 | 3;
  visitedCount: number;
  branchQueueLength: number;
  recalibrationCount: number;
  lastTransitionMs: number;
}

export function BranchIndicator({
  mode,
  tier,
  visitedCount,
  branchQueueLength,
  recalibrationCount,
  lastTransitionMs,
}: BranchIndicatorProps) {
  const config = MODE_CONFIGS[mode];
  const progressPct = Math.min(100, Math.round((visitedCount / config.targetNodes) * 100));

  return (
    <div className="oa-card" style={{ padding: '1rem 1.25rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <span className="oa-pill" style={{ color: 'var(--accent-primary)' }}>
            MODE: {config.label.toUpperCase()}
          </span>
          <span className="oa-pill">DEPTH TIER {tier}</span>
          {branchQueueLength > 0 && (
            <span className="oa-pill" style={{ color: 'var(--accent-secondary)' }}>
              ACTIVE BRANCH QUEUE: {branchQueueLength}
            </span>
          )}
          {recalibrationCount > 0 && (
            <span className="oa-pill" style={{ color: 'var(--accent-amber)' }}>
              RECALIBRATIONS: {recalibrationCount}
            </span>
          )}
        </div>

        <div className="oa-mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          {visitedCount} / {config.targetNodes} nodes ({progressPct}%) ·{' '}
          {lastTransitionMs.toFixed(2)}ms
        </div>
      </div>

      <div
        style={{
          width: '100%',
          height: '6px',
          borderRadius: '999px',
          background: 'var(--bg-elevated)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            transition: 'width 0.2s ease',
          }}
        />
      </div>
    </div>
  );
}
