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
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const SAMPLE_POSITIONS = new Float64Array([78, -74, 72, 28, 66, 74]);
const SAMPLE_DOUBT = new Float64Array([14, 18, 16, 26, 20, 14]);
const SAMPLE_ANCHORS = rankTheoreticalAnchors(SAMPLE_POSITIONS, SAMPLE_DOUBT, ANCHORS);

const PORTRAIT_FEATURES = [
  { title: 'Closest Ideology', desc: 'Your primary theoretical family based on how your premises align.' },
  { title: 'Matched Thinker', desc: 'The philosopher or political economist closest to your coordinates.' },
  { title: 'Primary Literature', desc: 'Foundational books and essays linked to your top matches.' },
  { title: 'Six Polar Axes', desc: 'Balanced scores across Sovereignty, Economy, Culture, Progress, Ecology, and Justice.' },
  { title: 'Reasoning Tree', desc: 'An interactive map of the axioms, branches, and turns you took.' },
  { title: 'Revision Grafts', desc: 'Transparent adjustments when deep answers challenge earlier premises.' },
];

const FAQS = [
  {
    q: 'Why premise choices instead of agree/disagree sliders?',
    a: 'Two people can agree with the same statement for opposite reasons. Choosing between explicit lines of reasoning reveals the principle behind your answer and opens relevant follow-up branches.',
  },
  {
    q: 'How long does each mode take?',
    a: 'Bodhi (18 nodes) takes about 3–4 minutes, Irminsul (30 nodes) around 6–8 minutes, and Yggdrasil (48 nodes) around 12 minutes.',
  },
  {
    q: 'What is a revision graft?',
    a: 'If a later branch answer introduces a tension with an earlier axiom—for example, defending market property through centralized state policing—the engine records a graft and updates both position and doubt.',
  },
  {
    q: 'Is my data sent to any server?',
    a: 'No. Everything runs locally in your browser memory. Nothing is saved to a remote server, and you can export your tree as JSON or PNG whenever you like.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const startSession = useOpenAxesStore((s) => s.startSession);

  const handleLaunch = (mode: TestMode) => {
    startSession(mode);
    void router.push('/evaluate');
  };

  const sampleTop = SAMPLE_ANCHORS[0]!;

  return (
    <Shell>
      {/* 1. Hero */}
      <section className="oa-hero-grid">
        <div>
          <h1
            className="oa-serif"
            style={{
              margin: '0 0 20px',
              fontSize: 'clamp(38px, 5vw, 62px)',
              lineHeight: 1.06,
            }}
          >
            A calmer way to map your <em>ideas</em>.
          </h1>

          <p
            className="oa-muted"
            style={{
              fontSize: '17.5px',
              margin: '0 0 28px',
              maxWidth: '450px',
              lineHeight: 1.58,
            }}
          >
            Choose between competing lines of reasoning across six axes. Your answers grow a
            branching tree of follow-up questions and project your political profile.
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

      {/* 2. Complete Portrait Overview */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
            marginBottom: '32px',
          }}
        >
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: 0 }}>
            A complete portrait of your <em>convictions</em>.
          </h2>
          <p className="oa-muted" style={{ margin: 0, maxWidth: '380px', fontSize: '15px' }}>
            More than a left-right label: see how your reasoning branches, where tensions appear,
            and which thinkers share your premises.
          </p>
        </div>

        <div className="oa-grid-3">
          {PORTRAIT_FEATURES.map((item) => (
            <div key={item.title} className="oa-card oa-card-hover" style={{ padding: '20px' }}>
              <strong style={{ display: 'block', marginBottom: '6px', fontSize: '16px' }}>
                {item.title}
              </strong>
              <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Light Result Preview */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
          Here is what your <em>result</em> looks like.
        </h2>

        <div className="oa-grid-2" style={{ alignItems: 'stretch' }}>
          <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)' }}>
                  EXAMPLE PROFILE
                </div>
                <h3 className="oa-serif" style={{ margin: '4px 0 0', fontSize: '28px' }}>
                  {sampleTop.anchor.label}
                </h3>
              </div>
              <span className="oa-pill" style={{ fontWeight: 700, color: 'var(--ink)' }}>
                {Math.round(sampleTop.confidenceScore)}% fit
              </span>
            </div>

            <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>
              Strong alignment toward distributed local assemblies, commons-based resource
              stewardship, and restorative justice, with low epistemic doubt across core axes.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
              {[
                { label: 'Sovereignty · Distributed Autonomy', pct: 89 },
                { label: 'Economy · Collective Commons', pct: 87 },
                { label: 'Justice · Restorative Repair', pct: 87 },
              ].map((b) => (
                <div key={b.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', marginBottom: '4px' }}>
                    <span>{b.label}</span>
                    <span className="oa-mono">{b.pct}%</span>
                  </div>
                  <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(47,50,47,0.1)', overflow: 'hidden' }}>
                    <div style={{ width: `${b.pct}%`, height: '100%', background: 'var(--ink)' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="oa-card" style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
            <img
              src={`${BASE_PATH}/portraits/${sampleTop.anchor.anchor_id}.jpg`}
              alt={sampleTop.anchor.thinker_name}
              width={110}
              height={110}
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '18px',
                objectFit: 'cover',
                objectPosition: 'top center',
                flexShrink: 0,
              }}
            />
            <div style={{ flex: '1 1 200px', minWidth: 0 }}>
              <div className="oa-mono" style={{ fontSize: '11px', color: 'var(--quiet)' }}>
                MOST COMPATIBLE THINKER
              </div>
              <h3 className="oa-serif" style={{ margin: '4px 0', fontSize: '26px' }}>
                {sampleTop.anchor.thinker_name}
              </h3>
              <div style={{ fontSize: '14px', marginBottom: '8px' }}>
                {sampleTop.anchor.thinker_role} · {sampleTop.anchor.school_of_thought}
              </div>
              <div className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                {sampleTop.anchor.primary_texts.join(' · ')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Dark Band: How it works */}
      <section style={{ padding: '24px 0 56px' }}>
        <div className="oa-band-dark">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 12px' }}>
            How the diagnostic <em>works</em>.
          </h2>
          <p className="oa-muted" style={{ margin: '0 0 32px', maxWidth: '560px', fontSize: '15.5px' }}>
            Three steps from foundational axioms to an inspectable reasoning tree and shareable
            compass.
          </p>

          <div className="oa-grid-3">
            {[
              {
                n: '01',
                t: 'Choose a premise',
                d: 'Pick the reasoning that best reflects why you hold a view, not just how strongly you agree.',
              },
              {
                n: '02',
                t: 'Grow your branches',
                d: 'Your answers route you into targeted follow-up dilemmas across six independent axes.',
              },
              {
                n: '03',
                t: 'Inspect tree & result',
                d: 'Review your navigable reasoning tree, revision grafts, closest thinkers, and exportable PNG card.',
              },
            ].map((s) => (
              <div
                key={s.n}
                style={{
                  paddingTop: '16px',
                  borderTop: '1px solid rgba(232, 236, 230, 0.16)',
                }}
              >
                <div className="oa-mono" style={{ fontSize: '12px', color: 'var(--dark-quiet)', marginBottom: '6px' }}>
                  {s.n}
                </div>
                <strong style={{ display: 'block', fontSize: '17px', marginBottom: '6px' }}>{s.t}</strong>
                <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. The 6 Axes */}
      <section id="axes" style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 32px' }}>
          The six <em>axes</em>.
        </h2>

        <div className="oa-grid-2">
          {AXES.map((axis, idx) => (
            <div key={axis.id} className="oa-card oa-card-hover" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '4px' }}>
                <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="oa-serif" style={{ margin: 0, fontSize: '23px' }}>
                  {axis.name}
                </h3>
              </div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, marginBottom: '6px' }}>
                {axis.negative_pole} ↔ {axis.positive_pole}
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px' }}>
                {axis.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Explore Theoretical Anchors */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
          Theoretical <em>anchors</em>.
        </h2>

        <div className="oa-grid-3">
          {ANCHORS.slice(0, 6).map((a) => (
            <div
              key={a.anchor_id}
              className="oa-card oa-card-hover"
              style={{ display: 'flex', gap: '14px', alignItems: 'center', padding: '16px' }}
            >
              <img
                src={`${BASE_PATH}/portraits/${a.anchor_id}.jpg`}
                alt={a.thinker_name}
                width={52}
                height={52}
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '15px' }}>{a.label}</strong>
                <span className="oa-muted" style={{ fontSize: '13px' }}>{a.thinker_name}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FAQ */}
      <section style={{ padding: '56px 0', borderTop: '1px solid var(--hair)' }}>
        <div className="oa-grid-2" style={{ alignItems: 'start' }}>
          <div>
            <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 12px' }}>
              Frequently asked <em>questions</em>.
            </h2>
            <p className="oa-muted" style={{ margin: 0, fontSize: '15px', maxWidth: '360px' }}>
              How the branching evaluation works, how doubt is measured, and what stays on your
              device.
            </p>
          </div>

          <div>
            {FAQS.map((item) => (
              <details key={item.q} className="oa-faq-item">
                <summary>
                  <span>{item.q}</span>
                  <span className="oa-mono" style={{ color: 'var(--quiet)' }}>+</span>
                </summary>
                <p className="oa-muted" style={{ margin: '10px 0 0', fontSize: '14.5px' }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Dark Band: Select Depth */}
      <section style={{ paddingTop: '16px' }}>
        <div className="oa-band-dark">
          <h2 className="oa-serif" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', margin: '0 0 28px' }}>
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
                    gap: '18px',
                    padding: '20px',
                    borderRadius: '18px',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(232, 236, 230, 0.14)',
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
                      <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--dark-quiet)' }}>
                        {cfg.targetNodes} nodes
                      </span>
                    </div>
                    <p className="oa-muted" style={{ fontSize: '14.5px', margin: 0 }}>
                      {cfg.description}
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      className="oa-btn"
                      style={{ background: '#d3d8d1', color: '#232d28', width: '100%' }}
                      onClick={() => handleLaunch(cfg.mode)}
                    >
                      Begin {cfg.label} →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </Shell>
  );
}
