import Link from 'next/link';
import { useRouter } from 'next/router';
import { TreeTopology } from '@/components/canvas/TreeTopology';
import { Shell } from '@/components/layout/Shell';
import coreAxes from '@/data/axes/core_axes.json';
import { MODE_CONFIGS } from '@/engine/dag/traversal';
import type {
  AxisDefinition,
  RecalibrationEvent,
  ResponseRecord,
  TestMode,
} from '@/engine/dag/types';
import { useOpenAxesStore } from '@/engine/state/store';

const AXES = coreAxes as AxisDefinition[];
const MODES: TestMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

const EXAMPLE_POSITIONS = new Float64Array([72, -64, 58, 22, 68, 70]);
const EXAMPLE_DOUBT = new Float64Array([18, 24, 20, 32, 22, 16]);
const EXAMPLE_RESPONSES: ResponseRecord[] = [
  { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 0 },
  { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker & community cooperatives', timestamp: 0 },
  { node_id: 'CUL_ROOT_003', tier: 1, category: 'Culture', choice_id: 'C', choice_label: 'Active structural pluralism', timestamp: 0 },
  { node_id: 'ECL_ROOT_005', tier: 1, category: 'Ecology', choice_id: 'D', choice_label: 'Bioregional commons', timestamp: 0 },
  { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Enforce binding state quotas', timestamp: 0 },
  { node_id: 'PRG_SYN_017', tier: 2, category: 'Progress', choice_id: 'B', choice_label: 'Default to open weights & peer review', timestamp: 0 },
  { node_id: 'SOV_CONF_032', tier: 3, category: 'Sovereignty', choice_id: 'B', choice_label: 'Federated mutual-aid compacts', timestamp: 0 },
  { node_id: 'ECL_SEA_036', tier: 3, category: 'Ecology', choice_id: 'B', choice_label: 'Moratorium on deep-sea extraction', timestamp: 0 },
];
const EXAMPLE_GRAFTS: RecalibrationEvent[] = [
  {
    rule_id: 'GRAFT_PLAN_SOV_02',
    description: 'Grafts Sovereignty toward Centralized Authority when egalitarian distribution relies on binding national quotas.',
    triggered_by_node: 'ECO_PLAN_015',
    triggered_by_choice: 'Enforce binding state quotas',
    applied_updates: [{ axis: 'Sovereignty', recalibration_factor: -0.25, uncertainty_penalty: 12 }],
  },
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
      {/* Hero Section */}
      <section className="oa-hero-grid">
        <div>
          <h1
            style={{
              margin: '0 0 1.1rem',
              fontSize: 'clamp(2.3rem, 4.6vw, 3.55rem)',
              letterSpacing: '-0.035em',
              lineHeight: 1.07,
              fontWeight: 800,
            }}
          >
            Map <span style={{ color: 'var(--accent-crimson)' }}>how you reason</span>, not just
            where you land.
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '1.05rem',
              margin: '0 0 1.75rem',
              maxWidth: '520px',
              lineHeight: 1.6,
            }}
          >
            Instead of dragging agree/disagree sliders on vague statements, OpenAxes asks you to
            choose between competing philosophical premises. Each answer grows a branching tree of
            roots, coherence, and revision grafts—and projects a 6-axis canopy at the end.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1.5rem' }}>
            <button
              type="button"
              className="oa-btn oa-btn-primary"
              onClick={() => handleLaunch('bodhi')}
            >
              Start mapping →
            </button>
            <Link href="#six-axes" className="oa-btn oa-btn-secondary">
              See the 6 axes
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
            <span>• Private by design</span>
            <span>• Premise-based branching</span>
            <span>• 18–48 nodes</span>
            <span>• Instant local result</span>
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
            • EXAMPLE EPISTEMIC TREE
          </div>

          <div className="oa-example-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.74rem',
                opacity: 0.85,
                marginBottom: '0.5rem',
              }}
            >
              <span className="oa-mono" style={{ fontWeight: 700 }}>
                OpenAxes · Interactive Tree
              </span>
              <span className="oa-mono" style={{ color: '#34d399' }}>
                Click any node
              </span>
            </div>

            <TreeTopology
              responses={EXAMPLE_RESPONSES}
              recalibrationEvents={EXAMPLE_GRAFTS}
              positions={EXAMPLE_POSITIONS}
              doubt={EXAMPLE_DOUBT}
              compact
            />
          </div>
        </div>
      </section>

      {/* How OpenAxes Works */}
      <section id="how-it-works" style={{ marginBottom: '3.5rem', paddingTop: '1rem' }}>
        <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.02em', margin: '0 0 0.5rem' }}>
          How OpenAxes works
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 1.5rem', maxWidth: '640px' }}>
          Every choice is a reasoning step, not a number on a scale. Your path shapes which
          follow-up questions appear.
        </p>

        <div className="oa-grid-3">
          <div className="oa-card">
            <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: '0.5rem' }}>
              01
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.1rem' }}>Choose a premise</h3>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Each node presents 3 or 4 distinct reasons behind a position. Pick the line of
              thought that actually matches yours.
            </p>
          </div>

          <div className="oa-card">
            <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: '0.5rem' }}>
              02
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.1rem' }}>Grow a branching tree</h3>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Foundational axioms form your roots, overall consistency shapes your trunk, and
              follow-up premises branch into specific themes.
            </p>
          </div>

          <div className="oa-card">
            <div className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: '0.5rem' }}>
              03
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.1rem' }}>Spot tensions &amp; grafts</h3>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              When a later answer contradicts an earlier principle, OpenAxes records a revision
              graft and updates your 6-axis canopy transparently.
            </p>
          </div>
        </div>
      </section>

      {/* Mode Selector */}
      <section style={{ marginBottom: '3.5rem' }}>
        <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.02em', margin: '0 0 1.25rem' }}>
          Select your tree depth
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
                    <span className="oa-pill" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                      {cfg.targetNodes} Nodes
                    </span>
                  </div>
                  <p className="oa-muted" style={{ fontSize: '0.9rem', margin: '0 0 0.9rem' }}>
                    {cfg.description}
                  </p>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                    }}
                  >
                    <span>Recalibration: <strong>{cfg.recalibrationLabel}</strong></span>
                    <span>Focus: {cfg.epistemicTarget}</span>
                  </div>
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
      <section id="six-axes">
        <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.02em', margin: '0 0 0.5rem' }}>
          The 6 core axes
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 1.5rem', maxWidth: '640px' }}>
          Six clear dimensions summarize the canopy of your tree without drowning you in redundant
          sliders.
        </p>
        <div className="oa-grid-2">
          {AXES.map((axis, idx) => (
            <div key={axis.id} className="oa-card" style={{ padding: '1.25rem 1.35rem' }}>
              <div style={{ marginBottom: '0.35rem' }}>
                <strong style={{ fontSize: '1.05rem' }}>
                  <span className="oa-mono" style={{ color: 'var(--accent-crimson)', marginRight: '0.5rem' }}>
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
                  marginBottom: '0.45rem',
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
