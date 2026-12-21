import type { AxisName, TestMode } from '@/engine/dag/types';
import type { Locale } from './useLocale';

export const UI_COPY: Record<
  Locale,
  {
    nav: { axes: string; tests: string; evaluate: string; values: string; atlas: string; results: string; start: string };
    footerRight: string;
    hero: {
      titleStart: string;
      titleEm: string;
      subtitle: string;
      startBtn: string;
      axesBtn: string;
      resumeBtn: string;
      resumeBanner: string;
    };
    portrait: {
      titleStart: string;
      titleEm: string;
      subtitle: string;
      features: { title: string; desc: string }[];
    };
    preview: {
      titleStart: string;
      titleEm: string;
      exampleTag: string;
      fit: string;
      desc: string;
      bars: { label: string; pct: number }[];
      thinkerTag: string;
    };
    how: {
      titleStart: string;
      titleEm: string;
      subtitle: string;
      steps: { n: string; t: string; d: string }[];
    };
    axesSection: { titleStart: string; titleEm: string };
    anchorsSection: { titleStart: string; titleEm: string };
    faqSection: {
      titleStart: string;
      titleEm: string;
      subtitle: string;
      items: { q: string; a: string }[];
    };
    depthSection: {
      titleStart: string;
      titleEm: string;
      nodes: string;
      begin: string;
    };
    evaluate: {
      startTitle: string;
      startSubtitle: string;
      liveTitle: string;
      coherence: string;
      doubt: string;
      viewTree: string;
      whyMatters: string;
      hideContext: string;
      choosePrompt: string;
      branchesDeeper: string;
      confirmBtn: string;
      stages: { root: string; branch: string; canopy: string };
      tierLabels: { 1: string; 2: string; 3: string };
      queued: string;
      grafts: string;
    };
    results: {
      titleStart: string;
      titleEm: string;
      nodes: string;
      coherence: string;
      grafts: string;
      exportJson: string;
      exportReport: string;
      exportMarkdown: string;
      newEval: string;
      exportPng: string;
      shareTitle: string;
      shareDesc: string;
      closestTitle: string;
      processTag: string;
      treeTitleStart: string;
      treeTitleEm: string;
      confirmed: string;
      revisedGraft: string;
      openTension: string;
      sampleNotice: string;
      selectBadge: string;
      chosenPremise: string;
      retroactive: string;
      clear: string;
      noGrafts: string;
      triggeredBy: string;
      compassTitle: string;
      compassSub: string;
      polarTitle: string;
      polarSub: string;
      polarDesc: string;
      dualStateTitle: string;
    };
  }
> = {
  en: {
    nav: { axes: 'Axes', tests: 'Archive', evaluate: 'Evaluate', values: 'Values', atlas: 'Atlas', results: 'Results', start: 'START' },
    footerRight: '6 axes · open source',
    hero: {
      titleStart: 'A better way to map your ',
      titleEm: 'ideas',
      subtitle:
        'Pick the reasoning behind your views across six axes. Explore OpenAxes or browse every test in the Archive.',
      startBtn: 'Start OpenAxes →',
      axesBtn: 'Open Archive',
      resumeBtn: 'Continue interrupted test',
      resumeBanner: 'Saved checkpoint found',
    },
    portrait: {
      titleStart: 'A complete portrait of your ',
      titleEm: 'convictions',
      subtitle:
        'More than a left-right label: see how your reasoning branches, where tensions appear, and which thinkers share your premises.',
      features: [
        { title: 'Closest Ideology', desc: 'Your primary theoretical family based on how your premises align.' },
        { title: 'Matched Thinker', desc: 'The philosopher or political economist closest to your coordinates.' },
        { title: 'Primary Literature', desc: 'Foundational books and essays linked to your top matches.' },
        { title: 'Six Polar Axes', desc: 'Balanced scores across Sovereignty, Economy, Culture, Progress, Ecology, and Justice.' },
        { title: 'Reasoning Tree', desc: 'An interactive map of the axioms, branches, and turns you took.' },
        { title: 'Revision Grafts', desc: 'Transparent adjustments when deep answers challenge earlier premises.' },
      ],
    },
    preview: {
      titleStart: 'Here is what your ',
      titleEm: 'result',
      exampleTag: 'EXAMPLE PROFILE',
      fit: 'fit',
      desc: 'Strong alignment toward distributed local assemblies, commons-based resource stewardship, and restorative justice, with low epistemic doubt across core axes.',
      bars: [
        { label: 'Sovereignty · Distributed Autonomy', pct: 89 },
        { label: 'Economy · Collective Commons', pct: 87 },
        { label: 'Justice · Restorative Repair', pct: 87 },
      ],
      thinkerTag: 'MOST COMPATIBLE THINKER',
    },
    how: {
      titleStart: 'How the diagnostic ',
      titleEm: 'works',
      subtitle: 'Three steps from foundational axioms to an inspectable reasoning tree and shareable compass.',
      steps: [
        { n: '01', t: 'Choose a premise', d: 'Pick the reasoning that best reflects why you hold a view, not just how strongly you agree.' },
        { n: '02', t: 'Grow your branches', d: 'Your answers route you into targeted follow-up dilemmas across six independent axes.' },
        { n: '03', t: 'Inspect tree & result', d: 'Review your navigable reasoning tree, revision grafts, closest thinkers, and exportable PNG card.' },
      ],
    },
    axesSection: { titleStart: 'The six ', titleEm: 'axes' },
    anchorsSection: { titleStart: 'Theoretical ', titleEm: 'anchors' },
    faqSection: {
      titleStart: 'Frequently asked ',
      titleEm: 'questions',
      subtitle: 'How the branching evaluation works, how doubt is measured, and what stays on your device.',
      items: [
        {
          q: 'Why premise choices instead of agree/disagree sliders?',
          a: 'Two people agree on a statement for opposite reasons. The principle behind your answer shows up when you choose between lines of reasoning. This opens relevant follow-up branches.',
        },
        {
          q: 'How long does each mode take?',
          a: 'Bodhi takes 5–6 minutes with 30 nodes. Irminsul takes around 12–15 minutes with 72 nodes. Yggdrasil is the full 135-node deep diagnostic (~25 minutes).',
        },
        {
          q: 'What is a revision graft?',
          a: 'A later branch answer can introduce tension with an earlier axiom. For example, defending market property through centralized state policing creates a problem. The engine records a graft and updates both position and doubt.',
        },
        {
          q: 'Is my data sent to any server?',
          a: 'Everything runs locally in your browser memory. Nothing goes to a remote server. You can export your tree as JSON or PNG whenever you like.',
        },
      ],
    },
    depthSection: { titleStart: 'Select ', titleEm: 'depth', nodes: 'nodes', begin: 'Begin' },
    evaluate: {
      startTitle: 'Start a Diagnostic Tree',
      startSubtitle: 'Choose a depth below. Every answer selects a philosophical premise and shapes the branches ahead.',
      liveTitle: 'Live Canopy & Trunk',
      coherence: 'Coherence',
      doubt: 'doubt',
      viewTree: 'View Tree So Far',
      whyMatters: 'Why this question matters',
      hideContext: 'Hide context',
      choosePrompt: 'Choose the reasoning closest to yours:',
      branchesDeeper: 'Branches deeper →',
      confirmBtn: 'Confirm Premise & Continue →',
      stages: { root: 'Roots (Axioms)', branch: 'Branches (Refinement)', canopy: 'Canopy (Edge Cases)' },
      tierLabels: { 1: 'Root Axiom', 2: 'Thematic Branch', 3: 'Deep Edge Case' },
      queued: 'follow-up queued',
      grafts: 'revision grafts',
    },
    results: {
      titleStart: 'Your Epistemic ',
      titleEm: 'Result',
      nodes: 'Nodes',
      coherence: 'Coherence',
      grafts: 'Revision Grafts',
      exportJson: 'Export JSON',
      exportReport: 'Export PDF Report',
      exportMarkdown: 'Markdown (.md)',
      newEval: 'New Evaluation',
      exportPng: 'Export PNG Image ↓',
      shareTitle: 'Shareable Result Card',
      shareDesc: 'Includes your closest thinker, 6-axis breakdown, and political compass.',
      closestTitle: 'Closest Thinkers & Anchors',
      processTag: 'REASONING PROCESS',
      treeTitleStart: 'Your Reasoning ',
      treeTitleEm: 'Tree',
      confirmed: 'Confirmed',
      revisedGraft: 'Revised Graft',
      openTension: 'Open Tension',
      sampleNotice: 'Sample reasoning genealogy — complete an evaluation to map your own path.',
      selectBadge: 'Select any node badge above to inspect the reasoning step, chosen premise, and any retroactive graft.',
      chosenPremise: 'Chosen premise:',
      retroactive: 'Retroactive adjustment:',
      clear: 'Clear',
      noGrafts: 'No axiomatic contradictions triggered a revision graft in this session.',
      triggeredBy: 'Triggered by:',
      compassTitle: '2D Orthogonal Compass Projection',
      compassSub: 'Halo radius scales with aggregate epistemic doubt',
      polarTitle: '6-Axis Polar Profile',
      polarSub: 'Coherence & Uncertainty',
      polarDesc: 'Dashed center ring marks neutral (0). Solid pine polygon plots Pᵢ; dashed slate envelopes visualize ±0.35·Dᵢ epistemic uncertainty bounds.',
      dualStateTitle: 'Dual-State Axis Coordinates (Position Pᵢ & Epistemic Doubt Dᵢ)',
    },
  },
  it: {
    nav: { axes: 'Assi', tests: 'Archivio', evaluate: 'Valuta', values: 'Valori', atlas: 'Atlante', results: 'Risultati', start: 'INIZIA' },
    footerRight: '6 assi · open source',
    hero: {
      titleStart: 'Un modo migliore per mappare le tue ',
      titleEm: 'idee',
      subtitle:
        'Scegli il ragionamento dietro ogni tua posizione su sei assi. Inizia OpenAxes oppure scorri tutti i test nell’Archivio.',
      startBtn: 'Avvia OpenAxes →',
      axesBtn: 'Apri Archivio',
      resumeBtn: 'Continua test in sospeso',
      resumeBanner: 'Checkpoint salvato trovato',
    },
    portrait: {
      titleStart: 'Un ritratto completo delle tue ',
      titleEm: 'convinzioni',
      subtitle:
        'Oltre la solita etichetta destra-sinistra: osserva come si ramifica il tuo ragionamento, dove emergono tensioni e quali pensatori condividono le tue premesse.',
      features: [
        { title: 'Ideologia più vicina', desc: 'La tua famiglia teorica principale in base all’allineamento delle premesse.' },
        { title: 'Pensatore compatibile', desc: 'Il filosofo o economista politico più vicino alle tue coordinate.' },
        { title: 'Testi di riferimento', desc: 'Opere e saggi fondamentali associati ai tuoi profili più affini.' },
        { title: 'Sei assi polari', desc: 'Punteggi bilanciati su Sovranità, Economia, Cultura, Progresso, Ecologia e Giustizia.' },
        { title: 'Albero del ragionamento', desc: 'Una mappa interattiva degli assiomi, dei rami e delle svolte scelte.' },
        { title: 'Innesti di revisione', desc: 'Correzioni trasparenti quando risposte profonde mettono in tensione premesse iniziali.' },
      ],
    },
    preview: {
      titleStart: 'Ecco come appare il tuo ',
      titleEm: 'risultato',
      exampleTag: 'PROFILO DI ESEMPIO',
      fit: 'affinità',
      desc: 'Forte orientamento verso assemblee locali distribuite, gestione comune delle risorse e giustizia riparativa, con basso dubbio epistemico sugli assi principali.',
      bars: [
        { label: 'Sovranità · Autonomia Distribuita', pct: 89 },
        { label: 'Economia · Beni Comuni', pct: 87 },
        { label: 'Giustizia · Riparazione', pct: 87 },
      ],
      thinkerTag: 'PENSATORE PIÙ COMPATIBILE',
    },
    how: {
      titleStart: 'Come funziona la ',
      titleEm: 'diagnosi',
      subtitle: 'Tre passaggi dagli assiomi di base fino all’albero navigabile del ragionamento e al compasso esportabile.',
      steps: [
        { n: '01', t: 'Scegli una premessa', d: 'Seleziona il ragionamento che spiega davvero perché sostieni una posizione, non solo quanto sei d’accordo.' },
        { n: '02', t: 'Fai crescere i rami', d: 'Le tue risposte ti guidano verso dilemmi mirati lungo sei assi indipendenti.' },
        { n: '03', t: 'Esplora albero e risultato', d: 'Analizza l’albero genealogico del ragionamento, gli innesti, i pensatori affini e la card PNG.' },
      ],
    },
    axesSection: { titleStart: 'I sei ', titleEm: 'assi' },
    anchorsSection: { titleStart: 'Ancore ', titleEm: 'teoriche' },
    faqSection: {
      titleStart: 'Domande ',
      titleEm: 'frequenti',
      subtitle: 'Come funziona il percorso ramificato, come si misura il dubbio e cosa resta sul tuo dispositivo.',
      items: [
        {
          q: 'Perché scelte tra premesse invece degli slider?',
          a: 'Due persone possono concordare sulla stessa frase, ma per motivi opposti. La scelta tra ragionamenti espliciti rivela il principio alla base della risposta e apre così i rami pertinenti.',
        },
        {
          q: 'Quanto tempo richiede ogni modalità?',
          a: 'Bodhi richiede 5–6 minuti con 30 nodi. Irminsul circa 12–15 minuti con 72 nodi. Yggdrasil è la diagnosi completa da 135 nodi (circa 25 minuti).',
        },
        {
          q: 'Cos’è un innesto di revisione?',
          a: 'Se una risposta successiva entra in tensione con un assioma iniziale, ad esempio difendere la proprietà di mercato tramite polizia centralizzata, il motore registra un innesto. Aggiorna posizione e dubbio.',
        },
        {
          q: 'I miei dati vengono inviati a un server?',
          a: 'Tutto gira localmente nella memoria del browser. Non viene salvato nulla su server remoti. Puoi esportare il tuo albero in JSON o PNG quando vuoi.',
        },
      ],
    },
    depthSection: { titleStart: 'Scegli la ', titleEm: 'profondità', nodes: 'nodi', begin: 'Inizia' },
    evaluate: {
      startTitle: 'Avvia un Albero Diagnostico',
      startSubtitle: 'Scegli la profondità qui sotto. Ogni risposta seleziona una premessa filosofica e orienta i rami successivi.',
      liveTitle: 'Chioma & Tronco Live',
      coherence: 'Coerenza',
      doubt: 'dubbio',
      viewTree: 'Vedi albero finora',
      whyMatters: 'Perché questa domanda conta',
      hideContext: 'Nascondi contesto',
      choosePrompt: 'Scegli il ragionamento più vicino al tuo:',
      branchesDeeper: 'Ramifica oltre →',
      confirmBtn: 'Conferma premessa e continua →',
      stages: { root: 'Radici (Assiomi)', branch: 'Rami (Approfondimento)', canopy: 'Chioma (Casi limite)' },
      tierLabels: { 1: 'Assioma di base', 2: 'Ramo tematico', 3: 'Caso limite profondo' },
      queued: 'in coda',
      grafts: 'innesti di revisione',
    },
    results: {
      titleStart: 'Il tuo ',
      titleEm: 'Risultato',
      nodes: 'Nodi',
      coherence: 'Coerenza',
      grafts: 'Innesti di revisione',
      exportJson: 'Esporta JSON',
      exportReport: 'Esporta Report PDF',
      exportMarkdown: 'Markdown (.md)',
      newEval: 'Nuova valutazione',
      exportPng: 'Esporta Immagine PNG ↓',
      shareTitle: 'Card Risultato Condivisibile',
      shareDesc: 'Include il pensatore più compatibile, i 6 assi e il compasso politico.',
      closestTitle: 'Pensatori & Ancore più vicini',
      processTag: 'PROCESSO DI RAGIONAMENTO',
      treeTitleStart: 'Il tuo Albero del ',
      treeTitleEm: 'Ragionamento',
      confirmed: 'Confermato',
      revisedGraft: 'Innesto di revisione',
      openTension: 'Tensione aperta',
      sampleNotice: 'Albero genealogico di esempio — completa una valutazione per mappare il tuo percorso.',
      selectBadge: 'Seleziona un nodo qui sopra per ispezionare il passaggio, la premessa scelta ed eventuali innesti retroattivi.',
      chosenPremise: 'Premessa scelta:',
      retroactive: 'Aggiustamento retroattivo:',
      clear: 'Chiudi',
      noGrafts: 'Nessuna contraddizione assiomatica ha attivato un innesto di revisione in questa sessione.',
      triggeredBy: 'Attivato da:',
      compassTitle: 'Proiezione Compasso 2D Ortogonale',
      compassSub: 'Il raggio dell’alone scala con il dubbio epistemico medio',
      polarTitle: 'Profilo Polare a 6 Assi',
      polarSub: 'Coerenza & Incertezza',
      polarDesc: 'L’anello tratteggiato indica lo zero (0). Il poligono scuro traccia Pᵢ; le fasce esterne mostrano i margini di incertezza ±0.35·Dᵢ.',
      dualStateTitle: 'Coordinate Dual-State (Posizione Pᵢ & Dubbio Epistemico Dᵢ)',
    },
  },
};

export const AXIS_IT: Record<
  AxisName,
  { name: string; negative_pole: string; positive_pole: string; description: string }
> = {
  Sovereignty: {
    name: 'Sovranità',
    negative_pole: 'Autorità Centralizzata',
    positive_pole: 'Autonomia Distribuita',
    description:
      'Il potere decisionale finale: in uno Stato nazionale unitario o nelle comunità locali federate e nelle associazioni volontarie?',
  },
  Economy: {
    name: 'Economia',
    negative_pole: 'Beni Comuni Collettivi',
    positive_pole: 'Mercati Aperti',
    description:
      'Coordinare terra, lavoro e capitale: pubblica pianificazione e proprietà condivisa o privata con prezzi di mercato?',
  },
  Culture: {
    name: 'Cultura',
    negative_pole: 'Tradizione Ereditata',
    positive_pole: 'Pluralismo Emancipatorio',
    description:
      'Le istituzioni preservano norme sociali consolidate e un\'identità condivisa. Ma devono anche dare priorità all’autodeterminazione e ai ruoli fluidi?',
  },
  Progress: {
    name: 'Progresso',
    negative_pole: 'Principio di Precauzione',
    positive_pole: 'Accelerazione Tecnologica',
    description:
      'Di fronte a scienza di frontiera come IA e biotecnologie, conviene rallentare per verificare la sicurezza o accelerare per superare la scarsità?',
  },
  Ecology: {
    name: 'Ecologia',
    negative_pole: 'Utilità Umana',
    positive_pole: 'Limiti Ecologici',
    description:
      'La natura va gestita come risorsa per il benessere umano o trattata come confine vivente che limita la crescita industriale?',
  },
  Justice: {
    name: 'Giustizia',
    negative_pole: 'Deterrenza Retributiva',
    positive_pole: 'Riparazione Riparativa',
    description:
      'Lo scopo della giustizia dopo un danno: pena proporzionale e deterrenza, o forse mediazione, riparazione e rimozione delle cause profonde?',
  },
};

export const RECAL_IT: Record<string, string> = {
  GRAFT_PROP_SOV_01:
    'La Sovranità si ricalibra verso un\'Autorità Centralizzata quando la tutela della proprietà di mercato si appoggia alla polizia statale e agli sgomberi d\'urgenza.',
  GRAFT_PLAN_SOV_02:
    'Ricalibra la sovranità verso un\'autorità centralizzata se la distribuzione egualitaria richiede quote nazionali vincolanti.',
  GRAFT_GEO_ECL_03:
    'Ecologia diventa Utilità Umana quando le soluzioni climatiche si basano su megaprogetti unilaterali di geoingegneria.',
  GRAFT_REST_JUS_04:
    'Giustizia si sposta verso Deterrenza Retributiva. La retorica riparativa ammette la detenzione preventiva a tempo indeterminato.',
  GRAFT_CUL_SOV_05:
    'La tutela culturale richiede a volte l\'assimilazione imposta dallo Stato. Sovranità si sposta verso Autorità Centralizzata.',
  GRAFT_CORP_SOV_06:
    'Sovranità si ricalibra verso Autorità Centralizzata quando i sindacati verticali sostituiscono lo sciopero autonomo con tribunali statali del lavoro.',
  GRAFT_PARTY_CUL_07:
    'Cultura si sposta verso Tradizione Ereditata e Sovranità verso il centro quando le camere organiche corporative sostituiscono il pluralismo dei partiti.',
  GRAFT_MUT_ECON_08:
    'Economia si affina verso la reciprocità mista quando il possesso per uso diretto poggia su consigli arbitrali di quartiere.',
  GRAFT_GEO_TAX_09:
    'Giustizia si avvicina alla Riparazione Riparativa quando la rendita fondiaria georgista finanzia un dividendo civico incondizionato.',
  GRAFT_GESELL_SOV_10:
    'Aumenta il dubbio su Economia quando la moneta a deprezzamento programmato viene imposta fuori da comunità locali volontarie.',
  GRAFT_ECOCOM_PROG_11:
    'Progresso si sposta verso Principio di Precauzione quando i tetti ecologici ai consumi di lusso superano la libera scelta individuale.',
  GRAFT_ECOMOD_SOV_12:
    'Sovranità si sposta leggermente verso il centro quando l\'ecomodernismo nucleare ad alta densità richiede grandi infrastrutture centralizzate.',
  GRAFT_EXC_JUS_13:
    'Giustizia si ricalibra nettamente verso Deterrenza Retributiva quando lo stato d\'eccezione esecutivo scavalca il controllo giudiziario.',
  GRAFT_EXIT_SOV_14:
    'Rafforza l\'Autonomia Distribuita quando il diritto incondizionato di uscita fonda la legittimità politica.',
  GRAFT_EGO_CUL_15:
    'Cultura si sposta verso Pluralismo Emancipatorio quando libere unioni volontarie di individui sostituiscono doveri morali astratti.',
};

export const MODE_IT: Record<TestMode, { description: string; epistemicTarget: string }> = {
  bodhi: {
    description:
      'Albero mirato da 30 nodi: mappa i tuoi assiomi di base e verifica subito le tensioni principali.',
    epistemicTarget: 'Radici fondamentali e primi innesti',
  },
  irminsul: {
    description:
      'Esplorazione bilanciata da 72 nodi che segue le premesse scelte lungo rami tematici approfonditi.',
    epistemicTarget: 'Rami tematici e coerenza',
  },
  yggdrasil: {
    description:
      'Diagnosi completa da 135 nodi con casi limite di terzo livello e innesti retroattivi continui.',
    epistemicTarget: 'Chioma completa e innesti profondi',
  },
};
