import Link from 'next/link';
import { useRouter } from 'next/router';
import { Shell } from '@/components/layout/Shell';
import coreAxes from '@/data/axes/core_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { AxisDefinition, TestMode } from '@/engine/dag/types';
import { useOpenAxesStore } from '@/engine/state/store';

const AXES = coreAxes as AxisDefinition[];
const MODES: TestMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

const EXAMPLE_BARS = [
  { label: 'Sovereignty', pole: 'Polycentric', pct: 85, color: '#34d399' },
  { label: 'Resource Alloc.', pole: 'Commons', pct: 80, color: '#fb7185' },
  { label: 'Social Ordering', pole: 'Pluralist', pct: 82, color: '#38bdf8' },
  { label: 'Info Architecture', pole: 'Open-Source', pct: 95, color: '#a78bfa' },
  { label: 'Justice Theory', pole: 'Restorative', pct: 75, color: '#fbbf24' },
];

export default function HomePage() {
  const router = useRouter();
  const startSession = useOpenAxesStore((s) => s.startSession);

  const handleLaunch = (mode: TestMode) => {
    startSession(mode);
    void router.push('/evaluate');
  };

  return (
    <Shell>
      {/* Hero Section inspired by 12axes.vercel.app/en */}
      <section className="oa-hero-grid">
        <div>
          <h1
            style={{
              margin: '0 0 1.1rem',
              fontSize: 'clamp(2.35rem, 4.8vw, 3.65rem)',
              letterSpacing: '-0.04em',
              lineHeight: 1.06,
              fontWeight: 800,
            }}
          >
            Do you really know your{' '}
            <span style={{ color: 'var(--accent-crimson)' }}>epistemic ideology?</span>
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '1.08rem',
              margin: '0 0 1.75rem',
              maxWidth: '520px',
              lineHeight: 1.6,
            }}
          >
            You might be labeling yourself wrong. Instead of static two-axis quizzes, OpenAxes
            traverses a branching Directed Acyclic Graph to map your position, epistemic doubt,
            and closest academic anchors in pure client-side memory.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1.5rem' }}>
            <button
              type="button"
              className="oa-btn oa-btn-primary"
              onClick={() => handleLaunch('bodhi')}
            >
              Discover my profile →
            </button>
            <Link href="#ten-axes" className="oa-btn oa-btn-secondary">
              See the 10 axes
            </Link>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span>• Zero Telemetry</span>
            <span>• Client-Side ℝ¹⁰</span>
            <span>• DAG Branching</span>
            <span>• Instant Result</span>
          </div>
        </div>

        <div className="oa-example-stack">
          <div
            className="oa-mono"
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.08em',
              color: 'var(--text-muted)',
              marginBottom: '0.75rem',
            }}
          >
            • EXAMPLE RESULT
          </div>

          <div className="oa-example-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.74rem',
                opacity: 0.8,
                marginBottom: '0.6rem',
              }}
            >
              <span className="oa-mono" style={{ fontWeight: 700 }}>
                OpenAxes · Yggdrasil
              </span>
              <span className="oa-mono">D̄ = 14.2% DOUBT</span>
            </div>

            <div style={{ fontSize: '0.72rem', letterSpacing: '0.08em', opacity: 0.72 }}>
              ANARCHO-SYNDICALISM / LEFT-LIBERTARIANISM
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: '1rem' }}>
              Libertarian Socialism
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.1rem' }}>
              {EXAMPLE_BARS.map((bar) => (
                <div key={bar.label} style={{ fontSize: '0.78rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: '0.2rem',
                    }}
                  >
                    <span>
                      {bar.label} · <strong>{bar.pole}</strong>
                    </span>
                    <span className="oa-mono">{bar.pct}%</span>
                  </div>
                  <div
                    style={{
                      height: '6px',
                      borderRadius: '999px',
                      background: 'rgba(255,255,255,0.12)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${bar.pct}%`,
                        height: '100%',
                        background: bar.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                paddingTop: '0.8rem',
                borderTop: '1px solid rgba(255,255,255,0.14)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.74rem',
              }}
            >
              <span className="oa-mono" style={{ opacity: 0.8 }}>
                Chomsky (1970) · Rocker (1938)
              </span>
              <span className="oa-mono" style={{ color: '#34d399' }}>
                94% FIT
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How OpenAxes Works */}
      <section id="how-it-works" style={{ marginBottom: '3.5rem', paddingTop: '1rem' }}>
        <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.02em', margin: '0 0 0.5rem' }}>
          How the OpenAxes diagnostic works
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 1.5rem', maxWidth: '640px' }}>
          A visual, mathematically transparent epistemic engine: you weigh propositions on a
          continuous slider, and the graph adapts in real time.
        </p>

        <div className="oa-grid-3">
          <div className="oa-card">
            <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: '0.5rem' }}>
              01
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.1rem' }}>Dynamic DAG Branching</h3>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Strong convictions or tensions on Tier-1 probes unlock targeted Tier-2 and Tier-3
              sub-branches instead of forcing irrelevant fixed questions.
            </p>
          </div>

          <div className="oa-card">
            <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: '0.5rem' }}>
              02
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.1rem' }}>Dual-State Scoring (Pᵢ, Dᵢ)</h3>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Each of the 10 axes tracks both directional position and epistemic doubt in native
              Float64Array buffers, with retroactive recalibration for contradictions.
            </p>
          </div>

          <div className="oa-card">
            <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: '0.5rem' }}>
              03
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.1rem' }}>Discover Your Topology</h3>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Inspect your 10D spider manifold, 2D orthogonal compass projection, and ranked
              academic anchors with primary literature citations—all locally.
            </p>
          </div>
        </div>
      </section>

      {/* Mode Selector */}
      <section style={{ marginBottom: '3.5rem' }}>
        <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.02em', margin: '0 0 1.25rem' }}>
          Select diagnostic depth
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

      {/* 10 Core Axes */}
      <section id="ten-axes">
        <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.02em', margin: '0 0 0.5rem' }}>
          What does each axis mean?
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 1.5rem', maxWidth: '680px' }}>
          OpenAxes evaluates ten independent polar dimensions across sovereignty, economics,
          social ordering, international relations, technology, ecology, justice, and knowledge.
        </p>
        <div className="oa-grid-2">
          {AXES.map((axis, idx) => (
            <div key={axis.id} className="oa-card" style={{ padding: '1.25rem 1.35rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.35rem',
                }}
              >
                <strong style={{ fontSize: '1.02rem' }}>
                  <span className="oa-mono" style={{ color: 'var(--accent-crimson)', marginRight: '0.5rem' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {axis.name}
                </strong>
                <span className="oa-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {axis.id}
                </span>
              </div>
              <div
                className="oa-mono"
                style={{
                  fontSize: '0.77rem',
                  color: 'var(--accent-primary)',
                  fontWeight: 600,
                  marginBottom: '0.45rem',
                }}
              >
                {axis.negative_pole} (-100) ↔ {axis.positive_pole} (+100)
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                {axis.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}
