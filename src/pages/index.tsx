import Link from 'next/link';
import { useRouter } from 'next/router';
import { ShareResultCard } from '@/components/canvas/ShareResultCard';
import { Shell } from '@/components/layout/Shell';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type { AxisDefinition, TestMode, TheoreticalAnchor } from '@/engine/dag/types';
import { rankTheoreticalAnchors } from '@/engine/math/projection';
import { useOpenAxesStore } from '@/engine/state/store';

const AXES = coreAxes as AxisDefinition[];
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const MODES: TestMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

const SAMPLE_POSITIONS = new Float64Array([78, -74, 72, 28, 66, 74]);
const SAMPLE_DOUBT = new Float64Array([14, 18, 16, 26, 20, 14]);
const SAMPLE_ANCHORS = rankTheoreticalAnchors(SAMPLE_POSITIONS, SAMPLE_DOUBT, ANCHORS);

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
          <ShareResultCard
            modeLabel="Yggdrasil"
            positions={SAMPLE_POSITIONS}
            doubt={SAMPLE_DOUBT}
            rankedAnchors={SAMPLE_ANCHORS}
            graftCount={1}
            previewOnly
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
