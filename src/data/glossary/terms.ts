/**
 * @fileoverview Bilingual Plain-Language Political Glossary
 *
 * Keeps technical political, economic, and philosophical terms approachable
 * for everyday readers. Used by `GlossaryText` inside `/evaluate` and `/play`
 * to underline terms with a subtle dotted line and open a 1-sentence
 * plain-language explanation on click/tap.
 */

import type { AxisName } from '@/engine/dag/types';
import type { Locale } from '@/i18n/useLocale';

export interface GlossaryEntry {
  id: string;
  term_en: string;
  term_it: string;
  patterns_en: string[];
  patterns_it: string[];
  plain_en: string;
  plain_it: string;
  byAxis?: Partial<Record<AxisName, { en: string; it: string }>>;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'federalism',
    term_en: 'Federalism',
    term_it: 'Federalismo',
    patterns_en: ['federalism', 'federal'],
    patterns_it: ['federalismo', 'federale', 'federali'],
    plain_en: 'Power is shared between a national government and autonomous regions or states, each with its own protected rules.',
    plain_it: 'Il potere è diviso tra uno Stato centrale e regioni o Stati autonomi, ciascuno con regole proprie garantite.',
    byAxis: {
      Sovereignty: {
        en: 'Political power is shared between a national union and autonomous regions or states, each with protected self-rule.',
        it: 'Il potere politico è diviso tra un’unione nazionale e regioni o Stati autonomi con competenze garantite.',
      },
      Economy: {
        en: 'Economic rules and budgets are distributed across local markets, guilds, and regional enterprises instead of one central ministry.',
        it: 'Le scelte economiche e fiscali restano distribuite tra mercati locali, territori e imprese regionali anziché in un solo ministero.',
      },
      Ecology: {
        en: 'Environmental decisions follow natural regions and watersheds rather than uniform national decrees.',
        it: 'La gestione ambientale segue territori e bacini naturali anziché un unico decreto centrale uniforme.',
      },
    },
  },
  {
    id: 'confederalism',
    term_en: 'Confederalism',
    term_it: 'Confederalismo',
    patterns_en: ['confederalism', 'confederation', 'confederated', 'confederal'],
    patterns_it: ['confederalismo', 'confederazione', 'confederate', 'confederati'],
    plain_en: 'Independent towns or regions voluntarily team up for shared tasks while keeping the final say locally.',
    plain_it: 'Città o regioni indipendenti collaborano su temi comuni, ma tengono l’ultima parola a livello locale.',
  },
  {
    id: 'subsidiarity',
    term_en: 'Subsidiarity',
    term_it: 'Sussidiarietà',
    patterns_en: ['subsidiarity'],
    patterns_it: ['sussidiarietà'],
    plain_en: 'Problems should be solved at the smallest, closest level possible (family, town) before moving up to the state.',
    plain_it: 'Le decisioni vanno prese al livello più vicino ai cittadini (famiglia, comune) prima di salire allo Stato.',
    byAxis: {
      Sovereignty: {
        en: 'Political authority belongs first to families, neighborhoods, and towns; higher tiers act only when local capacity falls short.',
        it: 'L’autorità politica parte da famiglie, quartieri e comuni; i livelli superiori intervengono solo quando necessario.',
      },
      Economy: {
        en: 'Production, credit, and ownership stay close to local households and small firms instead of distant conglomerates.',
        it: 'Produzione, credito e proprietà restano vicini a famiglie e piccole imprese invece che a grandi concentrazioni lontane.',
      },
      Ecology: {
        en: 'Local communities steward nearby ecosystems first, escalating only cross-border problems to wider agreements.',
        it: 'Le comunità locali curano per prime il proprio territorio, salendo di scala solo per problemi condivisi oltre confine.',
      },
    },
  },
  {
    id: 'mutualism',
    term_en: 'Mutualism',
    term_it: 'Mutualismo',
    patterns_en: ['mutualism', 'mutualist', 'mutual credit'],
    patterns_it: ['mutualismo', 'mutualista', 'mutualistiche', 'credito mutualistico', 'casse mutue'],
    plain_en: 'A market of independent workers and co-ops without absentee landlords or interest-charging banks.',
    plain_it: 'Un’economia di lavoratori autonomi e cooperative, senza rendite assenteiste né banche basate sull’interesse.',
    byAxis: {
      Economy: {
        en: 'A competitive market of independent producers, cooperatives, and zero-interest mutual credit without absentee rent.',
        it: 'In economia: un mercato di produttori indipendenti, cooperative e credito mutuo senza rendite assenteiste né monopoli.',
      },
      Sovereignty: {
        en: 'Voluntary federated compacts and mutual-aid agreements between local communities without central coercion.',
        it: 'Nella politica e governance: patti federali volontari e accordi di mutuo aiuto tra comunità locali senza imposizione centrale.',
      },
      Ecology: {
        en: 'Reciprocal local stewardship where communities share and maintain natural resources equitably.',
        it: 'In ecologia: cura reciproca del territorio in cui le comunità condividono e tutelano insieme le risorse naturali.',
      },
      Justice: {
        en: 'Community-based mediation and mutual accountability instead of relying solely on state policing.',
        it: 'Nella giustizia: mediazione diretta e responsabilità reciproca nella comunità invece del solo apparato statale.',
      },
    },
  },
  {
    id: 'distributism',
    term_en: 'Distributism',
    term_it: 'Distributismo',
    patterns_en: ['distributism', 'distributist'],
    patterns_it: ['distributismo', 'distributista'],
    plain_en: 'Property and small businesses should be spread across as many families as possible instead of giant corporations or the state.',
    plain_it: 'Case, terreni e piccole imprese dovrebbero essere diffusi tra più famiglie possibili, evitando sia i monopoli privati sia lo Stato padrone.',
  },
  {
    id: 'georgism',
    term_en: 'Georgism',
    term_it: 'Georgismo',
    patterns_en: ['georgism', 'georgist', 'land-value tax', 'land value tax'],
    patterns_it: ['georgismo', 'georgista', 'rendita fondiaria'],
    plain_en: 'Keep what you earn from work, but heavily tax the rising value of bare land created by society and public transit.',
    plain_it: 'Tieni ciò che guadagni lavorando, ma tassa il valore dei terreni che sale grazie a strade, metro e servizi della comunità.',
  },
  {
    id: 'freiwirtschaft',
    term_en: 'Freiwirtschaft',
    term_it: 'Freiwirtschaft',
    patterns_en: ['freiwirtschaft', 'gesell'],
    patterns_it: ['freiwirtschaft', 'gesell'],
    plain_en: 'Silvio Gesell’s idea of money that slightly loses value if hoarded, pushing cash back into real jobs and trade.',
    plain_it: 'Idea di Silvio Gesell: il denaro fermo si deprezza leggermente, spingendo a usarlo subito nell’economia reale invece di accumularlo.',
  },
  {
    id: 'demurrage',
    term_en: 'Demurrage currency',
    term_it: 'Moneta a deprezzamento',
    patterns_en: ['demurrage'],
    patterns_it: ['demurrage', 'deprezzamento'],
    plain_en: 'A small holding fee on idle cash so people spend or lend money rather than sitting on it.',
    plain_it: 'Una piccola tassa su chi tiene soldi fermi troppo a lungo, per far circolare la moneta più velocemente.',
  },
  {
    id: 'vertical_syndicates',
    term_en: 'Vertical syndicates',
    term_it: 'Sindacati verticali',
    patterns_en: ['vertical syndicates', 'national-syndicalism', 'national-syndicalist'],
    patterns_it: ['sindacati verticali', 'nazional-sindacalismo', 'nazional-sindacalista'],
    plain_en: 'One single organization per industry uniting both bosses and workers under national goals instead of separate unions.',
    plain_it: 'Un unico organismo per settore produttivo che riunisce imprenditori e lavoratori per interessi nazionali comuni.',
  },
  {
    id: 'corporatism',
    term_en: 'Corporatism',
    term_it: 'Corporativismo',
    patterns_en: ['corporatism', 'corporatist', 'corporate chambers'],
    patterns_it: ['corporativismo', 'corporativo', 'corporative', 'camere organiche'],
    plain_en: 'Organizing society and politics through chambers of professions, guilds, and industries rather than competing parties.',
    plain_it: 'Organizzare la politica per categorie di mestiere e settori produttivi anziché solo per partiti.',
  },
  {
    id: 'ordoliberalism',
    term_en: 'Ordoliberalism',
    term_it: 'Ordoliberalismo',
    patterns_en: ['ordoliberalism', 'ordoliberal'],
    patterns_it: ['ordoliberalismo', 'ordoliberale'],
    plain_en: 'A free market kept fair by strong, strict constitutional rules against monopolies, inflation, and reckless debt.',
    plain_it: 'Un mercato libero tenuto equo da regole costituzionali severe contro monopoli, inflazione e debito eccessivo.',
  },
  {
    id: 'sortition',
    term_en: 'Sortition',
    term_it: 'Sorteggio civico',
    patterns_en: ['sortition', 'chosen by lottery', 'citizen assemblies'],
    patterns_it: ['sorteggio', 'sorteggiati', 'sorteggiato', 'assemblee estratte'],
    plain_en: 'Picking representatives at random like a jury so ordinary people govern instead of career politicians.',
    plain_it: 'Scegliere i rappresentanti a caso come in una giuria, così decidono cittadini comuni e non politici di mestiere.',
  },
  {
    id: 'imperative_mandate',
    term_en: 'Imperative mandate',
    term_it: 'Mandato imperativo',
    patterns_en: ['imperative mandate'],
    patterns_it: ['mandato imperativo'],
    plain_en: 'Delegates must vote strictly as their voters instructed and can be fired immediately if they break their promise.',
    plain_it: 'I delegati devono votare come stabilito da chi li ha eletti e possono essere revocati subito se tradiscono l’accordo.',
  },
  {
    id: 'liquid_democracy',
    term_en: 'Liquid democracy',
    term_it: 'Democrazia liquida',
    patterns_en: ['liquid democracy', 'liquid proxy'],
    patterns_it: ['democrazia liquida', 'delegare il voto'],
    plain_en: 'Vote directly on issues you care about, or pass your vote to a trusted expert on specific topics—and take it back anytime.',
    plain_it: 'Voti direttamente sui temi che conosci o affidi il voto a una persona fidata solo per un argomento, revocandolo quando vuoi.',
  },
  {
    id: 'state_of_exception',
    term_en: 'State of exception',
    term_it: 'Stato d’eccezione',
    patterns_en: ['state of exception', 'bypass courts'],
    patterns_it: ['stato d’eccezione', 'stato d\'eccezione', 'scavalcare i tribunali'],
    plain_en: 'When a government temporarily suspends normal laws and court checks during a severe crisis.',
    plain_it: 'Quando un governo sospende temporaneamente leggi e controlli ordinari per affrontare una crisi grave.',
  },
  {
    id: 'geoengineering',
    term_en: 'Geoengineering',
    term_it: 'Geoingegneria',
    patterns_en: ['geoengineering'],
    patterns_it: ['geoingegneria'],
    plain_en: 'Large-scale tech projects to cool the planet directly (like reflecting sunlight), instead of only cutting emissions.',
    plain_it: 'Grandi interventi tecnologici per raffreddare direttamente il clima (es. riflettere parte della luce solare).',
  },
  {
    id: 'degrowth',
    term_en: 'Degrowth',
    term_it: 'Decrescita',
    patterns_en: ['degrowth'],
    patterns_it: ['decrescita'],
    plain_en: 'Intentionally shrinking excess consumption and industrial output so society stays within nature’s limits.',
    plain_it: 'Ridurre volontariamente consumi eccessivi e produzione materiale per rientrare nei limiti del pianeta.',
  },
  {
    id: 'ecomodernism',
    term_en: 'Ecomodernism',
    term_it: 'Ecomodernismo',
    patterns_en: ['ecomodernism', 'ecomodernist'],
    patterns_it: ['ecomodernismo', 'ecomodernista'],
    plain_en: 'Using advanced clean tech (nuclear, dense cities, lab food) to grow prosperity while leaving more land wild.',
    plain_it: 'Usare alta tecnologia pulita (nucleare, città dense) per mantenere il benessere lasciando più spazio libero alla natura.',
  },
  {
    id: 'social_ecology',
    term_en: 'Social ecology',
    term_it: 'Ecologia sociale',
    patterns_en: ['social ecology'],
    patterns_it: ['ecologia sociale'],
    plain_en: 'The idea that ecological damage stems from social domination and is healed through cooperative local democracy.',
    plain_it: 'L’idea che la crisi ecologica nasca dai rapporti di dominio umano e si risolva con comunità locali cooperative.',
  },
  {
    id: 'bioregional',
    term_en: 'Bioregionalism',
    term_it: 'Bioregionalismo',
    patterns_en: ['bioregional', 'watersheds'],
    patterns_it: ['bioregionale', 'bioregionali', 'bacini idrografici'],
    plain_en: 'Drawing political borders around natural landscapes like rivers and valleys rather than old lines on a map.',
    plain_it: 'Organizzare le comunità seguendo fiumi, valli ed ecosistemi naturali anziché confini politici tradizionali.',
  },
  {
    id: 'restorative_justice',
    term_en: 'Restorative justice',
    term_it: 'Giustizia riparativa',
    patterns_en: ['restorative justice', 'restorative mediation'],
    patterns_it: ['giustizia riparativa', 'mediazione riparativa'],
    plain_en: 'Focusing on repairing harm and meeting victim and community needs rather than just handing out prison time.',
    plain_it: 'Concentrarsi sul riparare il danno subito dalla vittima e dalla comunità anziché limitarsi alla sola punizione.',
  },
  {
    id: 'deterrence',
    term_en: 'Deterrence',
    term_it: 'Deterrenza',
    patterns_en: ['deterrence', 'retributive'],
    patterns_it: ['deterrenza', 'retributiva', 'retributivo'],
    plain_en: 'Using firm, clear punishments to discourage others from breaking the law or repeating offenses.',
    plain_it: 'Applicare pene ferme e proporzionate per scoraggiare nuovi reati e tutelare le regole comuni.',
  },
  {
    id: 'commons',
    term_en: 'Commons',
    term_it: 'Beni comuni',
    patterns_en: ['commons'],
    patterns_it: ['beni comuni', 'bene comune'],
    plain_en: 'Resources (water, parks, open code, land) shared and cared for by everyone rather than owned for private profit.',
    plain_it: 'Risorse (acqua, parchi, software aperto, conoscenza) condivise e gestite per tutti anziché per il profitto privato.',
    byAxis: {
      Economy: {
        en: 'Productive land, credit, or essential services held collectively rather than as private for-profit capital.',
        it: 'In economia: terra, credito o servizi essenziali gestiti collettivamente invece che come capitale privato a scopo di profitto.',
      },
      Ecology: {
        en: 'Shared rivers, forests, and planetary limits stewarded as living trusts for present and future generations.',
        it: 'In ecologia: fiumi, foreste ed ecosistemi tutelati come patrimonio comune per le generazioni presenti e future.',
      },
      Progress: {
        en: 'Open-source code, public science, and shared knowledge free from restrictive monopoly patents.',
        it: 'Nel progresso tecnologico: codice aperto, ricerca pubblica e conoscenza condivisa libera da brevetti monopolistici.',
      },
    },
  },
  {
    id: 'intellectual_property',
    term_en: 'Intellectual property',
    term_it: 'Proprietà intellettuale',
    patterns_en: ['intellectual property'],
    patterns_it: ['proprietà intellettuale'],
    plain_en: 'Legal rights like patents and copyrights that control who can copy or sell ideas, software, and inventions.',
    plain_it: 'Regole come brevetti e copyright che stabiliscono chi può copiare, usare o vendere idee, farmaci e software.',
  },
  {
    id: 'patents',
    term_en: 'Patents',
    term_it: 'Brevetti',
    patterns_en: ['patents', 'patent'],
    patterns_it: ['brevetti', 'brevetto'],
    plain_en: 'Temporary government monopolies giving an inventor exclusive control over producing an invention or medicine.',
    plain_it: 'Esclusive temporanee che riservano solo a chi deposita un’invenzione il diritto di produrla o venderla.',
  },
  {
    id: 'planned_obsolescence',
    term_en: 'Planned obsolescence',
    term_it: 'Obsolescenza programmata',
    patterns_en: ['planned obsolescence'],
    patterns_it: ['obsolescenza programmata'],
    plain_en: 'Designing products to wear out or become outdated quickly so customers have to buy replacements.',
    plain_it: 'Progettare oggetti apposta perché durino poco o diventino inutilizzabili, spingendo a ricomprarli spesso.',
  },
  {
    id: 'egoism',
    term_en: 'Egoism (philosophical)',
    term_it: 'Egoismo filosofico',
    patterns_en: ['egoism', 'egoist', 'egoists'],
    patterns_it: ['egoismo', 'egoista', 'egoisti'],
    plain_en: 'Putting the real, living individual above abstract duties like State, Nation, or dogma—teaming up only voluntarily.',
    plain_it: 'Mettere la persona reale sopra doveri astratti come Stato, Nazione o dogmi, unendosi agli altri solo liberamente.',
  },
  {
    id: 'post_left',
    term_en: 'Post-left',
    term_it: 'Post-left',
    patterns_en: ['post-left'],
    patterns_it: ['post-left'],
    plain_en: 'A critique of rigid party politics and activism, preferring informal voluntary networks and everyday autonomy.',
    plain_it: 'Critica alle rigidità di partiti e ideologie organizzate, preferendo reti informali e autonomia quotidiana.',
  },
  {
    id: 'welfare',
    term_en: 'Welfare state',
    term_it: 'Welfare',
    patterns_en: ['welfare'],
    patterns_it: ['welfare'],
    plain_en: 'Public safety nets such as healthcare, pensions, and unemployment support funded through taxes.',
    plain_it: 'Servizi e tutele pubbliche come sanità, pensioni e sussidi di disoccupazione finanziati dalle tasse.',
  },
  {
    id: 'secularism',
    term_en: 'Secularism',
    term_it: 'Secolarismo / Laicità',
    patterns_en: ['secularism', 'secular'],
    patterns_it: ['secolarismo', 'laicità', 'laico', 'laiche'],
    plain_en: 'Keeping laws, schools, and government neutral toward all religions and non-beliefs alike.',
    plain_it: 'Mantenere leggi, scuole e istituzioni neutrali verso tutte le religioni e verso chi non crede.',
  },
  {
    id: 'assimilation',
    term_en: 'Assimilation',
    term_it: 'Assimilazione',
    patterns_en: ['assimilation'],
    patterns_it: ['assimilazione'],
    plain_en: 'Expecting newcomers to adopt the language, customs, and civic norms of the host country to fit in fully.',
    plain_it: 'Richiedere a chi arriva di adottare lingua, abitudini e norme civiche del Paese ospitante.',
  },
  {
    id: 'pluralism',
    term_en: 'Pluralism',
    term_it: 'Pluralismo',
    patterns_en: ['pluralism', 'pluralist'],
    patterns_it: ['pluralismo', 'pluralista'],
    plain_en: 'Welcoming multiple cultures, faiths, and viewpoints to coexist equally under shared basic rights.',
    plain_it: 'Consentire a culture, fedi e visioni diverse di convivere con pari diritti dentro regole comuni.',
    byAxis: {
      Culture: {
        en: 'Equal coexistence of diverse cultures, faiths, and identities under shared basic civil rights.',
        it: 'Nella cultura: convivenza paritaria di culture, fedi e identità diverse dentro diritti civili comuni.',
      },
      Economy: {
        en: 'Coexistence of private firms, worker cooperatives, and public utilities instead of one single ownership model.',
        it: 'In economia: coesistenza di imprese private, cooperative e servizi pubblici anziché un unico modello proprietario.',
      },
      Sovereignty: {
        en: 'Multiple independent civic institutions and checks on power rather than a single monopoly authority.',
        it: 'Nella governance: più istituzioni civiche indipendenti e contrappesi invece di un’unica autorità monopolistica.',
      },
    },
  },
  {
    id: 'anarcho_capitalism',
    term_en: 'Anarcho-capitalism',
    term_it: 'Anarco-capitalismo',
    patterns_en: ['anarcho-capitalism', 'anarcho-capitalist'],
    patterns_it: ['anarco-capitalismo', 'anarco-capitalista'],
    plain_en: 'Replacing the state completely with private property, voluntary contracts, and competing courts/security.',
    plain_it: 'Sostituire interamente lo Stato con proprietà privata, contratti volontari e arbitri privati in concorrenza.',
  },
  {
    id: 'cooperative',
    term_en: 'Cooperative / Cooperation',
    term_it: 'Cooperativa / Cooperazione',
    patterns_en: ['cooperatives', 'cooperative', 'cooperation', 'co-ops', 'co-op'],
    patterns_it: ['cooperative', 'cooperativa', 'cooperativo', 'cooperazione'],
    plain_en: 'A business owned and democratically run by its workers instead of outside shareholders.',
    plain_it: 'Un’impresa posseduta e gestita democraticamente da chi ci lavora invece che da azionisti esterni.',
    byAxis: {
      Economy: {
        en: 'An enterprise owned and democratically run by its workers or members instead of outside shareholders.',
        it: 'In economia: un’impresa posseduta e gestita democraticamente da chi ci lavora o dai soci, non da azionisti esterni.',
      },
      Sovereignty: {
        en: 'Horizontal voluntary coordination among towns, assemblies, or regions without top-down command.',
        it: 'Nella governance: coordinamento volontario e paritario tra comuni, assemblee o regioni senza comandi dall’alto.',
      },
      Culture: {
        en: 'Civic solidarity and shared everyday institutions bridging diverse social groups.',
        it: 'Nella cultura: solidarietà civica e spazi comuni che uniscono gruppi e identità diverse.',
      },
      Ecology: {
        en: 'Shared local stewardship of land, water, or community-owned renewable energy.',
        it: 'In ecologia: gestione locale condivisa di acqua, terreni o comunità energetiche rinnovabili.',
      },
    },
  },
  {
    id: 'right_of_exit',
    term_en: 'Right of exit',
    term_it: 'Diritto di uscita',
    patterns_en: ['right to exit', 'right of exit'],
    patterns_it: ['diritto di uscita', 'diritto d’uscita', 'diritto di uscire'],
    plain_en: 'The guaranteed freedom to leave a community, state, or group if its rules stop matching your consent.',
    plain_it: 'La libertà garantita di lasciare una comunità, Stato o gruppo se non si condividono più le sue regole.',
  },
  {
    id: 'cybernetic_plan',
    term_en: 'Physical accounting',
    term_it: 'Piano cibernetico',
    patterns_en: ['physical accounting', 'cybernetic'],
    patterns_it: ['contabilità fisica', 'cibernetico', 'cibernetica'],
    plain_en: 'Using real-time data on materials and demand to plan production directly instead of relying only on market prices.',
    plain_it: 'Usare dati reali su risorse e bisogni in tempo reale per organizzare la produzione invece dei soli prezzi di mercato.',
  },
  {
    id: 'guilds',
    term_en: 'Artisanal guilds',
    term_it: 'Gilde artigiane',
    patterns_en: ['guilds', 'guild'],
    patterns_it: ['gilde', 'gilda'],
    plain_en: 'Associations of independent craftspeople who set quality rules, share training, and protect fair local trades.',
    plain_it: 'Associazioni di artigiani e mestieri locali che curano qualità, formazione e tutele reciproche.',
  },
  {
    id: 'jus_soli',
    term_en: 'Jus soli',
    term_it: 'Jus soli',
    patterns_en: ['jus soli'],
    patterns_it: ['jus soli'],
    plain_en: 'Citizenship earned by being born or raised inside a country, regardless of parents’ ancestry.',
    plain_it: 'Cittadinanza acquisita nascendo o crescendo nel Paese, indipendentemente dalle origini dei genitori.',
  },
  {
    id: 'jus_sanguinis',
    term_en: 'Jus sanguinis',
    term_it: 'Jus sanguinis',
    patterns_en: ['jus sanguinis'],
    patterns_it: ['jus sanguinis'],
    plain_en: 'Citizenship passed down through parents or family ancestry rather than birthplace.',
    plain_it: 'Cittadinanza trasmessa per discendenza familiare dai genitori anziché per luogo di nascita.',
  },
  {
    id: 'occupancy_and_use',
    term_en: 'Occupancy-and-use',
    term_it: 'Possesso per uso diretto',
    patterns_en: ['occupancy-and-use', 'occupancy rules'],
    patterns_it: ['uso diretto', 'possesso per uso'],
    plain_en: 'Land or a home belongs to whoever actively lives in or works it—not to an absentee owner collecting rent.',
    plain_it: 'Casa e terra appartengono a chi le abita o le lavora davvero, non a chi incassa affitti senza usarle.',
  },
  {
    id: 'open_weights',
    term_en: 'Open weights / Open source',
    term_it: 'Codice e modelli aperti',
    patterns_en: ['open-source', 'open source', 'open weights', 'open-access'],
    patterns_it: ['open source', 'codice aperto', 'modelli aperti'],
    plain_en: 'Software or AI models released publicly so anyone can inspect, improve, and run them freely.',
    plain_it: 'Software o modelli IA resi pubblici così chiunque può controllarli, migliorarli e usarli liberamente.',
  },
  {
    id: 'universal_basic_services',
    term_en: 'Universal basic services',
    term_it: 'Servizi universali di base',
    patterns_en: ['de-commodify', 'universal basic'],
    patterns_it: ['servizi essenziali', 'dividendo civico'],
    plain_en: 'Core necessities like transit, water, or healthcare provided free or guaranteed to every resident.',
    plain_it: 'Bisogni essenziali (acqua, sanità, trasporti) garantiti gratuitamente o a prezzo minimo a ogni cittadino.',
  },
];

export function getGlossaryExplanation(
  entry: GlossaryEntry,
  locale: Locale,
  axis?: AxisName
): { text: string; contextual: boolean } {
  const ctx = axis ? entry.byAxis?.[axis] : undefined;
  if (ctx) {
    return {
      text: locale === 'it' ? ctx.it : ctx.en,
      contextual: true,
    };
  }
  return {
    text: locale === 'it' ? entry.plain_it : entry.plain_en,
    contextual: false,
  };
}

export interface GlossaryMatch {
  start: number;
  end: number;
  matchedText: string;
  entry: GlossaryEntry;
}

/**
 * Finds non-overlapping glossary term matches inside `text` for the given
 * locale (longest match wins, max 1 underline per glossary entry per block).
 */
export function findGlossaryTerms(
  text: string,
  locale: Locale
): GlossaryMatch[] {
  if (!text || locale === 'pl') return [];
  const lower = text.toLowerCase();
  const candidates: { pattern: string; entry: GlossaryEntry }[] = [];
  for (const entry of GLOSSARY_ENTRIES) {
    const pats = locale === 'it' ? entry.patterns_it : entry.patterns_en;
    for (const p of pats) {
      candidates.push({ pattern: p.toLowerCase(), entry });
    }
  }
  // Longest pattern first so multi-word phrases win over shorter substrings.
  candidates.sort((a, b) => b.pattern.length - a.pattern.length);

  const usedRanges: [number, number][] = [];
  const seenEntries = new Set<string>();
  const matches: GlossaryMatch[] = [];
  const isWordChar = (ch: string | undefined) =>
    Boolean(ch && /[\p{L}\p{N}]/u.test(ch));

  for (const { pattern, entry } of candidates) {
    if (seenEntries.has(entry.id)) continue;
    let searchFrom = 0;
    while (searchFrom < lower.length) {
      const idx = lower.indexOf(pattern, searchFrom);
      if (idx === -1) break;
      const end = idx + pattern.length;
      const beforeOk = !isWordChar(text[idx - 1]);
      const afterOk = !isWordChar(text[end]);
      const overlaps = usedRanges.some(([s, e]) => idx < e && end > s);
      if (beforeOk && afterOk && !overlaps) {
        usedRanges.push([idx, end]);
        seenEntries.add(entry.id);
        matches.push({
          start: idx,
          end,
          matchedText: text.slice(idx, end),
          entry,
        });
        break;
      }
      searchFrom = idx + 1;
    }
  }

  return matches.sort((a, b) => a.start - b.start);
}
