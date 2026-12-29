import { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import {
  Briefcase,
  Coins,
  Compass,
  Cpu,
  Globe,
  Landmark,
  MapPin,
  Scale,
  Shield,
  Sprout,
  Users,
} from 'lucide-react';
import { IdentityEmblemBadge } from '@/components/canvas/IdentityEmblemBadge';
import { CoreValueBadge } from '@/components/icons/CoreValueIcon';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import coreValuesData from '@/data/values/core_values.json';
import decisionTreeData from '@/data/values/decision_tree.json';
import { saveArchiveTestResult } from '@/engine/catalog/history';
import type { TheoreticalAnchor } from '@/engine/dag/types';
import {
  CoreValueDef,
  FormOfGovernment,
  computeCoreValues,
  computeIdentityEmblems,
  matchOpenValuesLeaf,
} from '@/engine/math/projectionsExtended';
import { useOpenAxesStore } from '@/engine/state/store';
import { useLocaleStore } from '@/i18n/useLocale';

const QUESTION_TOPIC_LABELS: Record<string, { en: string; it: string }> = {
  Q_ECON: { en: 'Economy', it: 'Economia' },
  Q_COM_SOV: { en: 'Governance & Power', it: 'Governo e Potere' },
  Q_COM_FOCUS: { en: 'Social Priorities', it: 'Priorità Sociali' },
  Q_COM_JUST: { en: 'Justice & Law', it: 'Giustizia e Legge' },
  Q_COM_ECO: { en: 'Ecology & Growth', it: 'Ecologia e Crescita' },
  Q_COM_CORP: { en: 'Production & Work', it: 'Produzione e Lavoro' },
  Q_COM_AUTON: { en: 'Local Autonomy', it: 'Autonomia Locale' },
  Q_MIX_GOV: { en: 'Democratic Model', it: 'Modello Democratico' },
  Q_MIX_WELFARE: { en: 'Welfare & Property', it: 'Welfare e Proprietà' },
  Q_MIX_CIVIC: { en: 'Civic Identity', it: 'Identità Civica' },
  Q_MIX_RULES: { en: 'Market Rules', it: 'Regole di Mercato' },
  Q_MIX_HETERO: { en: 'Economic Alternatives', it: 'Modelli Economici' },
  Q_MKT_SOV: { en: 'State & Freedom', it: 'Stato e Libertà' },
  Q_MKT_TECH: { en: 'Progress & Society', it: 'Progresso e Società' },
  Q_MKT_ORDER: { en: 'Authority & Order', it: 'Autorità e Ordine' },
};

function ValuesTopicIcon({ nodeId }: { nodeId: string }) {
  const props = { size: 14, color: 'var(--accent-em)', strokeWidth: 2.1, 'aria-hidden': true as const };
  if (nodeId === 'Q_ECON' || nodeId === 'Q_MIX_WELFARE' || nodeId === 'Q_MIX_RULES' || nodeId === 'Q_MIX_HETERO') return <Coins {...props} />;
  if (nodeId === 'Q_COM_JUST') return <Scale {...props} />;
  if (nodeId === 'Q_COM_ECO') return <Sprout {...props} />;
  if (nodeId === 'Q_COM_SOV' || nodeId === 'Q_MIX_GOV') return <Landmark {...props} />;
  if (nodeId === 'Q_COM_AUTON') return <MapPin {...props} />;
  if (nodeId === 'Q_COM_CORP') return <Briefcase {...props} />;
  if (nodeId === 'Q_COM_FOCUS' || nodeId === 'Q_MIX_CIVIC') return <Users {...props} />;
  if (nodeId === 'Q_MKT_TECH') return <Cpu {...props} />;
  if (nodeId === 'Q_MKT_SOV' || nodeId === 'Q_MKT_ORDER') return <Shield {...props} />;
  return nodeId.includes('WORLD') ? <Globe {...props} /> : <Compass {...props} />;
}

function getQuestionTopic(nodeId: string, isIt: boolean): string {
  const entry = QUESTION_TOPIC_LABELS[nodeId];
  if (entry) return isIt ? entry.it : entry.en;
  return isIt ? 'Valori fondamentali' : 'Core values';
}

interface TreeOption {
  label_en: string;
  label_it: string;
  desc_en: string;
  desc_it: string;
  next_id: string;
}

interface QuestionTreeNode {
  id: string;
  type: 'question';
  prompt_en: string;
  prompt_it: string;
  context_en: string;
  context_it: string;
  options: TreeOption[];
}

interface LeafTreeNode {
  id: string;
  type: 'leaf';
  title_en: string;
  title_it: string;
  tagline_en: string;
  tagline_it: string;
  summary_en: string;
  summary_it: string;
  anchor_id: string;
  government_id: string;
  positions: number[];
  doubt: number[];
}

type TreeNode = QuestionTreeNode | LeafTreeNode;

interface DecisionTree {
  root_id: string;
  nodes: Record<string, TreeNode>;
}

const TREE = decisionTreeData as DecisionTree;
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function ValuesTreePage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const loadProfileFromVector = useOpenAxesStore((s) => s.loadProfileFromVector);
  const startSession = useOpenAxesStore((s) => s.startSession);
  const hydrateCheckpoint = useOpenAxesStore((s) => s.hydrateCheckpoint);
  const storePositions = useOpenAxesStore((s) => s.positions);
  const storeDoubt = useOpenAxesStore((s) => s.doubt);
  const storeResponses = useOpenAxesStore((s) => s.responses);

  const [currentId, setCurrentId] = useState<string>(TREE.root_id);
  const [history, setHistory] = useState<{ nodeId: string; choiceLabel: string }[]>([]);

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  const node = TREE.nodes[currentId];
  const autoOpenValuesMatch =
    storeResponses.length > 0
      ? matchOpenValuesLeaf(
          storePositions,
          storeDoubt,
          TREE.nodes as unknown as Record<string, { type: string; [k: string]: unknown }>
        )
      : null;

  useEffect(() => {
    if (!node || node.type !== 'leaf') return;
    const axisLabels: Array<{
      id: string;
      name_en: string;
      name_it: string;
      neg_en: string;
      neg_it: string;
      pos_en: string;
      pos_it: string;
      color: string;
    }> = [
      { id: 'Sovereignty', name_en: 'Sovereignty', name_it: 'Sovranità', neg_en: 'Centralized', neg_it: 'Centralizzata', pos_en: 'Distributed', pos_it: 'Distribuita', color: '#2563EB' },
      { id: 'Economy', name_en: 'Economy', name_it: 'Economia', neg_en: 'Commons', neg_it: 'Beni Comuni', pos_en: 'Markets', pos_it: 'Mercati', color: '#DC2626' },
      { id: 'Culture', name_en: 'Culture', name_it: 'Cultura', neg_en: 'Tradition', neg_it: 'Tradizione', pos_en: 'Pluralism', pos_it: 'Pluralismo', color: '#059669' },
      { id: 'Progress', name_en: 'Progress', name_it: 'Progresso', neg_en: 'Precaution', neg_it: 'Precauzione', pos_en: 'Acceleration', pos_it: 'Accelerazione', color: '#7C3AED' },
      { id: 'Ecology', name_en: 'Ecology', name_it: 'Ecologia', neg_en: 'Utility', neg_it: 'Utilità', pos_en: 'Limits', pos_it: 'Limiti', color: '#16A34A' },
      { id: 'Justice', name_en: 'Justice', name_it: 'Giustizia', neg_en: 'Deterrence', neg_it: 'Deterrenza', pos_en: 'Restorative', pos_it: 'Riparativa', color: '#D97706' },
    ];
    saveArchiveTestResult({
      testId: 'openvalues_tree',
      title_en: 'OpenValues',
      title_it: 'OpenValues',
      mode: 'bodhi',
      accent: '#0F766E',
      completedAt: new Date().toISOString(),
      questionCount: Math.max(1, history.length),
      topArchetype: {
        title_en: node.title_en,
        title_it: node.title_it,
        summary_en: node.summary_en,
        summary_it: node.summary_it,
        fitPct: 100,
      },
      axes: axisLabels.map((a, idx) => {
        const score = node.positions[idx] ?? 0;
        const pct = Math.round(((score + 100) / 200) * 100);
        return { ...a, score, pct };
      }),
    });
  }, [node, history.length]);

  const handleChoose = (opt: TreeOption) => {
    setHistory((prev) => [
      ...prev,
      { nodeId: currentId, choiceLabel: isIt ? opt.label_it : opt.label_en },
    ]);
    setCurrentId(opt.next_id);
  };

  const handleBack = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setCurrentId(prev.nodeId);
  };

  const handleRestart = () => {
    setHistory([]);
    setCurrentId(TREE.root_id);
  };

  const handleOpenDossier = (leaf: LeafTreeNode) => {
    loadProfileFromVector(leaf.positions, leaf.doubt, 'bodhi');
    void router.push('/results');
  };

  const handleVerifyDag = () => {
    startSession('bodhi');
    void router.push('/evaluate');
  };

  return (
    <Shell>
      <Head>
        <title key="title">OpenValues — OpenAxes</title>
        <meta
          key="description"
          name="description"
          content={
            isIt
              ? 'Percorso decisionale rapido in 4 passaggi per scoprire gli esiti e gli emblemi più affini.'
              : 'Quick 4-step branching flowchart mapping ideological outcomes and emblems.'
          }
        />
        <meta key="og:title" property="og:title" content="OpenValues — OpenAxes" />
      </Head>
      <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px' }}>
          <div>
            <h1 className="oa-serif" style={{ margin: '4px 0 6px', fontSize: 'clamp(28px, 4vw, 40px)' }}>
              Open<em>Values</em>
            </h1>
            <p className="oa-muted" style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5 }}>
              {isIt
                ? 'Percorso decisionale rapido per scoprire l’esito e gli emblemi più affini.'
                : 'Quick branching flowchart mapping your closest ideological outcome and emblems.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {history.length > 0 && (
              <button type="button" className="oa-btn oa-btn-secondary" onClick={handleBack} style={{ padding: '7px 14px', fontSize: '13px' }}>
                ← {isIt ? 'Indietro' : 'Back'}
              </button>
            )}
            <button type="button" className="oa-btn oa-btn-secondary" onClick={handleRestart} style={{ padding: '7px 14px', fontSize: '13px' }}>
              {isIt ? 'Ricomincia' : 'Restart'}
            </button>
          </div>
        </div>

        {/* Progress rail */}
        <div className="oa-progress-rail" aria-hidden="true">
          <div
            style={{
              width: `${Math.min(100, node?.type === 'leaf' ? 100 : (history.length / 4) * 100)}%`,
              height: '100%',
              background: 'var(--accent-em)',
              transition: 'width 0.2s ease',
            }}
          />
        </div>

        {/* Auto-derived match from an existing OpenAxes profile */}
        {node && node.type === 'question' && autoOpenValuesMatch && (
          <ScrollReveal>
          <div
            className="oa-card"
            style={{
              padding: '16px 20px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 260px' }}>
              <span
                aria-hidden="true"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'var(--brand-soft)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Compass size={18} color="var(--accent-em)" strokeWidth={2.05} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent-em)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  {isIt ? 'Già derivato dal tuo profilo OpenAxes' : 'Already mapped from your OpenAxes profile'}
                </div>
                <div style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
                  {isIt ? autoOpenValuesMatch.leaf.title_it : autoOpenValuesMatch.leaf.title_en}{' '}
                  <span className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-em)', fontWeight: 700 }}>
                    {autoOpenValuesMatch.fitPct}%
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}>
                  {isIt ? autoOpenValuesMatch.leaf.tagline_it : autoOpenValuesMatch.leaf.tagline_en}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="oa-btn oa-btn-primary"
              style={{ padding: '8px 15px', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
              onClick={() => setCurrentId(autoOpenValuesMatch.leaf.id)}
            >
              {isIt ? 'Vedi risultato →' : 'View derived result →'}
            </button>
          </div>
          </ScrollReveal>
        )}

        {node && node.type === 'question' && (
          <section
            className="oa-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
            }}
          >
            <div className="oa-kicker" style={{ justifyContent: 'space-between', width: '100%' }}>
              <span>{isIt ? `Passaggio ${history.length + 1}` : `Step ${history.length + 1}`}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--ink-strong)' }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '7px',
                    background: 'var(--brand-soft)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ValuesTopicIcon nodeId={node.id} />
                </span>
                {getQuestionTopic(node.id, isIt)}
              </span>
            </div>

            <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(22px, 3vw, 30px)', lineHeight: 1.25 }}>
              {isIt ? node.prompt_it : node.prompt_en}
            </h2>

            <p className="oa-muted" style={{ margin: 0, fontSize: '0.94rem' }}>
              {isIt ? node.context_it : node.context_en}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '0.25rem' }}>
              {node.options.map((opt) => (
                <button
                  key={opt.next_id}
                  type="button"
                  onClick={() => handleChoose(opt)}
                  className="oa-card-hover"
                  style={{
                    textAlign: 'left',
                    padding: '1rem 1.2rem',
                    borderRadius: '14px',
                    background: 'var(--card-soft)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--ink)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <strong style={{ fontSize: '1rem' }}>
                    {isIt ? opt.label_it : opt.label_en}
                  </strong>
                  <span style={{ fontSize: '0.88rem', color: 'var(--quiet)', lineHeight: 1.45 }}>
                    {isIt ? opt.desc_it : opt.desc_en}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {node && node.type === 'leaf' && (() => {
          const anchor = ANCHORS.find((a) => a.anchor_id === node.anchor_id);
          const gov = GOVERNMENTS.find((g) => g.id === node.government_id);
          const values = computeCoreValues(
            new Float64Array(node.positions),
            new Float64Array(node.doubt),
            CORE_VALUES
          )
            .sort((a, b) => Math.abs(b.score) - Math.abs(a.score))
            .slice(0, 4);
          const emblems = computeIdentityEmblems(new Float64Array(node.positions));

          return (
            <ScrollReveal>
            <section className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
                {anchor && (
                  <img
                    src={`${BASE_PATH}/portraits/${anchor.anchor_id}.jpg`}
                    alt={anchor.thinker_name}
                    width={96}
                    height={96}
                    style={{
                      width: '96px',
                      height: '96px',
                      borderRadius: '18px',
                      objectFit: 'cover',
                      objectPosition: 'top center',
                      flexShrink: 0,
                      border: '1px solid var(--card-border)',
                    }}
                  />
                )}
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: 'var(--quiet)' }}>
                    {isIt ? 'RISULTATO ALBERO DECISIONALE' : 'DECISION TREE MATCH'}
                  </span>
                  <h2 className="oa-serif" style={{ margin: '4px 0', fontSize: 'clamp(26px, 3.5vw, 36px)' }}>
                    {isIt ? node.title_it : node.title_en}
                  </h2>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--quiet)' }}>
                    {isIt ? node.tagline_it : node.tagline_en}
                    {anchor ? ` · ${anchor.thinker_name}` : ''}
                  </div>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.98rem', lineHeight: 1.6 }}>
                {isIt ? node.summary_it : node.summary_en}
              </p>

              {/* Circular Identity Emblems */}
              <div>
                <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginBottom: '12px' }}>
                  {isIt ? `I TUOI ${emblems.length} EMBLEMI IDENTITARI` : `YOUR ${emblems.length} IDENTITY EMBLEMS`}
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 118px), 1fr))',
                    gap: '16px',
                    justifyItems: 'center',
                  }}
                >
                  {emblems.map((em) => (
                    <IdentityEmblemBadge key={em.id} emblem={em} locale={locale} size={68} />
                  ))}
                </div>
              </div>

              {gov && (
                <div
                  style={{
                    padding: '0.9rem 1.1rem',
                    borderRadius: '14px',
                    background: 'var(--card-soft)',
                  }}
                >
                  <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                    {isIt ? 'FORMA DI GOVERNO ASSOCIATA' : 'MATCHED FORM OF GOVERNMENT'}
                  </div>
                  <strong style={{ display: 'block', marginTop: '2px', fontSize: '1.05rem' }}>
                    {isIt ? gov.name_it : gov.name_en}
                  </strong>
                  <span style={{ fontSize: '0.86rem', color: 'var(--quiet)' }}>
                    {isIt ? gov.summary_it : gov.summary_en}
                  </span>
                </div>
              )}

              <div>
                <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginBottom: '8px' }}>
                  {isIt ? 'VALORI DOMINANTI' : 'DOMINANT CORE VALUES'}
                </div>
                <div className="oa-grid-2" style={{ gap: '10px' }}>
                  {values.map((cv) => {
                    const pos = cv.score >= 0;
                    const pct = pos ? cv.pct : 100 - cv.pct;
                    const lbl = pos
                      ? isIt ? cv.def.pos_label_it : cv.def.pos_label_en
                      : isIt ? cv.def.neg_label_it : cv.def.neg_label_en;
                    return (
                      <div
                        key={cv.def.id}
                        style={{
                          padding: '0.7rem 0.9rem',
                          borderRadius: '12px',
                          background: 'var(--card-soft)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          fontSize: '0.86rem',
                        }}
                      >
                        <CoreValueBadge id={cv.def.id} size={32} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ display: 'block', lineHeight: 1.25 }}>{isIt ? cv.def.name_it : cv.def.name_en}</strong>
                          <span className="oa-mono" style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--accent-em)' }}>
                            {pct}% {lbl}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="oa-btn oa-btn-primary"
                  onClick={() => handleOpenDossier(node)}
                >
                  {isIt ? 'Apri Dossier Completo →' : 'Open Full Dossier →'}
                </button>
                <button
                  type="button"
                  className="oa-btn oa-btn-secondary"
                  onClick={handleVerifyDag}
                >
                  {isIt ? 'Verifica con OpenAxes DAG' : 'Verify with Full OpenAxes DAG'}
                </button>
                <button
                  type="button"
                  className="oa-btn oa-btn-secondary"
                  onClick={handleRestart}
                >
                  {isIt ? 'Ricomincia alberatura' : 'Restart Decision Tree'}
                </button>
              </div>
            </section>
            </ScrollReveal>
          );
        })()}
      </div>
    </Shell>
  );
}
