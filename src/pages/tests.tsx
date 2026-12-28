import { useMemo, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import {
  BookOpen,
  Coins,
  Compass,
  Cpu,
  Crown,
  Flag,
  Flame,
  Globe,
  Landmark,
  Scale,
  Search,
  Shield,
  Sprout,
  Users,
  Zap,
} from 'lucide-react';
import { ArchiveSubcatIcon } from '@/components/icons/SubAxisIcon';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal, staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import catalogData from '@/data/catalog/tests.json';
import { getQuestionsForLengthMode } from '@/engine/catalog/runner';
import type {
  ArchiveSubcategory,
  CatalogLengthMode,
  CatalogTestDef,
} from '@/engine/catalog/types';
import { useOpenAxesStore } from '@/engine/state/store';
import { useThemeStore } from '@/engine/state/useTheme';
import { useLocaleStore } from '@/i18n/useLocale';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];

function resolveSubcategory(t: CatalogTestDef): ArchiveSubcategory {
  if (t.subcategory) return t.subcategory;
  if (t.id === 'democracy_design') return 'democracy';
  if (t.id === 'unorthodox_econ_minigame' || t.category === 'economics') return 'economics';
  if (t.id === 'ecology_planet' || t.category === 'technology') return 'tech_ecology';
  if (t.category === 'geopolitics') return 'geopolitics';
  if (t.category === 'ethics') return 'ethics';
  if (t.category === 'minigame') return 'scenarios';
  return 'ideologies';
}

interface ArchiveEntry {
  id: string;
  subcategory: ArchiveSubcategory;
  accent: string;
  icon: string;
  title_en: string;
  title_it: string;
  subtitle_en: string;
  subtitle_it: string;
  desc_en: string;
  desc_it: string;
  tags: string[];
  chipLabels_en: string[];
  chipLabels_it: string[];
  kind: 'openaxes' | 'values' | 'catalog';
  catalogRef?: CatalogTestDef;
}

const FLAGSHIP_ENTRIES: ArchiveEntry[] = [
  {
    id: 'openaxes_core',
    subcategory: 'ideologies',
    accent: '#234739',
    icon: 'compass',
    title_en: 'OpenAxes',
    title_it: 'OpenAxes',
    subtitle_en: 'Main branching evaluation',
    subtitle_it: 'Valutazione ramificata principale',
    desc_en: 'Six axes, revision grafts, reasoning tree, 130 thinkers, 30 values, 75 states, and 48 forms of government.',
    desc_it: 'Sei assi, innesti di revisione, albero navigabile, 130 pensatori, 30 valori, 75 stati e 48 forme di governo.',
    tags: ['openaxes', 'politics', 'core', 'dag', 'bodhi', 'irminsul', 'yggdrasil'],
    chipLabels_en: ['6 Axes', '30 Values', '130 Thinkers', '48 Govs'],
    chipLabels_it: ['6 Assi', '30 Valori', '130 Pensatori', '48 Governi'],
    kind: 'openaxes',
  },
  {
    id: 'oa_openvalues',
    subcategory: 'democracy',
    accent: '#0F766E',
    icon: 'shield',
    title_en: 'OpenValues',
    title_it: 'OpenValues',
    subtitle_en: 'Quick branching flowchart',
    subtitle_it: 'Percorso rapido a bivio',
    desc_en: 'Short decision tree mapping 36 ideological outcomes, 8 emblems, and your closest institutional form.',
    desc_it: 'Albero decisionale rapido con 36 esiti, 8 emblemi e forma di governo più affine.',
    tags: ['politics', 'flowchart', 'quick', 'values', 'emblems', 'democracy'],
    chipLabels_en: ['36 Outcomes', '8 Emblems'],
    chipLabels_it: ['36 Esiti', '8 Emblemi'],
    kind: 'values',
  },
];

const ALL_ENTRIES: ArchiveEntry[] = [
  ...FLAGSHIP_ENTRIES,
  ...STANDALONE_TESTS.map((t) => ({
    id: t.id,
    subcategory: resolveSubcategory(t),
    accent: t.accent,
    icon: t.icon,
    title_en: t.title_en,
    title_it: t.title_it,
    subtitle_en: t.subtitle_en,
    subtitle_it: t.subtitle_it,
    desc_en: t.desc_en,
    desc_it: t.desc_it,
    tags: t.tags,
    chipLabels_en: t.axes.map((a) => a.name_en),
    chipLabels_it: t.axes.map((a) => a.name_it),
    kind: 'catalog' as const,
    catalogRef: t,
  })),
];

const LENGTH_INFO: Record<CatalogLengthMode, { label: string; en: string; it: string; oaCount: number }> = {
  bodhi: { label: 'Bodhi', en: 'Short', it: 'Breve', oaCount: 30 },
  irminsul: { label: 'Irminsul', en: 'Standard', it: 'Standard', oaCount: 72 },
  yggdrasil: { label: 'Yggdrasil', en: 'Deep', it: 'Lungo', oaCount: 135 },
};

const LENGTH_MODES: CatalogLengthMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

function TestBadgeIcon({ icon, color }: { icon: string; color: string }) {
  const props = { size: 19, color, strokeWidth: 2, 'aria-hidden': true as const };
  switch (icon) {
    case 'coins':
      return <Coins {...props} />;
    case 'scale':
      return <Scale {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'book':
      return <BookOpen {...props} />;
    case 'leaf':
    case 'sprout':
      return <Sprout {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'landmark':
      return <Landmark {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'zap':
      return <Zap {...props} />;
    default:
      return <Compass {...props} />;
  }
}

export default function TestsArchivePage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isDark = useThemeStore((s) => s.theme) === 'dark';
  const isIt = locale === 'it';
  const startSession = useOpenAxesStore((s) => s.startSession);

  const [query, setQuery] = useState('');
  const [subcategory, setSubcategory] = useState<'all' | ArchiveSubcategory>('all');
  const [lengthMode, setLengthMode] = useState<CatalogLengthMode>('irminsul');
  const heroView = useInView<HTMLElement>();

  const subcategories: { key: 'all' | ArchiveSubcategory; label: string }[] = [
    { key: 'all', label: isIt ? 'Tutti' : 'All' },
    { key: 'ideologies', label: isIt ? 'Ideologie' : 'Ideologies' },
    { key: 'democracy', label: isIt ? 'Democrazia e Stato' : 'Democracy & State' },
    { key: 'economics', label: isIt ? 'Economia' : 'Economics' },
    { key: 'ethics', label: isIt ? 'Etica e Cultura' : 'Ethics & Culture' },
    { key: 'geopolitics', label: isIt ? 'Geopolitica ed Europa' : 'Geopolitics & Europe' },
    { key: 'tech_ecology', label: isIt ? 'Tech ed Ecologia' : 'Tech & Ecology' },
    { key: 'scenarios', label: isIt ? 'Scenari e Test' : 'Scenarios' },
  ];

  const subcatLabel = (key: ArchiveSubcategory) =>
    subcategories.find((s) => s.key === key)?.label ?? key;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_ENTRIES.filter((entry) => {
      if (subcategory !== 'all' && entry.subcategory !== subcategory) return false;
      if (!q) return true;
      return (
        entry.title_en.toLowerCase().includes(q) ||
        entry.title_it.toLowerCase().includes(q) ||
        entry.desc_en.toLowerCase().includes(q) ||
        entry.desc_it.toLowerCase().includes(q) ||
        entry.subtitle_en.toLowerCase().includes(q) ||
        entry.subtitle_it.toLowerCase().includes(q) ||
        entry.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, subcategory]);

  const handleLaunch = (entry: ArchiveEntry, mode: CatalogLengthMode = lengthMode) => {
    if (entry.kind === 'openaxes') {
      startSession(mode);
      void router.push('/evaluate');
    } else if (entry.kind === 'values') {
      void router.push('/values');
    } else {
      void router.push(`/play?id=${entry.id}&mode=${mode}`);
    }
  };

  const getQuestionCount = (entry: ArchiveEntry, mode: CatalogLengthMode) => {
    if (entry.kind === 'openaxes') return LENGTH_INFO[mode].oaCount;
    if (entry.kind === 'values') return 4;
    return entry.catalogRef ? getQuestionsForLengthMode(entry.catalogRef, mode).length : 0;
  };

  return (
    <Shell>
      <Head>
        <title key="title">
          {isIt ? 'Archivio Test — OpenAxes' : 'Test Archive — OpenAxes'}
        </title>
        <meta
          key="description"
          name="description"
          content={
            isIt
              ? '18 test politici ed etici divisi per categoria: ideologie, economia, democrazia, etica, geopolitica ed ecologia.'
              : '18 political and ethical tests organized by topic: ideologies, economics, democracy, ethics, geopolitics, and ecology.'
          }
        />
        <meta
          key="og:title"
          property="og:title"
          content={isIt ? 'Archivio Test — OpenAxes' : 'Test Archive — OpenAxes'}
        />
      </Head>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Clean Editorial Masthead */}
        <section
          ref={heroView.ref}
          data-reveal-group={heroView.state}
          style={{
            padding: '8px 0 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span className="oa-kicker">
            {ALL_ENTRIES.length} {isIt ? 'Test' : 'Tests'} · 3 {isIt ? 'Lunghezze' : 'Depths'}
          </span>
          <h1 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 42px)', color: 'var(--ink-strong)', lineHeight: 1.06 }}>
            {isIt ? 'Archivio Test' : 'Test Archive'}
          </h1>
          <p className="oa-muted" style={{ margin: 0, maxWidth: '620px', fontSize: '0.96rem', lineHeight: 1.5 }}>
            {isIt
              ? 'Scegli la durata una volta qui sotto e avvia subito qualsiasi percorso tematico.'
              : 'Pick your depth once below and launch straight into any diagnostic.'}
          </p>
        </section>

        {/* Flush Underline Category Tabs */}
        <div className="oa-tabs-bar" role="tablist" aria-label={isIt ? 'Categorie dei test' : 'Test categories'}>
          {subcategories.map((c) => {
            const active = subcategory === c.key;
            const count =
              c.key === 'all'
                ? ALL_ENTRIES.length
                : ALL_ENTRIES.filter((e) => e.subcategory === c.key).length;
            return (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active}
                onClick={() => setSubcategory(c.key)}
                className="oa-tab-btn"
              >
                <span>{c.label}</span>
                <span className="oa-mono" style={{ opacity: 0.55, fontSize: '11.5px' }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single Slim Utility Row: Search + Segmented Depth Selector */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '360px' }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--quiet)',
                pointerEvents: 'none',
              }}
            />
            <input
              id="archive-search"
              name="archive-search"
              aria-label={isIt ? 'Cerca nell’archivio dei test' : 'Search test archive'}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isIt ? 'Cerca un test…' : 'Search tests…'}
              className="oa-input-flat"
              style={{ width: '100%', paddingLeft: '36px' }}
            />
          </div>

          <div
            className="oa-segmented"
            role="group"
            aria-label={isIt ? 'Lunghezza test' : 'Test depth'}
          >
            {LENGTH_MODES.map((m) => (
              <button
                key={m}
                type="button"
                className="oa-seg-btn"
                data-active={lengthMode === m}
                onClick={() => setLengthMode(m)}
              >
                <span>{isIt ? LENGTH_INFO[m].it : LENGTH_INFO[m].en}</span>
                <span className="oa-mono" style={{ opacity: 0.6, fontSize: '11px' }}>
                  {LENGTH_INFO[m].label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Archive Cards Grid */}
        {filtered.length === 0 ? (
          <div className="oa-card" style={{ background: 'var(--card-bg)', textAlign: 'center', padding: '2.5rem' }}>
            <strong style={{ display: 'block', marginBottom: '6px' }}>
              {isIt ? 'Nessun test trovato' : 'No tests match your search'}
            </strong>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              onClick={() => {
                setQuery('');
                setSubcategory('all');
              }}
            >
              {isIt ? 'Mostra tutto l’archivio' : 'Show full archive'}
            </button>
          </div>
        ) : (() => {
          const showFeatured = subcategory === 'all' && !query.trim();
          const featured = showFeatured
            ? filtered.filter((e) => e.kind === 'openaxes' || e.kind === 'values')
            : [];
          const regular = showFeatured
            ? filtered.filter((e) => e.kind !== 'openaxes' && e.kind !== 'values')
            : filtered;

          return (
            <div key={subcategory} className="oa-card-enter" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* Featured Flagship Row */}
              {featured.length > 0 && (
                <div className="oa-grid-2" style={{ gap: '16px' }}>
                  {featured.map((entry) => {
                    const qLabel =
                      entry.kind === 'values'
                        ? isIt ? '4 passaggi' : '4 steps'
                        : `${LENGTH_INFO[lengthMode].label} · ${getQuestionCount(entry, lengthMode)} Q`;
                    return (
                      <article
                        key={entry.id}
                        className="oa-card oa-card-hover"
                        style={{
                          padding: '24px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '18px',
                          borderColor: entry.kind === 'openaxes' ? 'var(--accent-em)' : 'var(--card-border)',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                            <span className="oa-kicker" style={{ color: 'var(--accent-em)' }}>
                              {isIt ? 'Principale' : 'Flagship'}
                            </span>
                            <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
                              {qLabel}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '10px',
                                background: 'var(--card-soft)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <TestBadgeIcon icon={entry.icon} color={entry.accent} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <h2 style={{ margin: 0, fontSize: '1.28rem', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--ink-strong)' }}>
                                {isIt ? entry.title_it : entry.title_en}
                              </h2>
                              <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>
                                {isIt ? entry.subtitle_it : entry.subtitle_en}
                              </div>
                            </div>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--quiet)', lineHeight: 1.55 }}>
                            {isIt ? entry.desc_it : entry.desc_en}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleLaunch(entry, lengthMode)}
                          className={entry.kind === 'openaxes' ? 'oa-btn oa-btn-primary' : 'oa-btn oa-btn-secondary'}
                          style={{ alignSelf: 'flex-start', padding: '9px 18px', fontSize: '13.5px' }}
                        >
                          {entry.kind === 'values'
                            ? isIt ? 'Avvia OpenValues →' : 'Start OpenValues →'
                            : isIt
                            ? `Avvia ${LENGTH_INFO[lengthMode].label} →`
                            : `Start ${LENGTH_INFO[lengthMode].label} →`}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Clean 2-Column Editorial Catalog Grid */}
              {regular.length > 0 && (
                <div className="oa-grid-2" style={{ gap: '14px' }}>
                  {regular.map((entry, idx) => {
                    const qLabel =
                      entry.kind === 'values'
                        ? isIt ? '4 passaggi' : '4 steps'
                        : `${getQuestionCount(entry, lengthMode)} Q`;
                    return (
                      <ScrollReveal key={entry.id} delayMs={(idx % 2) * 35} style={{ height: '100%' }}>
                        <button
                          type="button"
                          onClick={() => handleLaunch(entry, lengthMode)}
                          className="oa-card oa-card-hover"
                          style={{
                            width: '100%',
                            height: '100%',
                            textAlign: 'left',
                            padding: '20px 22px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '14px',
                            color: 'inherit',
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                                <div
                                  style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '9px',
                                    background: 'var(--card-soft)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <TestBadgeIcon icon={entry.icon} color={entry.accent} />
                                </div>
                                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, letterSpacing: '-0.015em', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                                  {isIt ? entry.title_it : entry.title_en}
                                </h3>
                              </div>
                              <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)', flexShrink: 0, paddingTop: '2px' }}>
                                {qLabel}
                              </span>
                            </div>

                            <p style={{ margin: 0, fontSize: '0.89rem', color: 'var(--quiet)', lineHeight: 1.5 }}>
                              {isIt ? entry.desc_it : entry.desc_en}
                            </p>
                          </div>

                          <div
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '10px',
                              paddingTop: '10px',
                              borderTop: '1px solid var(--hair)',
                              fontSize: '12.5px',
                            }}
                          >
                            <span style={{ color: 'var(--quiet)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <ArchiveSubcatIcon subcat={entry.subcategory} size={12} color="var(--quiet)" />
                              {subcatLabel(entry.subcategory)}
                            </span>
                            <span style={{ fontWeight: 600, color: 'var(--accent-em)' }}>
                              {isIt ? 'Inizia →' : 'Start →'}
                            </span>
                          </div>
                        </button>
                      </ScrollReveal>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </Shell>
  );
}
