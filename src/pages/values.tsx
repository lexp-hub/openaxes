import { useEffect, useMemo, useState } from 'react';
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
import { rankTheoreticalAnchors } from '@/engine/math/projection';
import {
  CoreValueDef,
  FormOfGovernment,
  computeCoreValues,
  computeIdentityEmblems,
  matchOpenValuesLeaf,
  rankFormsOfGovernment,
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
  CAL_SOV: { en: 'Sovereignty', it: 'Sovranità' },
  CAL_ECON: { en: 'Economy', it: 'Economia' },
  CAL_CULT: { en: 'Culture', it: 'Cultura' },
  CAL_PROG: { en: 'Progress', it: 'Progresso' },
  CAL_ECO: { en: 'Ecology', it: 'Ecologia' },
  CAL_JUST: { en: 'Justice', it: 'Giustizia' },
};

function ValuesTopicIcon({ nodeId }: { nodeId: string }) {
  const props = { size: 14, color: 'var(--accent-em)', strokeWidth: 2.1, 'aria-hidden': true as const };
  if (
    nodeId === 'Q_ECON' ||
    nodeId === 'Q_MIX_WELFARE' ||
    nodeId === 'Q_MIX_RULES' ||
    nodeId === 'Q_MIX_HETERO' ||
    nodeId === 'CAL_ECON'
  ) return <Coins {...props} />;
  if (nodeId === 'Q_COM_JUST' || nodeId === 'CAL_JUST') return <Scale {...props} />;
  if (nodeId === 'Q_COM_ECO' || nodeId === 'CAL_ECO') return <Sprout {...props} />;
  if (nodeId === 'Q_COM_SOV' || nodeId === 'Q_MIX_GOV' || nodeId === 'CAL_SOV') return <Landmark {...props} />;
  if (nodeId === 'Q_COM_AUTON') return <MapPin {...props} />;
  if (nodeId === 'Q_COM_CORP') return <Briefcase {...props} />;
  if (nodeId === 'Q_COM_FOCUS' || nodeId === 'Q_MIX_CIVIC' || nodeId === 'CAL_CULT') return <Users {...props} />;
  if (nodeId === 'Q_MKT_TECH' || nodeId === 'CAL_PROG') return <Cpu {...props} />;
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

interface CalibrationQuestion {
  id: string;
  axisIdx: number;
  prompt_en: string;
  prompt_it: string;
  options: {
    score: -75 | 0 | 75;
    label_en: string;
    label_it: string;
    desc_en: string;
    desc_it: string;
  }[];
}

const CALIBRATION_QUESTIONS: CalibrationQuestion[] = [
  {
    id: 'CAL_SOV',
    axisIdx: 0,
    prompt_en: 'Where should final decision-making power live?',
    prompt_it: 'Dove dovrebbe risiedere il potere decisionale finale?',
    options: [
      {
        score: -75,
        label_en: 'Unified National Institutions',
        label_it: 'Istituzioni Nazionali Unitarie',
        desc_en: 'A single sovereign authority ensures equal standards and decisive coordination.',
        desc_it: 'Un’autorità sovrana unitaria garantisce regole uguali e coordinamento efficace.',
      },
      {
        score: 0,
        label_en: 'Shared Federal Balance',
        label_it: 'Equilibrio Federale Condiviso',
        desc_en: 'Split powers between national charters and autonomous regional bodies.',
        desc_it: 'Dividere i poteri tra leggi nazionali e autonomie regionali.',
      },
      {
        score: 75,
        label_en: 'Local Communities & Voluntary Associations',
        label_it: 'Comunità Locali e Libere Associazioni',
        desc_en: 'Decisions stay as close as possible to the people directly affected.',
        desc_it: 'Le decisioni restano il più vicino possibile alle persone coinvolte.',
      },
    ],
  },
  {
    id: 'CAL_ECON',
    axisIdx: 1,
    prompt_en: 'How should markets and ownership interact in daily life?',
    prompt_it: 'Come dovrebbero interagire mercati e proprietà nella vita quotidiana?',
    options: [
      {
        score: -75,
        label_en: 'Shared Commons & Public Provision',
        label_it: 'Beni Comuni e Gestione Collettiva',
        desc_en: 'Essential goods and major industry belong to communities or workers directly.',
        desc_it: 'Beni essenziali e grandi industrie appartengono a comunità o lavoratori.',
      },
      {
        score: 0,
        label_en: 'Cooperative Markets & Mutual Credit',
        label_it: 'Mercati Cooperativi e Credito Mutualistico',
        desc_en: 'Decentralized exchange paired with widespread ownership and anti-monopoly rules.',
        desc_it: 'Scambio libero unito a proprietà diffusa, cooperative e limiti ai monopoli.',
      },
      {
        score: 75,
        label_en: 'Open Competitive Markets',
        label_it: 'Mercati Aperti e Competitivi',
        desc_en: 'Private enterprise, free pricing, and capital mobility drive prosperity.',
        desc_it: 'Impresa privata, prezzi liberi e mobilità dei capitali guidano lo sviluppo.',
      },
    ],
  },
  {
    id: 'CAL_CULT',
    axisIdx: 2,
    prompt_en: 'How should society balance tradition and personal freedom?',
    prompt_it: 'Come dovrebbe bilanciare la società tradizione e libertà personale?',
    options: [
      {
        score: -75,
        label_en: 'Protect Shared Heritage & Norms',
        label_it: 'Tutelare Tradizioni e Norme Condivise',
        desc_en: 'Long-standing customs and family structures anchor civic trust.',
        desc_it: 'Usanze storiche e legami comunitari rafforzano la coesione civica.',
      },
      {
        score: 0,
        label_en: 'Gradual Civic Adaptation',
        label_it: 'Adattamento Civico Graduale',
        desc_en: 'Keep useful shared foundations while steadily expanding individual rights.',
        desc_it: 'Mantenere basi comuni utili ampliando con equilibrio i diritti individuali.',
      },
      {
        score: 75,
        label_en: 'Full Pluralism & Self-Determination',
        label_it: 'Pieno Pluralismo e Autodeterminazione',
        desc_en: 'Law should protect diverse lifestyles and individual autonomy equally.',
        desc_it: 'La legge deve tutelare allo stesso modo stili di vita diversi e autonomia personale.',
      },
    ],
  },
  {
    id: 'CAL_PROG',
    axisIdx: 3,
    prompt_en: 'What pace should frontier technology (AI, biotech, energy) follow?',
    prompt_it: 'Che ritmo dovrebbero seguire le tecnologie di frontiera (IA, biotech, energia)?',
    options: [
      {
        score: -75,
        label_en: 'Precaution First',
        label_it: 'Prima la Precauzione',
        desc_en: 'Slow deployment until social, ethical, and safety risks are well understood.',
        desc_it: 'Rallentare finché i rischi sociali, etici e di sicurezza non siano chiari.',
      },
      {
        score: 0,
        label_en: 'Selective & Pragmatic Innovation',
        label_it: 'Innovazione Selettiva e Pragmatica',
        desc_en: 'Back proven breakthroughs with transparent public oversight.',
        desc_it: 'Sostenere le innovazioni utili con controlli trasparenti e mirati.',
      },
      {
        score: 75,
        label_en: 'Accelerate Deployment',
        label_it: 'Accelerare lo Sviluppo',
        desc_en: 'Push innovation fast to unlock abundance, medicine, and clean energy.',
        desc_it: 'Spingere l’innovazione per ottenere abbondanza, cure ed energia pulita.',
      },
    ],
  },
  {
    id: 'CAL_ECO',
    axisIdx: 4,
    prompt_en: 'How should economic growth relate to ecological limits?',
    prompt_it: 'Che rapporto dovrebbe esserci tra crescita economica e limiti ecologici?',
    options: [
      {
        score: -75,
        label_en: 'Prioritize Material Output',
        label_it: 'Priorità alla Produzione Umana',
        desc_en: 'Develop resources actively to raise living standards and industrial capacity.',
        desc_it: 'Sfruttare le risorse per aumentare benessere materiale e capacità industriale.',
      },
      {
        score: 0,
        label_en: 'Balanced Green Modernization',
        label_it: 'Modernizzazione Verde Equilibrata',
        desc_en: 'Combine cleaner technology and efficiency with steady economic prosperity.',
        desc_it: 'Unire tecnologie pulite ed efficienza con stabilità economica.',
      },
      {
        score: 75,
        label_en: 'Strict Ecological Boundaries',
        label_it: 'Limiti Ecologici Rigorosi',
        desc_en: 'Cap material throughput inside the planet’s regenerative capacity.',
        desc_it: 'Contenere i consumi entro la capacità rigenerativa del pianeta.',
      },
    ],
  },
  {
    id: 'CAL_JUST',
    axisIdx: 5,
    prompt_en: 'What should be the main goal of the justice system after harm?',
    prompt_it: 'Quale dovrebbe essere l’obiettivo principale della giustizia dopo un danno?',
    options: [
      {
        score: -75,
        label_en: 'Deterrence & Proportional Punishment',
        label_it: 'Deterrenza e Pena Proporzionale',
        desc_en: 'Firm sanctions uphold the law and discourage repeat offenses.',
        desc_it: 'Sanzioni ferme tutelano la legge e scoraggiano nuovi reati.',
      },
      {
        score: 0,
        label_en: 'Rule of Law & Rehabilitation',
        label_it: 'Stato di Diritto e Reinserimento',
        desc_en: 'Pair clear accountability with realistic paths back into society.',
        desc_it: 'Unire responsabilità chiara a percorsi concreti di reinserimento.',
      },
      {
        score: 75,
        label_en: 'Mediation & Restorative Repair',
        label_it: 'Mediazione e Giustizia Riparativa',
        desc_en: 'Focus on repairing harm, addressing root causes, and minimizing coercion.',
        desc_it: 'Riparare il danno, affrontare le cause profonde e ridurre la coercizione.',
      },
    ],
  },
];

type Phase = 'tree' | 'calibrate' | 'result';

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

  const [phase, setPhase] = useState<Phase>('tree');
  const [currentId, setCurrentId] = useState<string>(TREE.root_id);
  const [history, setHistory] = useState<{ nodeId: string; choiceLabel: string }[]>([]);
  const [baseLeafId, setBaseLeafId] = useState<string | null>(null);
  const [calIdx, setCalIdx] = useState(0);
  const [calAnswers, setCalAnswers] = useState<Partial<Record<number, number>>>({});
  const [useOpenAxesVector, setUseOpenAxesVector] = useState(false);
  const [showAllValues, setShowAllValues] = useState(false);

  useEffect(() => {
    hydrateCheckpoint();
  }, [hydrateCheckpoint]);

  const treeNode = TREE.nodes[currentId];
  const autoOpenValuesMatch =
    storeResponses.length > 0
      ? matchOpenValuesLeaf(
          storePositions,
          storeDoubt,
          TREE.nodes as unknown as Record<string, { type: string; [k: string]: unknown }>
        )
      : null;

  const computedResult = useMemo(() => {
    if (phase !== 'result') return null;

    if (useOpenAxesVector && storeResponses.length > 0) {
      const matched = matchOpenValuesLeaf(
        storePositions,
        storeDoubt,
        TREE.nodes as unknown as Record<string, { type: string; [k: string]: unknown }>
      );
      const anchor = rankTheoreticalAnchors(storePositions, storeDoubt, ANCHORS)[0];
      const gov = rankFormsOfGovernment(storePositions, storeDoubt, GOVERNMENTS)[0]?.government;
      return {
        positions: storePositions,
        doubt: storeDoubt,
        leaf: matched?.leaf ?? null,
        anchor,
        gov,
        questionCount: storeResponses.length,
      };
    }

    const rawLeaf = baseLeafId ? TREE.nodes[baseLeafId] : null;
    if (!rawLeaf || rawLeaf.type !== 'leaf') return null;

    const refined = new Float64Array(6);
    const refinedDoubt = new Float64Array([18, 18, 18, 18, 18, 18]);
    for (let i = 0; i < 6; i++) {
      const baseVal = rawLeaf.positions[i] ?? 0;
      const calVal = calAnswers[i];
      const blended = typeof calVal === 'number' ? 0.45 * baseVal + 0.55 * calVal : baseVal;
      refined[i] = Math.max(-100, Math.min(100, Math.round(blended)));
    }

    const matched = matchOpenValuesLeaf(
      refined,
      refinedDoubt,
      TREE.nodes as unknown as Record<string, { type: string; [k: string]: unknown }>
    );
    const finalLeaf = matched?.leaf ?? rawLeaf;
    const anchor = rankTheoreticalAnchors(refined, refinedDoubt, ANCHORS)[0];
    const gov = rankFormsOfGovernment(refined, refinedDoubt, GOVERNMENTS)[0]?.government;

    return {
      positions: refined,
      doubt: refinedDoubt,
      leaf: finalLeaf,
      anchor,
      gov,
      questionCount: Math.max(1, history.length + Object.keys(calAnswers).length),
    };
  }, [phase, useOpenAxesVector, storeResponses.length, storePositions, storeDoubt, baseLeafId, calAnswers, history.length]);

  useEffect(() => {
    if (!computedResult || !computedResult.leaf) return;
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
      questionCount: computedResult.questionCount,
      topArchetype: {
        title_en: computedResult.leaf.title_en,
        title_it: computedResult.leaf.title_it,
        summary_en: computedResult.leaf.summary_en,
        summary_it: computedResult.leaf.summary_it,
        fitPct: 100,
      },
      axes: axisLabels.map((a, idx) => {
        const score = computedResult.positions[idx] ?? 0;
        const pct = Math.round(((score + 100) / 200) * 100);
        return { ...a, score, pct };
      }),
    });
  }, [computedResult]);

  const handleChooseTree = (opt: TreeOption) => {
    const nextNode = TREE.nodes[opt.next_id];
    setHistory((prev) => [
      ...prev,
      { nodeId: currentId, choiceLabel: isIt ? opt.label_it : opt.label_en },
    ]);
    if (nextNode && nextNode.type === 'leaf') {
      setBaseLeafId(opt.next_id);
      setCalIdx(0);
      setCalAnswers({});
      setUseOpenAxesVector(false);
      setPhase('calibrate');
    } else {
      setCurrentId(opt.next_id);
    }
  };

  const handleChooseCalibration = (axisIdx: number, score: number) => {
    setCalAnswers((prev) => ({ ...prev, [axisIdx]: score }));
    if (calIdx < CALIBRATION_QUESTIONS.length - 1) {
      setCalIdx((i) => i + 1);
    } else {
      setShowAllValues(false);
      setPhase('result');
    }
  };

  const handleBack = () => {
    if (phase === 'result') {
      if (useOpenAxesVector) {
        setUseOpenAxesVector(false);
        setPhase('tree');
      } else {
        setCalIdx(CALIBRATION_QUESTIONS.length - 1);
        setPhase('calibrate');
      }
      return;
    }
    if (phase === 'calibrate') {
      if (calIdx > 0) {
        setCalIdx((i) => i - 1);
        return;
      }
      const prev = history[history.length - 1];
      setPhase('tree');
      setBaseLeafId(null);
      if (prev) {
        setHistory((h) => h.slice(0, -1));
        setCurrentId(prev.nodeId);
      }
      return;
    }
    if (history.length === 0) return;
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setCurrentId(prev.nodeId);
  };

  const handleRestart = () => {
    setPhase('tree');
    setHistory([]);
    setCurrentId(TREE.root_id);
    setBaseLeafId(null);
    setCalIdx(0);
    setCalAnswers({});
    setUseOpenAxesVector(false);
    setShowAllValues(false);
  };

  const handleViewDerived = () => {
    setUseOpenAxesVector(true);
    setShowAllValues(false);
    setPhase('result');
  };

  const handleOpenDossier = () => {
    if (!computedResult) return;
    if (!useOpenAxesVector) {
      loadProfileFromVector(
        Array.from(computedResult.positions),
        Array.from(computedResult.doubt),
        'bodhi'
      );
    }
    void router.push('/results');
  };

  const handleVerifyDag = () => {
    startSession('bodhi');
    void router.push('/evaluate');
  };

  const activeCalQuestion = phase === 'calibrate' ? CALIBRATION_QUESTIONS[calIdx] : null;
  const totalEstimated =
    phase === 'calibrate'
      ? history.length + CALIBRATION_QUESTIONS.length
      : Math.max(history.length + 1, 9);
  const currentStep =
    phase === 'calibrate'
      ? history.length + calIdx + 1
      : phase === 'result'
      ? totalEstimated
      : history.length + 1;
  const progressPct =
    phase === 'result' ? 100 : Math.min(96, Math.round((currentStep / totalEstimated) * 100));

  return (
    <Shell>
      <Head>
        <title key="title">OpenValues — OpenAxes</title>
        <meta
          key="description"
          name="description"
          content={
            isIt
              ? 'Percorso guidato con bivi e calibrazione sui 6 assi per scoprire i 30 valori e gli 8 emblemi identitari.'
              : 'Guided branching and 6-axis calibration flow mapping your 30 core values and 8 identity emblems.'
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
                ? 'Percorso ramificato con calibrazione finale sui 6 assi.'
                : 'Branching questions followed by 6-axis calibration.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {(history.length > 0 || phase !== 'tree') && (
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
              width: `${progressPct}%`,
              height: '100%',
              background: 'var(--accent-em)',
              transition: 'width 0.2s ease',
            }}
          />
        </div>

        {/* Auto-derived match from an existing OpenAxes profile */}
        {phase === 'tree' && autoOpenValuesMatch && (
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
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent-em)', letterSpacing: '0.03em' }}>
                    OpenAxes
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--ink-strong)' }}>
                    {isIt ? autoOpenValuesMatch.leaf.title_it : autoOpenValuesMatch.leaf.title_en}{' '}
                    <span className="oa-mono" style={{ fontSize: '0.82rem', color: 'var(--accent-em)', fontWeight: 700 }}>
                      {autoOpenValuesMatch.fitPct}%
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="oa-btn oa-btn-primary"
                style={{ padding: '8px 15px', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
                onClick={handleViewDerived}
              >
                {isIt ? 'Vedi risultato →' : 'View derived result →'}
              </button>
            </div>
          </ScrollReveal>
        )}

        {/* Phase 1: Decision Tree */}
        {phase === 'tree' && treeNode && treeNode.type === 'question' && (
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
                  <ValuesTopicIcon nodeId={treeNode.id} />
                </span>
                {getQuestionTopic(treeNode.id, isIt)}
              </span>
              <span className="oa-mono" style={{ fontSize: '0.78rem', color: 'var(--quiet)' }}>
                {currentStep}
              </span>
            </div>

            <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(22px, 3vw, 30px)', lineHeight: 1.25 }}>
              {isIt ? treeNode.prompt_it : treeNode.prompt_en}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '0.25rem' }}>
              {treeNode.options.map((opt) => (
                <button
                  key={opt.next_id}
                  type="button"
                  onClick={() => handleChooseTree(opt)}
                  className="oa-card-hover"
                  style={{
                    textAlign: 'left',
                    padding: '1rem 1.2rem',
                    borderRadius: '10px',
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

        {/* Phase 2: 6-Axis Calibration */}
        {phase === 'calibrate' && activeCalQuestion && (
          <section
            key={activeCalQuestion.id}
            className="oa-card oa-card-enter"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
            }}
          >
            <div className="oa-kicker" style={{ justifyContent: 'space-between', width: '100%' }}>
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
                  <ValuesTopicIcon nodeId={activeCalQuestion.id} />
                </span>
                {getQuestionTopic(activeCalQuestion.id, isIt)}
              </span>
              <span className="oa-mono" style={{ fontSize: '0.78rem', color: 'var(--quiet)' }}>
                {currentStep} / {totalEstimated}
              </span>
            </div>

            <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(22px, 3vw, 30px)', lineHeight: 1.25 }}>
              {isIt ? activeCalQuestion.prompt_it : activeCalQuestion.prompt_en}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '0.25rem' }}>
              {activeCalQuestion.options.map((opt) => {
                const selected = calAnswers[activeCalQuestion.axisIdx] === opt.score;
                return (
                  <button
                    key={opt.score}
                    type="button"
                    onClick={() => handleChooseCalibration(activeCalQuestion.axisIdx, opt.score)}
                    className="oa-card-hover"
                    style={{
                      textAlign: 'left',
                      padding: '1rem 1.2rem',
                      borderRadius: '10px',
                      background: selected ? 'var(--brand-soft)' : 'var(--card-soft)',
                      border: selected ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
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
                );
              })}
            </div>
          </section>
        )}

        {/* Phase 3: Result */}
        {phase === 'result' && computedResult && computedResult.leaf && (() => {
          const { positions, doubt, leaf, anchor, gov } = computedResult;
          const allValues = computeCoreValues(positions, doubt, CORE_VALUES);
          const sortedValues = [...allValues].sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
          const displayedValues = showAllValues ? allValues : sortedValues.slice(0, 6);
          const emblems = computeIdentityEmblems(positions);

          return (
            <ScrollReveal>
              <section className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
                  {anchor && (
                    <img
                      src={`${BASE_PATH}/portraits/${anchor.anchor.anchor_id}.jpg`}
                      alt={anchor.anchor.thinker_name}
                      width={96}
                      height={96}
                      style={{
                        width: '96px',
                        height: '96px',
                        borderRadius: '14px',
                        objectFit: 'cover',
                        objectPosition: 'top center',
                        flexShrink: 0,
                        border: '1px solid var(--card-border)',
                      }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <h2 className="oa-serif" style={{ margin: '0 0 4px', fontSize: 'clamp(26px, 3.5vw, 36px)' }}>
                      {isIt ? leaf.title_it : leaf.title_en}
                    </h2>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--quiet)' }}>
                      {isIt ? leaf.tagline_it : leaf.tagline_en}
                      {anchor ? ` · ${anchor.anchor.thinker_name}` : ''}
                    </div>
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.98rem', lineHeight: 1.6 }}>
                  {isIt ? leaf.summary_it : leaf.summary_en}
                </p>

                {/* Circular Identity Emblems */}
                <div>
                  <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginBottom: '12px' }}>
                    {isIt ? `I TUOI ${emblems.length} EMBLEMI` : `YOUR ${emblems.length} EMBLEMS`}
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
                      borderRadius: '10px',
                      background: 'var(--card-soft)',
                    }}
                  >
                    <div className="oa-mono" style={{ fontSize: '0.7rem', color: 'var(--quiet)' }}>
                      {isIt ? 'FORMA DI GOVERNO' : 'FORM OF GOVERNMENT'}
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
                    {showAllValues
                      ? isIt ? `TUTTI I ${CORE_VALUES.length} VALORI` : `ALL ${CORE_VALUES.length} VALUES`
                      : isIt ? 'VALORI DOMINANTI' : 'DOMINANT VALUES'}
                  </div>
                  <div className="oa-grid-2" style={{ gap: '10px' }}>
                    {displayedValues.map((cv) => {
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
                            borderRadius: '10px',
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
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                    <button
                      type="button"
                      className="oa-btn oa-btn-secondary"
                      style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                      onClick={() => setShowAllValues((prev) => !prev)}
                    >
                      {showAllValues
                        ? isIt ? 'Mostra meno' : 'Show fewer'
                        : isIt
                        ? `Mostra tutti i ${CORE_VALUES.length} valori`
                        : `Show all ${CORE_VALUES.length} values`}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '0.25rem' }}>
                  <button
                    type="button"
                    className="oa-btn oa-btn-primary"
                    onClick={handleOpenDossier}
                  >
                    {isIt ? 'Apri Risultati Completi →' : 'Open Full Results →'}
                  </button>
                  <button
                    type="button"
                    className="oa-btn oa-btn-secondary"
                    onClick={handleVerifyDag}
                  >
                    {isIt ? 'Verifica con OpenAxes' : 'Verify with OpenAxes'}
                  </button>
                  <button
                    type="button"
                    className="oa-btn oa-btn-secondary"
                    onClick={handleRestart}
                  >
                    {isIt ? 'Ricomincia' : 'Restart'}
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
