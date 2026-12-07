import Link from 'next/link';
import { useRouter } from 'next/router';
import { Shell } from '@/components/layout/Shell';
import coreAxes from '@/data/axes/core_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { AxisDefinition, TestMode } from '@/engine/dag/types';
import { useOpenAxesStore } from '@/engine/state/store';

const AXES = coreAxes as AxisDefinition[];
const MODES: TestMode[] = ['bodhi', 'irminsul', 'yggdrasil'];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function HomePage() {
  const router = useRouter();
  const startSession = useOpenAxesStore((s) => s.startSession);

  const handleLaunch = (mode: TestMode) => {
    startSession(mode);
    void router.push('/evaluate');
  };

  return (
    <Shell>
      {/* Minimal Hero */}
      <section className="oa-hero-grid">
        <div>
          <h1
            style={{
              margin: '0 0 1rem',
              fontSize: 'clamp(2.35rem, 4.6vw, 3.5rem)',
              letterSpacing: '-0.035em',
              lineHeight: 1.07,
              fontWeight: 800,
            }}
          >
            Test your political and{' '}
            <span style={{ color: 'var(--accent-crimson)' }}>philosophical premises.</span>
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '1.05rem',
              margin: '0 0 1.75rem',
              maxWidth: '480px',
              lineHeight: 1.6,
            }}
          >
            Choose between competing lines of reasoning across six axes. Your answers shape a
            branching tree of follow-up questions.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
            <button
              type="button"
              className="oa-btn oa-btn-primary"
              onClick={() => handleLaunch('bodhi')}
            >
              Start →
            </button>
            <Link href="#axes" className="oa-btn oa-btn-secondary">
              See the 6 axes
            </Link>
          </div>
        </div>

        <div className="oa-example-stack">
          <img
            src={`${BASE_PATH}/example-result.svg`}
            alt="Example OpenAxes result card"
            width={420}
            height={520}
            style={{
              width: '100%',
              maxWidth: '390px',
              height: 'auto',
              borderRadius: '22px',
              boxShadow: '0 22px 48px rgba(20, 23, 26, 0.18)',
            }}
          />
        </div>
      </section>

      {/* Depth Modes */}
      <section style={{ marginBottom: '3.5rem' }}>
        <h2 style={{ fontSize: '1.6rem', letterSpacing: '-0.02em', margin: '0 0 1.25rem' }}>
          Select depth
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
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{cfg.label}</h3>
                    <span className="oa-pill">{cfg.targetNodes} nodes</span>
                  </div>
                  <p className="oa-muted" style={{ fontSize: '0.9rem', margin: 0 }}>
                    {cfg.description}
                  </p>
                </div>

                <button
                  type="button"
                  className="oa-btn oa-btn-primary"
                  onClick={() => handleLaunch(cfg.mode)}
                >
                  Begin {cfg.label} →
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Core Axes */}
      <section id="axes">
        <h2 style={{ fontSize: '1.6rem', letterSpacing: '-0.02em', margin: '0 0 1.25rem' }}>
          The 6 axes
        </h2>
        <div className="oa-grid-2">
          {AXES.map((axis, idx) => (
            <div key={axis.id} className="oa-card" style={{ padding: '1.25rem 1.35rem' }}>
              <div style={{ marginBottom: '0.35rem' }}>
                <strong style={{ fontSize: '1.02rem' }}>
                  <span
                    className="oa-mono"
                    style={{ color: 'var(--accent-crimson)', marginRight: '0.5rem' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {axis.name}
                </strong>
              </div>
              <div
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--accent-primary)',
                  fontWeight: 600,
                  marginBottom: '0.4rem',
                }}
              >
                {axis.negative_pole} ↔ {axis.positive_pole}
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                {axis.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}
