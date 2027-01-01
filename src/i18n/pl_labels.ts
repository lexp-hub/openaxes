import type { Locale } from './useLocale';

export const EMBLEM_PL: Record<string, { label: string; slot: string }> = {
  // Economic Order
  'Syndicalist Commons': { label: 'Syndykalizm Wspólny', slot: 'Ład gospodarczy' },
  'Social Planning': { label: 'Planowanie Społeczne', slot: 'Ład gospodarczy' },
  'National-Syndicalism': { label: 'Narodowy Syndykalizm', slot: 'Ład gospodarczy' },
  'Free-Market Mutualism': { label: 'Mutualizm Rynkowy', slot: 'Ład gospodarczy' },
  'Cooperative Mutualism': { label: 'Mutualizm Spółdzielczy', slot: 'Ład gospodarczy' },
  'Social-Distributism': { label: 'Socjal-Dystrybucjonizm', slot: 'Ład gospodarczy' },
  'Social-Georgism': { label: 'Socjal-Georgizm', slot: 'Ład gospodarczy' },
  'Free Market Order': { label: 'Wolny Rynek', slot: 'Ład gospodarczy' },
  // State Model
  Minarchism: { label: 'Minarchizm', slot: 'Model państwa' },
  'Voluntary Association': { label: 'Wolne Stowarzyszenie', slot: 'Model państwa' },
  Communalism: { label: 'Komunalizm', slot: 'Model państwa' },
  'Federal Consensus': { label: 'Konsensus Federalny', slot: 'Model państwa' },
  'Civic Sovereignty': { label: 'Suwerenność Obywatelska', slot: 'Model państwa' },
  // Cultural Ethos
  'Progressive Conservatism': { label: 'Konserwatyzm Progresywny', slot: 'Etos kulturowy' },
  'Civil Libertarianism': { label: 'Libertarianizm Obywatelski', slot: 'Etos kulturowy' },
  'Open Pluralism': { label: 'Otwarty Pluralizm', slot: 'Etos kulturowy' },
  'Heritage Stewardship': { label: 'Troska o Dziedzictwo', slot: 'Etos kulturowy' },
  'Civic Nationalism': { label: 'Nacjonalizm Obywatelski', slot: 'Etos kulturowy' },
  // Future Horizon
  'Tech Acceleration': { label: 'Akceleracja Tech', slot: 'Horyzont przyszłości' },
  'Convivial Precaution': { label: 'Ostrożność Wspólnotowa', slot: 'Horyzont przyszłości' },
  'Pragmatic Inquiry': { label: 'Badanie Pragmatyczne', slot: 'Horyzont przyszłości' },
  // Biosphere
  'Eco-Communism': { label: 'Eko-Komunizm', slot: 'Biosfera' },
  Ecomodernism: { label: 'Ekomodernizm', slot: 'Biosfera' },
  'Social Ecology': { label: 'Ekologia Społeczna', slot: 'Biosfera' },
  'Industrial Scale': { label: 'Skala Przemysłowa', slot: 'Biosfera' },
  'Green Moderation': { label: 'Zielona Równowaga', slot: 'Biosfera' },
  // Justice & Doctrine
  'Restorative Repair': { label: 'Sprawiedliwość Naprawcza', slot: 'Sprawiedliwość i doktryna' },
  Realpolitik: { label: 'Realpolitik', slot: 'Sprawiedliwość i doktryna' },
  'Rule-of-Law Balance': { label: 'Równowaga Prawa', slot: 'Sprawiedliwość i doktryna' },
  // Change Strategy
  'Post-Left Autonomy': { label: 'Autonomia Post-Left', slot: 'Strategia zmian' },
  'Systemic Rupture': { label: 'Przełom Systemowy', slot: 'Strategia zmian' },
  'Evolutionary Reform': { label: 'Reforma Ewolucyjna', slot: 'Strategia zmian' },
  'Institutional Continuity': { label: 'Ciągłość Instytucji', slot: 'Strategia zmian' },
  // Worldview & Scale
  'European Federalism': { label: 'Federalizm Europejski', slot: 'Perspektywa i skala' },
  Internationalism: { label: 'Internacjonalizm', slot: 'Perspektywa i skala' },
  'Bioregional Localism': { label: 'Lokalizm Bioregionalny', slot: 'Perspektywa i skala' },
  'National Sovereignty': { label: 'Suwerenność Narodowa', slot: 'Perspektywa i skala' },
};

export const EVERYDAY12_PL: Record<string, { name: string; pos: string; neg: string }> = {
  federal_unitary: { name: 'Federalny / Unitarny', pos: 'Federalny', neg: 'Unitarny' },
  democracy_authority: { name: 'Demokracja / Władza', pos: 'Demokracja', neg: 'Władza' },
  liberty_order: { name: 'Wolność / Porządek', pos: 'Wolność', neg: 'Porządek' },
  multicultural_tradition: { name: 'Multikulturalizm / Tradycja', pos: 'Multikulturalizm', neg: 'Tradycja' },
  pacifist_interventionist: { name: 'Pacyfizm / Interwencjonizm', pos: 'Pacyfizm', neg: 'Interwencjonizm' },
  private_public: { name: 'Prywatny / Publiczny', pos: 'Prywatny', neg: 'Publiczny' },
  market_planning: { name: 'Rynek / Planowanie', pos: 'Rynek', neg: 'Planowanie' },
  globalism_sovereignism: { name: 'Globalizm / Suwerenność', pos: 'Globalizm', neg: 'Suwerenność' },
  secular_religious: { name: 'Świecki / Religijny', pos: 'Świecki', neg: 'Religijny' },
  progressive_conservative: { name: 'Progresywny / Konserwatywny', pos: 'Progresywny', neg: 'Konserwatywny' },
  ecology_growth: { name: 'Ekologia / Wzrost', pos: 'Ekologia', neg: 'Wzrost' },
  technology_caution: { name: 'Technologia / Ostrożność', pos: 'Technologia', neg: 'Ostrożność' },
};

export const SPECTRUM_PL: Record<string, { title: string; desc: string }> = {
  radical_left: {
    title: 'Radykalna lewica',
    desc: 'Eko-komunizm, demokracja rad i wspólne planowanie poza kapitalizmem.',
  },
  left: {
    title: 'Lewica',
    desc: 'Socjaldemokracja, powszechny dobrobyt, podatki progresywne i prawa pracy.',
  },
  center: {
    title: 'Centrum',
    desc: 'Społeczna gospodarka rynkowa, reformy instytucjonalne i pluralizm obywatelski.',
  },
  right: {
    title: 'Prawica',
    desc: 'Wolny rynek, dyscyplina fiskalna, liberalny konserwatyzm i prawa własności.',
  },
  conservatism: {
    title: 'Konserwatyzm',
    desc: 'Ciągłość tradycji, porządek obywatelski, spójność narodowa i ostrożność.',
  },
  heterodox: {
    title: 'Nurty heterodoksyjne',
    desc: 'Dystrybucjonizm, georgizm, korporacjonizm i narodowy syndykalizm.',
  },
  libertarian: {
    title: 'Libertarianizm',
    desc: 'Minarchizm, swobody obywatelskie, dobrowolna wymiana i ograniczona władza.',
  },
  anarchist: {
    title: 'Anarchizm',
    desc: 'Mutualizm, anarchosyndykalizm, dobra wspólne i federalizm bezpaństwowy.',
  },
};

export const GOV_CAT_PL: Record<string, string> = {
  participatory: 'Partycypacyjna i bezpośrednia',
  constitutional: 'Konstytucyjna i parlamentarna',
  federal: 'Federalna i konsocjacyjna',
  monarchic_trad: 'Monarchiczna i tradycyjna',
  authoritarian: 'Autorytarna i suwerenistyczna',
  technocratic: 'Technokratyczna i planowana',
  libertarian: 'Libertariańska i policentryczna',
  communitarian_eco: 'Wspólnotowa i ekologiczna',
};

export const ECON_DIM_PL: Record<string, { name: string; neg: string; pos: string }> = {
  market_coordination: { name: 'Koordynacja rynkowa', neg: 'Planowanie', pos: 'Rynki i ceny' },
  productive_ownership: { name: 'Własność produkcyjna', neg: 'Skoncentrowana', pos: 'Rozproszona / Spółdzielcza' },
  ownership_pluralism: { name: 'Pluralizm własności', neg: 'Jeden model', pos: 'Wiele form' },
  entrepreneurial_access: { name: 'Dostęp do przedsiębiorczości', neg: 'Wysokie bariery', pos: 'Otwarty start' },
  competition: { name: 'Konkurencja', neg: 'Siła monopolu', pos: 'Rzeczywista rywalizacja' },
  labour_autonomy: { name: 'Autonomia pracy', neg: 'Praca zależna', pos: 'Autonomia twórcza' },
};

export const CABINET_SEAT_PL: Record<string, string> = {
  architecture: 'Architektura konstytucyjna',
  economy: 'Alokacja gospodarcza',
  culture: 'Kultura i społeczeństwo',
  science: 'Nauka i technologia',
  ecology: 'Ekologia i sprawiedliwość',
};

export const DOMAIN_PL: Record<string, string> = {
  governance: 'Rządy i władza',
  economy: 'Gospodarka i własność',
  society: 'Społeczeństwo i sprawiedliwość',
  future_planet: 'Przyszłość i planeta',
};

export const CORE_VALUE_PL: Record<string, { name: string; neg: string; pos: string }> = {
  autonomy_order: { name: 'Autonomia vs. Porządek', neg: 'Porządek obywatelski', pos: 'Autonomia osobista' },
  commons_property: { name: 'Dobra wspólne vs. Kapitał', neg: 'Dobra wspólne', pos: 'Kapitał prywatny' },
  pluralism_heritage: { name: 'Pluralizm vs. Dziedzictwo', neg: 'Ciągłość tradycji', pos: 'Pluralizm kulturowy' },
  acceleration_precaution: { name: 'Innowacja vs. Ostrożność', neg: 'Ostrożność tech.', pos: 'Akceleracja' },
  biosphere_industry: { name: 'Biosfera vs. Przemysł', neg: 'Produkcja przemysłowa', pos: 'Granice biosfery' },
  restoration_deterrence: { name: 'Naprawa vs. Odstraszanie', neg: 'Odstraszanie karne', pos: 'Sprawiedliwość naprawcza' },
  subsidiarity_centralism: { name: 'Pomocniczość vs. Centralizm', neg: 'Koordynacja krajowa', pos: 'Lokalna pomocniczość' },
  deliberation_decisiveness: { name: 'Deliberacja vs. Decyzyjność', neg: 'Sprawność wykonawcza', pos: 'Udział obywatelski' },
  equity_merit: { name: 'Solidarność vs. Merytokracja', neg: 'Solidarność społeczna', pos: 'Merytokracja rynkowa' },
  open_inquiry_stability: { name: 'Eksperyment vs. Stabilność', neg: 'Stabilność instytucji', pos: 'Otwarte badania' },
  corporate_activism: { name: 'Aktywizm korporacji vs. Akcjonariusze', neg: 'Aktywizm interesariuszy', pos: 'Prymat akcjonariuszy' },
  mutualism_monopoly: { name: 'Mutualizm vs. Monopol', neg: 'Monopol państwa/korp.', pos: 'Wzajemność mutualistyczna' },
  distributism_scale: { name: 'Dystrybucjonizm vs. Koncentracja', neg: 'Wielka skala', pos: 'Rozproszona własność' },
  syndicalism_hierarchy: { name: 'Syndykalizm vs. Hierarchia', neg: 'Hierarchia menedżerska', pos: 'Syndykalizm pracowniczy' },
  monetary_commons: { name: 'Kredyt publiczny vs. Finansjalizacja', neg: 'Kredyt mutualistyczny', pos: 'Kapitał finansowy' },
  civic_federalism: { name: 'Konfederalizm vs. Unitaryzm', neg: 'Suwerenny unitaryzm', pos: 'Lokalny konfederalizm' },
  reform_revolution: { name: 'Reforma vs. Rewolucja', neg: 'Stopniowa reforma', pos: 'Przełom strukturalny' },
  direct_indirect_democracy: { name: 'Demokracja bezpośrednia vs. Przedstawicielska', neg: 'Instytucje przedstawicielskie', pos: 'Zgromadzenia i referenda' },
  civil_libertarianism: { name: 'Wolność obywatelska vs. Paternalizm', neg: 'Opieka moralna', pos: 'Wolności obywatelskie' },
  egoism_altruism: { name: 'Indywidualizm vs. Altruizm', neg: 'Obowiązek zbiorowy', pos: 'Suwerenna jednostka' },
  internationalism_sovereignism: { name: 'Internacjonalizm vs. Suwerenność', neg: 'Suwerenność narodowa', pos: 'Internacjonalizm' },
  europeanism_localism: { name: 'Federalizm UE vs. Autonomia narodowa', neg: 'Autonomia narodowa', pos: 'Federalizm europejski' },
  anti_organicism_hierarchy: { name: 'Anty-organicyzm vs. Hierarchia', neg: 'Hierarchia organiczna', pos: 'Wolne zrzeszenia' },
  ecomodernism_ecocommunism: { name: 'Ekomodernizm vs. Eko-komunizm', neg: 'Eko-komunizm', pos: 'Ekomodernizm' },
  distributist_mutualism: { name: 'Mutualizm dystrybucyjny vs. Koncentracja', neg: 'Duża konsolidacja', pos: 'Mutualizm dystrybucyjny' },
  progressive_flat_tax: { name: 'Podatek progresywny vs. Liniowy', neg: 'Progresja podatkowa', pos: 'Niski podatek liniowy' },
  anthropological_pessimism: { name: 'Optymizm vs. Pesymizm antropologiczny', neg: 'Pesymizm antropologiczny', pos: 'Optymizm antropologiczny' },
  post_left_party: { name: 'Post-Left vs. Partia awangardowa', neg: 'Zorganizowana partia', pos: 'Autonomia Post-Left' },
  communalism_atomism: { name: 'Komunalizm vs. Indywidualizm atomistyczny', neg: 'Indywidualizm atomistyczny', pos: 'Komunalizm obywatelski' },
  national_syndicalism_guilds: { name: 'Narodowy syndykalizm vs. Wolne gildie', neg: 'Syndykaty państwowe', pos: 'Wolne gildie federacyjne' },
};

export const SUB_AXIS_PL: Record<string, { name: string; neg: string; pos: string }> = {
  sub_territorial: { name: 'Federalny vs. Unitarny', neg: 'Państwo unitarne', pos: 'Autonomia federalna' },
  sub_executive: { name: 'Demokracja vs. Władza', neg: 'Silna władza', pos: 'Demokracja bezpośrednia' },
  sub_enforcement: { name: 'Wolność vs. Porządek', neg: 'Surowy porządek', pos: 'Wolność osobista' },
  sub_ownership: { name: 'Prywatny vs. Publiczny', neg: 'Własność publiczna', pos: 'Własność prywatna' },
  sub_coordination: { name: 'Rynek vs. Planowanie', neg: 'Planowanie publiczne', pos: 'Wolny rynek' },
  sub_welfare: { name: 'Dobrobyt i usługi', neg: 'Powszechny dobrobyt', pos: 'Wybór prywatny' },
  sub_integration: { name: 'Wielokulturowość vs. Tradycja', neg: 'Tradycja i korzenie', pos: 'Wielokulturowość' },
  sub_secularity: { name: 'Świeckość vs. Religia', neg: 'Wartości religijne', pos: 'Państwo świeckie' },
  sub_rehab: { name: 'Więzienie vs. Resocjalizacja', neg: 'Surowa kara', pos: 'Resocjalizacja' },
  sub_ai_tech: { name: 'Technologia vs. Ostrożność', neg: 'Ostrożność i bezpieczeństwo', pos: 'Postęp tech.' },
  sub_climate: { name: 'Ekologia vs. Wzrost', neg: 'Wzrost gospodarczy', pos: 'Priorytet ekologii' },
  sub_scale: { name: 'Metropolie vs. Lokalność', neg: 'Miasta przemysłowe', pos: 'Wspólnoty lokalne' },
};

export const POLICY_ISSUE_PL: Record<string, { topic: string; neg: string; pos: string }> = {
  healthcare_commons: { topic: 'Zdrowie i usługi kluczowe', neg: 'Powszechna publiczna', pos: 'Ubezpieczenia prywatne' },
  ai_tech_policy: { topic: 'Regulacje AI i biotech', neg: 'Ścisła pauza bezpieczeństwa', pos: 'Otwarta akceleracja' },
  climate_caps: { topic: 'Klimat i wydobycie', neg: 'Najpierw wzrost i energia', pos: 'Wiążące limity eko' },
  criminal_justice: { topic: 'Więzienia i policja', neg: 'Surowe odstraszanie', pos: 'Reforma naprawcza' },
  local_referenda: { topic: 'Weto lokalne i referenda', neg: 'Mandat krajowy', pos: 'Wiążące weto lokalne' },
  wealth_land_tax: { topic: 'Podatek od ziemi i majątku', neg: 'Progresywny / gruntowy', pos: 'Niskie podatki liniowe' },
  civic_pluralism: { topic: 'Kultura i integracja', neg: 'Asymilacja', pos: 'Oficjalny pluralizm' },
  energy_scale: { topic: 'Infrastruktura energetyczna', neg: 'Lokalna sieć niskiego wpływu', pos: 'Skala wysokiej gęstości' },
};

export function pickText(locale: Locale, en: string, it: string, pl?: string): string {
  if (locale === 'it') return it;
  if (locale === 'pl') return pl ?? en;
  return en;
}
