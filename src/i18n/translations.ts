import type { AxisName, TestMode } from '@/engine/dag/types';
import type { Locale } from './useLocale';

export function L<T>(locale: Locale, en: T, it: T, pl: T): T {
  return locale === 'it' ? it : locale === 'pl' ? pl : en;
}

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
    footerRight: 'OpenAxes',
    hero: {
      titleStart: 'A better way to map your ',
      titleEm: 'ideas',
      subtitle:
        'Pick the reasoning behind your views across six axes.',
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
        { title: 'Ideology & Heterodox Currents', desc: 'Your primary family across mainstream and niche traditions, from social democracy to mutualism or distributism.' },
        { title: 'Closest States & Systems', desc: 'Compare your vector against 75 real modern and historical political systems with accurate flags and friction notes.' },
        { title: 'Thinker & 5-Seat Cabinet', desc: 'Match with 130 theorists and assemble a 5-ministry cabinet weighted by your confidence.' },
        { title: 'Reading List, Values & Emblems', desc: '30 core values, 8 circular identity emblems, primary texts, and 48 institutional forms of government.' },
        { title: 'Reasoning Tree & Revisions', desc: 'An interactive map of your choices, branches, and 15 coherence checks.' },
        { title: 'Compare & Full Exports', desc: 'Shareable compare links, 3 PNG posters (horizontal, vertical, compact with QR), Markdown, JSON, and PDF.' },
      ],
    },
    preview: {
      titleStart: 'Here is what your ',
      titleEm: 'result',
      exampleTag: 'EXAMPLE PROFILE',
      fit: 'fit',
      desc: 'Strong alignment toward distributed local assemblies, commons-based resource stewardship, and restorative justice, with clear conviction across core axes.',
      bars: [
        { label: 'Sovereignty · Distributed Autonomy', pct: 89 },
        { label: 'Economy · Collective Commons', pct: 87 },
        { label: 'Justice · Restorative Repair', pct: 87 },
      ],
      thinkerTag: 'MOST COMPATIBLE THINKER',
    },
    how: {
      titleStart: 'How OpenAxes ',
      titleEm: 'works',
      subtitle: '',
      steps: [
        { n: '01', t: 'Choose a premise', d: 'Pick the reasoning that best reflects why you hold a view, not just how strongly you agree.' },
        { n: '02', t: 'Grow your branches', d: 'Your answers route you into targeted follow-up dilemmas across six independent axes.' },
        { n: '03', t: 'Inspect tree & result', d: 'Review your reasoning tree, closest thinkers, and exportable poster.' },
      ],
    },
    axesSection: { titleStart: 'The six ', titleEm: 'axes' },
    anchorsSection: { titleStart: 'Theoretical ', titleEm: 'anchors' },
    faqSection: {
      titleStart: 'Frequently asked ',
      titleEm: 'questions',
      subtitle: '',
      items: [
        {
          q: 'Is OpenAxes free and open source?',
          a: 'Yes. OpenAxes is completely free, requires no account or GitHub login, runs with zero ads or tracking, and publishes its source code and datasets openly.',
        },
        {
          q: 'How long does each depth mode take?',
          a: 'Bodhi takes 5–6 minutes with 30 balanced questions (5 per axis). Irminsul takes 12–15 minutes with 72 questions and activates all 15 coherence checks. Yggdrasil is the full 135-question test (~25 minutes).',
        },
        {
          q: 'Why premise choices instead of agree/disagree sliders?',
          a: 'Two people can agree on a statement for opposite reasons. Choosing between explicit lines of reasoning reveals the underlying principle and routes you into the most relevant follow-up branches.',
        },
        {
          q: 'How are revisions and coherence measured?',
          a: 'Each axis starts uncertain and stabilizes as consistent answers accumulate. When a later choice conflicts with an earlier one, OpenAxes logs a revision and updates both position and confidence.',
        },
        {
          q: 'How does it match thinkers, countries, and governments?',
          a: 'Matches use doubt-weighted Euclidean distance against curated 6-axis vectors covering 130 thinkers, 75 modern and historical states, 64 movements, and 48 institutional forms of government.',
        },
        {
          q: 'Is there a right answer or built-in political bias?',
          a: 'No. Every premise represents a coherent philosophical perspective written in neutral terms, and the framework includes traditions across left, right, liberal, traditionalist, and heterodox currents.',
        },
        {
          q: 'Can I pause, resume, or retake the test?',
          a: 'Yes. Progress saves automatically in your browser’s local storage as a checkpoint so you can resume anytime. Starting a new evaluation cleanly replaces the previous session.',
        },
        {
          q: 'How can I share or export my results?',
          a: 'From the Results page you can export a screenshot-style vector PDF report, 3 PNG posters (horizontal, vertical, and dark compact with QR code), Markdown, JSON, or a hash link to compare profiles with a friend.',
        },
        {
          q: 'Is my data sent to any server?',
          a: 'Never. Everything runs directly in your browser memory and local storage. Nothing leaves your device unless you intentionally share an exported file or link.',
        },
        {
          q: 'What else is inside the Archive?',
          a: 'Beyond the main OpenAxes test, the Archive includes OpenValues (36 branching outcomes and 8 emblems) plus 16 standalone tests covering ethics, economics, democracy, Europe, ecology, and political strategy.',
        },
      ],
    },
    depthSection: { titleStart: 'Select ', titleEm: 'depth', nodes: 'questions', begin: 'Begin' },
    evaluate: {
      startTitle: 'Choose test length',
      startSubtitle: 'Pick how deep you want to go.',
      liveTitle: 'Live Progress',
      coherence: 'Coherence',
      doubt: 'uncertainty',
      viewTree: 'View Tree So Far',
      whyMatters: 'Why this question matters',
      hideContext: 'Hide context',
      choosePrompt: 'Choose the reasoning closest to yours:',
      branchesDeeper: 'Branches deeper →',
      confirmBtn: 'Confirm Premise & Continue →',
      stages: { root: 'Core questions', branch: 'Follow-ups', canopy: 'Deep trade-offs' },
      tierLabels: { 1: 'Core Question', 2: 'Follow-Up', 3: 'Deep Trade-Off' },
      queued: 'follow-up queued',
      grafts: 'revisions',
    },
    results: {
      titleStart: 'Your ',
      titleEm: 'Result',
      nodes: 'Questions',
      coherence: 'Coherence',
      grafts: 'Revisions',
      exportJson: 'Export JSON',
      exportReport: 'Export PDF Report',
      exportMarkdown: 'Markdown (.md)',
      newEval: 'New Evaluation',
      exportPng: 'Export PNG Image ↓',
      shareTitle: 'Result Posters',
      shareDesc: '',
      closestTitle: 'Closest Thinkers & Anchors',
      processTag: 'REASONING PROCESS',
      treeTitleStart: 'Your Reasoning ',
      treeTitleEm: 'Tree',
      confirmed: 'Confirmed',
      revisedGraft: 'Revision',
      openTension: 'Open Tension',
      sampleNotice: 'Sample tree — complete a test to map your own path.',
      selectBadge: 'Select any node badge above to inspect the reasoning step, chosen premise, and any retroactive adjustment.',
      chosenPremise: 'Chosen premise:',
      retroactive: 'Retroactive adjustment:',
      clear: 'Clear',
      noGrafts: 'No contradictions detected in this session.',
      triggeredBy: 'Triggered by:',
      compassTitle: 'Political Compass',
      compassSub: 'Halo width reflects how sure the profile is on your answers',
      polarTitle: '6-Axis Radar',
      polarSub: 'Strength & Uncertainty',
      polarDesc: 'Dashed center ring marks neutral (0). Solid pine polygon plots your score; dashed bounds show remaining uncertainty.',
      dualStateTitle: '6 Core Axes',
    },
  },
  it: {
    nav: { axes: 'Assi', tests: 'Archivio', evaluate: 'Valuta', values: 'Valori', atlas: 'Atlante', results: 'Risultati', start: 'INIZIA' },
    footerRight: 'OpenAxes',
    hero: {
      titleStart: 'Un modo migliore per mappare le tue ',
      titleEm: 'idee',
      subtitle:
        'Scegli il ragionamento dietro ogni tua posizione su sei assi.',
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
        { title: 'Ideologia e correnti eterodosse', desc: 'La tua famiglia teorica principale tra correnti classiche e di nicchia, dalla socialdemocrazia al mutualismo o distributismo.' },
        { title: 'Paese e sistemi più affini', desc: 'Confronto con 75 sistemi politici moderni e storici completi di bandiere corrette, allineamenti e punti di attrito.' },
        { title: 'Pensatore e gabinetto ideale', desc: 'Abbinamento con 130 teorici e composizione di un gabinetto da 5 ministeri pesato sulla tua coerenza.' },
        { title: 'Testi, valori ed emblemi', desc: '30 valori fondamentali, 8 emblemi circolari, letture di riferimento e 48 forme di governo.' },
        { title: 'Albero e innesti di revisione', desc: 'Una mappa interattiva degli assiomi, dei rami e dei 15 innesti retroattivi attivati dalle tensioni interne.' },
        { title: 'Confronto ed export completi', desc: 'Link di confronto, 3 poster PNG (orizzontale, verticale e compatto con QR), Markdown, JSON e PDF vettoriale.' },
      ],
    },
    preview: {
      titleStart: 'Ecco come appare il tuo ',
      titleEm: 'risultato',
      exampleTag: 'PROFILO DI ESEMPIO',
      fit: 'affinità',
      desc: 'Forte orientamento verso assemblee locali distribuite, gestione comune delle risorse e giustizia riparativa, con alta coerenza sugli assi principali.',
      bars: [
        { label: 'Sovranità · Autonomia Distribuita', pct: 89 },
        { label: 'Economia · Beni Comuni', pct: 87 },
        { label: 'Giustizia · Riparazione', pct: 87 },
      ],
      thinkerTag: 'PENSATORE PIÙ COMPATIBILE',
    },
    how: {
      titleStart: 'Come funziona ',
      titleEm: 'OpenAxes',
      subtitle: '',
      steps: [
        { n: '01', t: 'Scegli una premessa', d: 'Seleziona il ragionamento che spiega davvero perché sostieni una posizione, non solo quanto sei d’accordo.' },
        { n: '02', t: 'Fai crescere i rami', d: 'Le tue risposte ti guidano verso dilemmi mirati lungo sei assi indipendenti.' },
        { n: '03', t: 'Esplora albero e risultato', d: 'Esplora l’albero delle scelte, i pensatori affini e il poster esportabile.' },
      ],
    },
    axesSection: { titleStart: 'I sei ', titleEm: 'assi' },
    anchorsSection: { titleStart: 'Ancore ', titleEm: 'teoriche' },
    faqSection: {
      titleStart: 'Domande ',
      titleEm: 'frequenti',
      subtitle: '',
      items: [
        {
          q: 'Il test è gratuito e open source?',
          a: 'Sì. OpenAxes è completamente gratuito, funziona senza account né login GitHub, non ha pubblicità o tracciamento e pubblica codice e dataset in modo aperto.',
        },
        {
          q: 'Quanto tempo richiede ogni modalità?',
          a: 'Bodhi richiede 5–6 minuti con 30 domande bilanciate (5 per asse). Irminsul circa 12–15 minuti con 72 domande e attiva tutti i 15 controlli di coerenza. Yggdrasil è il test completo da 135 domande (~25 minuti).',
        },
        {
          q: 'Perché scelte tra premesse invece degli slider?',
          a: 'Due persone possono concordare sulla stessa frase per motivi opposti. Scegliere tra ragionamenti espliciti rivela il principio alla base della risposta e apre i rami successivi più pertinenti.',
        },
        {
          q: 'Come vengono misurate revisioni e coerenza?',
          a: 'Ogni asse parte incerto e si stabilizza man mano che rispondi in modo coerente. Se una scelta successiva contrasta con una precedente, OpenAxes registra una revisione e aggiorna posizione e affidabilità.',
        },
        {
          q: 'Come vengono abbinati pensatori, paesi e forme di governo?',
          a: 'Con distanza euclidea pesata sul dubbio rispetto a vettori calibrati sui 6 assi per 130 pensatori, 75 Stati moderni e storici, 64 movimenti e 48 forme di governo.',
        },
        {
          q: 'Esiste una risposta giusta o un orientamento integrato?',
          a: 'No. Ogni premessa esprime un argomento filosofico coerente in tono neutrale, coprendo tradizioni di sinistra, destra, liberali, tradizionaliste ed eterodosse.',
        },
        {
          q: 'Posso interrompere, riprendere o rifare il test?',
          a: 'Sì. L’avanzamento viene salvato automaticamente nel browser come checkpoint per riprendere in qualsiasi momento. Avviare un nuovo test sostituisce in modo pulito la sessione precedente.',
        },
        {
          q: 'Come posso condividere o esportare i risultati?',
          a: 'Dalla pagina Risultati puoi esportare il report PDF vettoriale in stile dossier, 3 poster PNG (orizzontale, verticale e compatto scuro con QR), Markdown, JSON o un link di confronto con un amico.',
        },
        {
          q: 'I miei dati vengono inviati a un server?',
          a: 'Mai. Tutto gira localmente nella memoria e nel localStorage del browser. Nessun dato lascia il tuo dispositivo a meno che tu non scelga di condividere un file o un link.',
        },
        {
          q: 'Oltre al test principale, cosa c’è nell’Archivio?',
          a: 'L’Archivio raccoglie OpenValues (36 esiti ramificati e 8 emblemi) più 16 test indipendenti su etica, economia, democrazia, Europa, ecologia e strategia politica.',
        },
      ],
    },
    depthSection: { titleStart: 'Scegli la ', titleEm: 'profondità', nodes: 'domande', begin: 'Inizia' },
    evaluate: {
      startTitle: 'Scegli la durata',
      startSubtitle: 'Scegli quanto approfondire.',
      liveTitle: 'Avanzamento',
      coherence: 'Coerenza',
      doubt: 'incertezza',
      viewTree: 'Vedi albero finora',
      whyMatters: 'Perché questa domanda conta',
      hideContext: 'Nascondi contesto',
      choosePrompt: 'Scegli il ragionamento più vicino al tuo:',
      branchesDeeper: 'Ramifica oltre →',
      confirmBtn: 'Conferma premessa e continua →',
      stages: { root: 'Domande base', branch: 'Approfondimenti', canopy: 'Casi limite' },
      tierLabels: { 1: 'Domanda base', 2: 'Approfondimento', 3: 'Caso limite' },
      queued: 'in coda',
      grafts: 'revisioni',
    },
    results: {
      titleStart: 'Il tuo ',
      titleEm: 'Risultato',
      nodes: 'Domande',
      coherence: 'Coerenza',
      grafts: 'Revisioni',
      exportJson: 'Esporta JSON',
      exportReport: 'Esporta Report PDF',
      exportMarkdown: 'Markdown (.md)',
      newEval: 'Nuova valutazione',
      exportPng: 'Esporta Immagine PNG ↓',
      shareTitle: 'Poster Risultato',
      shareDesc: '',
      closestTitle: 'Pensatori & Ancore più vicini',
      processTag: 'PROCESSO DI RAGIONAMENTO',
      treeTitleStart: 'Il tuo Albero del ',
      treeTitleEm: 'Ragionamento',
      confirmed: 'Confermato',
      revisedGraft: 'Revisione',
      openTension: 'Tensione aperta',
      sampleNotice: 'Albero di esempio — completa un test per mappare il tuo percorso.',
      selectBadge: 'Seleziona un nodo qui sopra per ispezionare il passaggio, la premessa scelta ed eventuali aggiustamenti.',
      chosenPremise: 'Premessa scelta:',
      retroactive: 'Aggiustamento retroattivo:',
      clear: 'Chiudi',
      noGrafts: 'Nessuna contraddizione rilevata in questa sessione.',
      triggeredBy: 'Attivato da:',
      compassTitle: 'Bussola Politica',
      compassSub: 'L’alone indica quanto sono stabili le tue risposte',
      polarTitle: 'Grafico Radar a 6 Assi',
      polarSub: 'Intensità e Incertezza',
      polarDesc: 'L’anello tratteggiato indica lo zero (0). Il poligono scuro mostra il tuo profilo; le fasce tratteggiate il margine di incertezza.',
      dualStateTitle: 'I 6 Assi',
    },
  },
  pl: {
    nav: { axes: 'Osie', tests: 'Archiwum', evaluate: 'Ocena', values: 'Wartości', atlas: 'Atlas', results: 'Wyniki', start: 'START' },
    footerRight: 'OpenAxes',
    hero: {
      titleStart: 'Lepszy sposób na mapowanie Twoich ',
      titleEm: 'idei',
      subtitle: 'Wybierz uzasadnienie stojące za Twoimi poglądami na sześciu osiach.',
      startBtn: 'Rozpocznij OpenAxes →',
      axesBtn: 'Otwórz Archiwum',
      resumeBtn: 'Kontynuuj przerwany test',
      resumeBanner: 'Znaleziono zapisany postęp',
    },
    portrait: {
      titleStart: 'Pełny obraz Twoich ',
      titleEm: 'przekonań',
      subtitle:
        'Więcej niż podział lewica-prawica: zobacz, jak rozgałęzia się Twoje myślenie, gdzie pojawiają się napięcia i którzy myśliciele podzielają Twoje założenia.',
      features: [
        { title: 'Ideologia i nurty heterodoksyjne', desc: 'Twoja główna rodzina ideowa wśród nurtów klasycznych i niszowych — od socjaldemokracji po mutualizm i dystrybucjonizm.' },
        { title: 'Najbliższe państwa i ustroje', desc: 'Porównanie z 75 współczesnymi i historycznymi systemami politycznymi z flagami i punktami tarcia.' },
        { title: 'Myśliciel i gabinet 5 ministerstw', desc: 'Dopasowanie do 130 teoretyków i skład gabinetu ważony Twoją spójnością.' },
        { title: 'Lektury, wartości i emblematy', desc: '30 wartości kluczowych, 8 emblematów tożsamości, teksty źródłowe i 48 form ustrojowych.' },
        { title: 'Drzewo rozumowania i rewizje', desc: 'Interaktywna mapa wyborów, gałęzi i 15 kontroli spójności.' },
        { title: 'Porównanie i pełny eksport', desc: 'Linki porównawcze, 3 plakaty PNG (poziomy, pionowy, kompaktowy z QR), Markdown, JSON i PDF.' },
      ],
    },
    preview: {
      titleStart: 'Tak wygląda Twój ',
      titleEm: 'wynik',
      exampleTag: 'PRZYKŁADOWY PROFIL',
      fit: 'zgodność',
      desc: 'Silne nastawienie na lokalne zgromadzenia, wspólne zarządzanie zasobami i sprawiedliwość naprawczą przy wysokiej spójności.',
      bars: [
        { label: 'Suwerenność · Rozproszona autonomia', pct: 89 },
        { label: 'Gospodarka · Dobra wspólne', pct: 87 },
        { label: 'Sprawiedliwość · Naprawa', pct: 87 },
      ],
      thinkerTag: 'NAJBLIŻSZY MYŚLICIEL',
    },
    how: {
      titleStart: 'Jak działa ',
      titleEm: 'OpenAxes',
      subtitle: '',
      steps: [
        { n: '01', t: 'Wybierz przesłankę', d: 'Wskaż argument, który najlepiej wyjaśnia, dlaczego popierasz dane stanowisko.' },
        { n: '02', t: 'Rozwijaj gałęzie', d: 'Twoje odpowiedzi kierują Cię do trafnych dylematów uzupełniających na sześciu osiach.' },
        { n: '03', t: 'Sprawdź drzewo i wynik', d: 'Przejrzyj drzewo wyborów, najbliższych myślicieli i eksportowalny plakat.' },
      ],
    },
    axesSection: { titleStart: 'Sześć ', titleEm: 'osi' },
    anchorsSection: { titleStart: 'Kotwice ', titleEm: 'teoretyczne' },
    faqSection: {
      titleStart: 'Często zadawane ',
      titleEm: 'pytania',
      subtitle: '',
      items: [
        {
          q: 'Czy OpenAxes jest darmowy i open source?',
          a: 'Tak. OpenAxes jest w pełni darmowy, nie wymaga konta ani reklam i udostępnia kod źródłowy oraz zbiory danych otwarcie.',
        },
        {
          q: 'Ile trwa każdy tryb długości?',
          a: 'Bodhi zajmuje 5–6 minut (30 pytań, po 5 na oś). Irminsul to ok. 12–15 minut (72 pytania i wszystkie 15 kontroli spójności). Yggdrasil to pełny test 135 pytań (~25 minut).',
        },
        {
          q: 'Dlaczego wybory przesłanek zamiast suwaków zgadzam się / nie zgadzam?',
          a: 'Dwie osoby mogą zgodzić się z tym samym zdaniem z przeciwnych powodów. Wybór jawnej argumentacji ujawnia zasadę i prowadzi do trafniejszych pytań.',
        },
        {
          q: 'Jak mierzone są rewizje i spójność?',
          a: 'Każda oś zaczyna się od niepewności i stabilizuje wraz ze spójnymi odpowiedziami. Gdy późniejszy wybór koliduje z wcześniejszym, OpenAxes odnotowuje rewizję i aktualizuje pozycję oraz pewność.',
        },
        {
          q: 'Jak dopasowywani są myśliciele, państwa i ustroje?',
          a: 'Dopasowanie wykorzystuje odległość euklidesową ważoną pewnością względem wektorów 6 osi dla 130 myślicieli, 75 państw, 64 ruchów i 48 form ustroju.',
        },
        {
          q: 'Czy istnieje poprawna odpowiedź lub wbudowane skrzywienie?',
          a: 'Nie. Każda przesłanka opisuje spójny punkt widzenia neutralnym językiem i obejmuje nurty lewicowe, prawicowe, liberalne, tradycjonalistyczne i heterodoksyjne.',
        },
        {
          q: 'Czy mogę przerwać, wznowić lub powtórzyć test?',
          a: 'Tak. Postęp zapisuje się automatycznie w pamięci przeglądarki, dzięki czemu możesz wrócić w dowolnym momencie.',
        },
        {
          q: 'Jak mogę udostępnić lub wyeksportować wyniki?',
          a: 'Na stronie Wyniki możesz pobrać raport PDF, 3 plakaty PNG (poziomy, pionowy i ciemny kompaktowy z kodem QR), Markdown, JSON lub link porównawczy.',
        },
        {
          q: 'Czy moje dane są wysyłane na serwer?',
          a: 'Nigdy. Wszystko działa wyłącznie lokalnie w przeglądarce. Żadne dane nie opuszczają urządzenia bez Twojej decyzji.',
        },
        {
          q: 'Co jeszcze znajduje się w Archiwum?',
          a: 'Oprócz głównego testu OpenAxes znajdziesz OpenValues (36 wyników i 8 emblematów) oraz 16 niezależnych testów z etyki, ekonomii, demokracji, Europy, ekologii i strategii politycznej.',
        },
      ],
    },
    depthSection: { titleStart: 'Wybierz ', titleEm: 'głębokość', nodes: 'pytań', begin: 'Start' },
    evaluate: {
      startTitle: 'Wybierz długość testu',
      startSubtitle: 'Zdecyduj, jak głęboko chcesz przejść.',
      liveTitle: 'Postęp',
      coherence: 'Spójność',
      doubt: 'niepewność',
      viewTree: 'Zobacz dotychczasowe drzewo',
      whyMatters: 'Dlaczego to pytanie jest ważne',
      hideContext: 'Ukryj kontekst',
      choosePrompt: 'Wybierz rozumowanie najbliższe Twojemu:',
      branchesDeeper: 'Rozgałęzia głębiej →',
      confirmBtn: 'Potwierdź przesłankę i kontynuuj →',
      stages: { root: 'Pytania bazowe', branch: 'Uzupełniające', canopy: 'Trudne kompromisy' },
      tierLabels: { 1: 'Pytanie bazowe', 2: 'Pytanie uzupełniające', 3: 'Trudny kompromis' },
      queued: 'w kolejce',
      grafts: 'rewizje',
    },
    results: {
      titleStart: 'Twój ',
      titleEm: 'Wynik',
      nodes: 'Pytania',
      coherence: 'Spójność',
      grafts: 'Rewizje',
      exportJson: 'Eksportuj JSON',
      exportReport: 'Eksportuj raport PDF',
      exportMarkdown: 'Markdown (.md)',
      newEval: 'Nowa ocena',
      exportPng: 'Eksportuj obraz PNG ↓',
      shareTitle: 'Plakaty wyników',
      shareDesc: '',
      closestTitle: 'Najbliżsi myśliciele i kotwice',
      processTag: 'PROCES ROZUMOWANIA',
      treeTitleStart: 'Twoje drzewo ',
      treeTitleEm: 'rozumowania',
      confirmed: 'Potwierdzone',
      revisedGraft: 'Rewizja',
      openTension: 'Otwarte napięcie',
      sampleNotice: 'Przykładowe drzewo — ukończ test, aby zobaczyć własną ścieżkę.',
      selectBadge: 'Kliknij dowolny węzeł powyżej, aby sprawdzić pytanie, wybraną przesłankę i ewentualną korektę.',
      chosenPremise: 'Wybrana przesłanka:',
      retroactive: 'Korekta wsteczna:',
      clear: 'Zamknij',
      noGrafts: 'W tej sesji nie wykryto sprzeczności.',
      triggeredBy: 'Wywołane przez:',
      compassTitle: 'Kompas polityczny',
      compassSub: 'Szerokość poświaty pokazuje pewność profilu na podstawie odpowiedzi',
      polarTitle: 'Radar 6 osi',
      polarSub: 'Siła i niepewność',
      polarDesc: 'Przerywany okrąg oznacza neutralne zero (0). Wypełniony wielokąt pokazuje wynik.',
      dualStateTitle: '6 głównych osi',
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
    positive_pole: 'Giustizia Riparativa',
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
    description: '30 domande bilanciate su tutti e sei gli assi.',
    epistemicTarget: 'Posizioni base e primi controlli',
  },
  irminsul: {
    description: '72 domande con approfondimenti mirati e controlli di coerenza.',
    epistemicTarget: 'Approfondimenti e coerenza',
  },
  yggdrasil: {
    description: '135 domande su casi limite e tradizioni eterodosse.',
    epistemicTarget: 'Profondità completa e casi limite',
  },
};

export const AXIS_PL: Record<
  AxisName,
  { name: string; negative_pole: string; positive_pole: string; description: string }
> = {
  Sovereignty: {
    name: 'Suwerenność',
    negative_pole: 'Władza Centralna',
    positive_pole: 'Rozproszona Autonomia',
    description:
      'Gdzie powinna spoczywać ostateczna władza decyzyjna: w jednolitym państwie narodowym czy w sfederowanych wspólnotach lokalnych?',
  },
  Economy: {
    name: 'Gospodarka',
    negative_pole: 'Dobra Wspólne',
    positive_pole: 'Otwarte Rynki',
    description:
      'Jak koordynować ziemię, pracę i kapitał: poprzez planowanie publiczne i współwłasność czy własność prywatną i rynek?',
  },
  Culture: {
    name: 'Kultura',
    negative_pole: 'Tradycja Dziedziczona',
    positive_pole: 'Pluralizm Emancypacyjny',
    description:
      'Czy instytucje powinny chronić utrwalone normy społeczne i wspólną tożsamość, czy raczej stawiać na samostanowienie i różnorodność?',
  },
  Progress: {
    name: 'Postęp',
    negative_pole: 'Zasada Ostrożności',
    positive_pole: 'Akceleracja Technologiczna',
    description:
      'Wobec rozwoju AI i biotechnologii lepiej spowolnić dla bezpieczeństwa czy przyspieszać, by pokonywać niedobory?',
  },
  Ecology: {
    name: 'Ekologia',
    negative_pole: 'Użyteczność Człowieka',
    positive_pole: 'Granice Ekologiczne',
    description:
      'Czy przyrodę należy traktować jako zasób dla dobrobytu człowieka, czy jako żywą granicę dla wzrostu przemysłowego?',
  },
  Justice: {
    name: 'Sprawiedliwość',
    negative_pole: 'Odstraszanie Karne',
    positive_pole: 'Sprawiedliwość Naprawcza',
    description:
      'Jaki jest cel wymiaru sprawiedliwości po wyrządzeniu krzywdy: proporcjonalna kara i odstraszanie czy mediacja i naprawa?',
  },
};

export const RECAL_PL: Record<string, string> = {
  GRAFT_PROP_SOV_01:
    'Suwerenność przesuwa się w stronę Władzy Centralnej, gdy ochrona własności rynkowej opiera się na policji państwowej i przymusowych eksmisjach.',
  GRAFT_PLAN_SOV_02:
    'Przesuwa Suwerenność w stronę Władzy Centralnej, gdy egalitarna dystrybucja wymaga wiążących limitów krajowych.',
  GRAFT_GEO_ECL_03:
    'Ekologia przesuwa się w stronę Użyteczności Człowieka, gdy rozwiązania klimatyczne opierają się na jednostronnej geoinżynierii.',
  GRAFT_REST_JUS_04:
    'Sprawiedliwość przesuwa się w stronę Odstraszania Karnego, gdy retoryka naprawcza dopuszcza bezterminowy areszt prewencyjny.',
  GRAFT_CUL_SOV_05:
    'Ochrona kultury wymaga czasem asymilacji narzucanej przez państwo. Suwerenność przesuwa się w stronę Władzy Centralnej.',
  GRAFT_CORP_SOV_06:
    'Suwerenność przesuwa się w stronę Władzy Centralnej, gdy pionowe syndykaty zastępują niezależny strajk państwowymi sądami pracy.',
  GRAFT_PARTY_CUL_07:
    'Kultura przesuwa się w stronę Tradycji, a Suwerenność ku centrum, gdy izby korporacyjne zastępują pluralizm partyjny.',
  GRAFT_MUT_ECON_08:
    'Gospodarka koryguje się ku mieszanej wzajemności, gdy posiadanie oparte na użytkowaniu wspierają lokalne rady arbitrażowe.',
  GRAFT_GEO_TAX_09:
    'Sprawiedliwość zbliża się do Naprawczej, gdy georgistowska renta gruntowa finansuje bezwarunkową dywidendę obywatelską.',
  GRAFT_GESELL_SOV_10:
    'Zwiększa niepewność na osi Gospodarka, gdy pieniądz tracący wartość jest narzucany poza dobrowolnymi wspólnotami.',
  GRAFT_ECOCOM_PROG_11:
    'Postęp przesuwa się w stronę Zasady Ostrożności, gdy limity ekologiczne na konsumpcję luksusową ograniczają wybór jednostki.',
  GRAFT_ECOMOD_SOV_12:
    'Suwerenność przesuwa się lekko ku centrum, gdy jądrowy ekomodernizm wymaga scentralizowanej infrastruktury.',
  GRAFT_EXC_JUS_13:
    'Sprawiedliwość mocno przesuwa się w stronę Odstraszania Karnego, gdy stan wyjątkowy omija kontrolę sądową.',
  GRAFT_EXIT_SOV_14:
    'Wzmacnia Rozproszoną Autonomię, gdy bezwarunkowe prawo wyjścia stanowi podstawę legitymacji politycznej.',
  GRAFT_EGO_CUL_15:
    'Kultura przesuwa się w stronę Pluralizmu Emancypacyjnego, gdy dobrowolne związki jednostek zastępują abstrakcyjne obowiązki moralne.',
};

export const MODE_PL: Record<TestMode, { description: string; epistemicTarget: string }> = {
  bodhi: {
    description: '30 zrównoważonych pytań obejmujących wszystkie sześć osi.',
    epistemicTarget: 'Podstawowe pozycje i pierwsze sprawdzenia',
  },
  irminsul: {
    description: '72 pytania z trafnymi rozwinięciami i kontrolami spójności.',
    epistemicTarget: 'Rozwinięcia i spójność',
  },
  yggdrasil: {
    description: '135 pytań obejmujących przypadki graniczne i nurty niszowe.',
    epistemicTarget: 'Pełna głębokość i przypadki graniczne',
  },
};

export function getAxisCopy(locale: Locale, axis: AxisName) {
  if (locale === 'it') return AXIS_IT[axis];
  if (locale === 'pl') return AXIS_PL[axis];
  return null;
}

export function getRecalCopy(locale: Locale, ruleId: string, fallbackEn: string): string {
  if (locale === 'it') return RECAL_IT[ruleId] ?? fallbackEn;
  if (locale === 'pl') return RECAL_PL[ruleId] ?? fallbackEn;
  return fallbackEn;
}

export function getModeCopy(locale: Locale, mode: TestMode) {
  if (locale === 'it') return MODE_IT[mode];
  if (locale === 'pl') return MODE_PL[mode];
  return null;
}
