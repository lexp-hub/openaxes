import { useRouter } from 'next/router';
import { Shell } from '@/components/layout/Shell';
import coreAxes from '@/data/axes/core_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { AxisDefinition, TestMode } from '@/engine/dag/types';
import { useOpenAxesStore } from '@/engine/state/store';

const AXES = coreAxes as AxisDefinition[];
const MODES: TestMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

export default function HomePage() {
  const router = useRouter();
  const startSession = useOpenAxesStore((s) => s.startSession);

  const handleLaunch = (mode: TestMode) => {
    startSession(mode);
    void router.push('/evaluate');
  };

  return (
    <Shell>
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <span className="oa-pill">ℝ¹⁰ VECTOR MANIFOLD</span>
          <span className="oa-pill">DIRECTED ACYCLIC GRAPH</span>
          <span className="oa-pill">DUAL-STATE DOUBT DECAY</span>
          <span className="oa-pill">ZERO SERVER STORAGE</span>
        </div>

        <h1
          style={{
            margin: '0 0 0.75rem',
            fontSize: 'clamp(1.9rem, 4vw, 2.75rem)',
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
          }}
        >
          OpenAxes Epistemic Diagnostic Engine
        </h1>
        <p className="oa-muted" style={{ maxWidth: '760px', fontSize: '1.05rem', margin: 0 }}>
          A purely client-side, mathematically transparent political and philosophical topology
          engine. Instead of static binary grids, OpenAxes traverses a conditional Directed
          Acyclic Graph, tracks both Position (Pᵢ) and Epistemic Doubt (Dᵢ), and applies
          retroactive recalibration when deep-branch tensions emerge.
        </p>
      </section>

      <section style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
          Select Diagnostic Depth Archetype
        </h2>
        <div className="oa-grid-3">
          {MODES.map((modeKey) => {
            const cfg = MODE_CONFIGS[modeKey];
            return (
              <div
                key={cfg.mode}
                className="oa-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{cfg.label}</h3>
                    <span className="oa-pill" style={{ color: 'var(--accent-primary)' }}>
                      {cfg.targetNodes} Nodes
                    </span>
                  </div>
                  <p className="oa-muted" style={{ fontSize: '0.9rem', margin: '0 0 0.9rem' }}>
                    {cfg.description}
                  </p>
                  <div
                    className="oa-mono"
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                    }}
                  >
                    <span>Depth: Tier {cfg.maxDepth}</span>
                    <span>Recalibration: {cfg.recalibrationMode}</span>
                    <span>Target: {cfg.epistemicTarget}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="oa-btn oa-btn-primary"
                  onClick={() => handleLaunch(cfg.mode)}
                >
                  Begin {cfg.label} Evaluation →
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
          Ten Core Polar Axes (ℝ¹⁰)
        </h2>
        <div className="oa-grid-2">
          {AXES.map((axis) => (
            <div key={axis.id} className="oa-card" style={{ padding: '1.15rem 1.25rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.35rem',
                }}
              >
                <strong style={{ fontSize: '0.98rem' }}>{axis.name}</strong>
                <span className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {axis.id}
                </span>
              </div>
              <div
                className="oa-mono"
                style={{
                  fontSize: '0.76rem',
                  color: 'var(--accent-primary)',
                  marginBottom: '0.45rem',
                }}
              >
                {axis.negative_pole} (-100) ↔ {axis.positive_pole} (+100)
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                {axis.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}
