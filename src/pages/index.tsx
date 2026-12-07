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
      {/* Hero */}
      <section className="oa-hero-grid">
        <div>
          <h1
            className="oa-serif"
            style={{
              margin: '0 0 22px',
              fontSize: 'clamp(42px, 5vw, 66px)',
              lineHeight: 1.04,
            }}
          >
            A calmer way to map your <em>ideas</em>.
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '18px',
              margin: '0 0 32px',
              maxWidth: '440px',
              lineHeight: 1.55,
            }}
          >
            Choose between competing lines of reasoning across six axes. Your answers shape a
            branching tree of follow-up questions.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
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

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <img
            src={`${BASE_PATH}/example-result.svg`}
            alt="Example OpenAxes result"
            width={420}
            height={510}
            style={{
              width: '100%',
              maxWidth: '370px',
              height: 'auto',
              borderRadius: '28px',
              boxShadow: '0 24px 60px rgba(47, 50, 47, 0.16)',
            }}
          />
        </div>
      </section>

      {/* Depth Modes */}
      <section
        style={{
          padding: '64px 0',
          borderTop: '1px solid var(--hair)',
        }}
      >
        <h2
          className="oa-serif"
          style={{ fontSize: 'clamp(30px, 3.5vw, 42px)', margin: '0 0 36px' }}
        >
          Select <em>depth</em>.
        </h2>

        <div className="oa-grid-3">
          {MODES.map((modeKey) => {
            const cfg = MODE_CONFIGS[modeKey];
            return (
              <div
                key={cfg.mode}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '20px',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--hair)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      marginBottom: '8px',
                    }}
                  >
                    <h3 className="oa-serif" style={{ margin: 0, fontSize: '26px' }}>
                      {cfg.label}
                    </h3>
                    <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                      {cfg.targetNodes} nodes
                    </span>
                  </div>
                  <p className="oa-muted" style={{ fontSize: '15.5px', margin: 0 }}>
                    {cfg.description}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    className="oa-btn oa-btn-secondary"
                    onClick={() => handleLaunch(cfg.mode)}
                  >
                    Begin {cfg.label} →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Core Axes */}
      <section
        id="axes"
        style={{
          padding: '64px 0 16px',
          borderTop: '1px solid var(--hair)',
        }}
      >
        <h2
          className="oa-serif"
          style={{ fontSize: 'clamp(30px, 3.5vw, 42px)', margin: '0 0 36px' }}
        >
          The six <em>axes</em>.
        </h2>

        <div className="oa-grid-2">
          {AXES.map((axis, idx) => (
            <div
              key={axis.id}
              style={{
                padding: '20px 0',
                borderTop: '1px solid var(--hair)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '10px',
                  marginBottom: '4px',
                }}
              >
                <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="oa-serif" style={{ margin: 0, fontSize: '24px' }}>
                  {axis.name}
                </h3>
              </div>
              <div
                style={{
                  fontSize: '13.5px',
                  color: 'var(--ink)',
                  fontWeight: 500,
                  marginBottom: '6px',
                }}
              >
                {axis.negative_pole} ↔ {axis.positive_pole}
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '15.5px' }}>
                {axis.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}
