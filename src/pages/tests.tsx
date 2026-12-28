import { useMemo, useState } from 'react';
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
    accent: '#1D4B3B',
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

function TestBadgeIcon({ icon }: { icon: string }) {
  const props = { size: 21, color: '#FFFFFF', strokeWidth: 2, 'aria-hidden': true as const };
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Editorial Archive Hero Banner */}
        <section
          ref={heroView.ref}
          data-reveal-group={heroView.state}
          style={{
            background: 'var(--dark-band)',
            color: '#FFFFFF',
            borderRadius: '22px',
            padding: 'clamp(22px, 4vw, 34px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px',
            position: 'relative',
            overflow: 'hidden',
            isolation: 'isolate',
            clipPath: 'inset(0 round 22px)',
          }}
        >
          {/* Spectrum top accent ribbon */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              borderTopLeftRadius: '22px',
              borderTopRightRadius: '22px',
              overflow: 'hidden',
            }}
          >
            {['#2563EB', '#DC2626', '#16A34A', '#7C3AED', '#0D9488', '#D97706'].map((col, idx) => (
              <span
                key={col}
                className="oa-antenna-seg"
                style={staggerStyle(idx, { background: col, display: 'block', height: '100%' })}
              />
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span
              className="oa-mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#DCE7E0',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              {ALL_ENTRIES.length} {isIt ? 'Test' : 'Tests'} · 3 {isIt ? 'Lunghezze' : 'Depths'} · {isIt ? 'IT / EN' : 'EN / IT'}
            </span>
          </div>

          <div>
            <h1 className="oa-serif" style={{ margin: '0 0 6px', fontSize: 'clamp(30px, 4.5vw, 44px)', color: '#FFFFFF' }}>
              {isIt ? 'Archivio ' : 'Test '}
              <em style={{ color: '#A7F3D0' }}>{isIt ? 'Test' : 'Archive'}</em>
            </h1>
            <p style={{ margin: 0, maxWidth: '640px', color: '#DCE7E0', fontSize: '0.96rem', lineHeight: 1.55 }}>
              {isIt
                ? `${ALL_ENTRIES.length} test divisi per categoria. Ogni test si può avviare in modalità Bodhi (breve), Irminsul (standard) o Yggdrasil (lunga).`
                : `${ALL_ENTRIES.length} tests organized by topic. Every test supports Bodhi (short), Irminsul (standard), and Yggdrasil (deep).`}
            </p>
          </div>

          <div style={{ position: 'relative', width: '100%', maxWidth: '520px' }}>
            <Search
              size={16}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: isDark ? '#A7BDB0' : '#55655C',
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
              placeholder={
                isIt
                  ? 'Cerca nell’archivio (es. economia, europa, etica, democrazia)…'
                  : 'Search archive (e.g. economics, europe, ethics, democracy)…'
              }
              style={{
                width: '100%',
                padding: '11px 16px 11px 40px',
                borderRadius: '999px',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.16)' : '1px solid rgba(255, 255, 255, 0.45)',
                background: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
                color: isDark ? '#F3F7F4' : '#17221D',
                fontSize: '14px',
                outline: 'none',
              }}
            />
          </div>
        </section>

        {/* Subcategory & Length Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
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
                  onClick={() => setSubcategory(c.key)}
                  className="oa-btn"
                  style={{
                    padding: '7px 13px',
                    fontSize: '13px',
                    background: active ? '#1D4B3B' : 'var(--card-bg)',
                    color: active ? '#FFFFFF' : 'var(--ink-strong)',
                    borderColor: active ? '#1D4B3B' : 'var(--card-border)',
                  }}
                >
                  <ArchiveSubcatIcon subcat={c.key} size={13} color={active ? '#FFFFFF' : 'var(--quiet)'} />
                  <span>{c.label}</span>
                  <span className="oa-mono" style={{ opacity: 0.72, fontSize: '11px' }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              gap: '8px',
              alignItems: 'center',
              alignSelf: 'flex-start',
              padding: '7px 12px',
              borderRadius: '14px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
            }}
          >
            <span className="oa-mono" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--quiet)' }}>
              {isIt ? 'Durata attiva:' : 'Active depth:'}
            </span>
            {LENGTH_MODES.map((m) => {
              const active = lengthMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  className="oa-pill"
                  onClick={() => setLengthMode(m)}
                  style={{
                    cursor: 'pointer',
                    background: active ? '#1D4B3B' : 'var(--card-soft)',
                    color: active ? '#FFFFFF' : 'var(--ink-strong)',
                    borderColor: active ? '#1D4B3B' : 'var(--card-border)',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {LENGTH_INFO[m].label} · {isIt ? LENGTH_INFO[m].it : LENGTH_INFO[m].en}
                </button>
              );
            })}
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
        ) : (
          <div
            key={subcategory}
            className="oa-card-enter"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))',
              gap: '20px',
            }}
          >
            {filtered.map((entry, idx) => {
              const isFlagship = entry.kind === 'openaxes' || entry.kind === 'values';
              const chips = (isIt ? entry.chipLabels_it : entry.chipLabels_en).slice(0, 3);
              return (
              <ScrollReveal key={entry.id} delayMs={(idx % 3) * 45} style={{ height: '100%' }}>
              <article
                className="oa-card oa-card-hover"
                style={{
                  background: 'var(--card-bg)',
                  border: entry.kind === 'openaxes' ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '22px',
                  height: '100%',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '11px',
                      background: entry.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '1px',
                    }}
                  >
                    <TestBadgeIcon icon={entry.icon} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        marginBottom: '2px',
                      }}
                    >
                      <div
                        className="oa-mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '10px',
                          fontWeight: 600,
                          color: 'var(--quiet)',
                          letterSpacing: '0.05em',
                          textTransform: 'uppercase',
                          lineHeight: 1.2,
                        }}
                      >
                        <ArchiveSubcatIcon subcat={entry.subcategory} size={11} color={entry.accent} />
                        {subcatLabel(entry.subcategory)}
                      </div>
                      {isFlagship && (
                        <span
                          className="oa-mono"
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 700,
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: `${entry.accent}18`,
                            color: isDark ? '#A7F3D0' : entry.accent,
                            border: `1px solid ${entry.accent}44`,
                          }}
                        >
                          {isIt ? 'Principale' : 'Flagship'}
                        </span>
                      )}
                    </div>
                    <h2 style={{ margin: 0, fontFamily: 'var(--sans)', fontWeight: 600, fontSize: '1.12rem', lineHeight: 1.22, letterSpacing: '-0.02em', color: 'var(--ink-strong)' }}>
                      {isIt ? entry.title_it : entry.title_en}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: 'var(--quiet)', fontWeight: 400, marginTop: '3px', lineHeight: 1.35 }}>
                      {isIt ? entry.subtitle_it : entry.subtitle_en}
                    </div>
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--quiet)', lineHeight: 1.55 }}>
                  {isIt ? entry.desc_it : entry.desc_en}
                </p>

                {chips.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {chips.map((chip) => (
                      <span
                        key={chip}
                        className="oa-mono"
                        style={{
                          fontSize: '10.5px',
                          padding: '3px 8px',
                          borderRadius: '999px',
                          background: 'var(--card-soft)',
                          color: 'var(--quiet)',
                          border: '1px solid var(--card-border)',
                        }}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                {entry.kind === 'values' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto', paddingTop: '6px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px 10px',
                        borderRadius: '10px',
                        background: 'var(--card-soft)',
                        border: '1px solid var(--card-border)',
                        fontSize: '11.5px',
                        color: 'var(--quiet)',
                        fontWeight: 500,
                      }}
                    >
                      {isIt ? 'Percorso rapido · 4 passaggi' : 'Quick flowchart · 4 steps'}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLaunch(entry)}
                      className="oa-btn"
                      style={{ width: '100%', background: entry.accent, color: '#FFFFFF', fontWeight: 700, padding: '10px 14px' }}
                    >
                      {isIt ? 'Avvia OpenValues →' : 'Start OpenValues →'}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto', paddingTop: '6px' }}>
                    <div
                      role="group"
                      aria-label={isIt ? `Seleziona durata per ${entry.title_it}` : `Select depth for ${entry.title_en}`}
                      style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}
                    >
                      {LENGTH_MODES.map((m) => {
                        const isSel = lengthMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setLengthMode(m)}
                            aria-pressed={isSel}
                            style={{
                              padding: '5px 4px',
                              borderRadius: '9px',
                              border: isSel ? `1px solid ${entry.accent}` : '1px solid var(--card-border)',
                              background: isSel ? `${entry.accent}1A` : 'var(--card-soft)',
                              color: isSel ? (isDark ? '#A7F3D0' : entry.accent) : 'var(--quiet)',
                              fontSize: '11px',
                              fontWeight: isSel ? 700 : 500,
                              cursor: 'pointer',
                              lineHeight: 1.2,
                              whiteSpace: 'nowrap',
                              transition: 'border-color 0.12s ease, background-color 0.12s ease',
                            }}
                          >
                            {LENGTH_INFO[m].label} · {getQuestionCount(entry, m)}Q
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLaunch(entry, lengthMode)}
                      className="oa-btn"
                      style={{ width: '100%', background: entry.accent, color: '#FFFFFF', fontWeight: 700, padding: '10px 14px' }}
                    >
                      {isIt
                        ? `Avvia ${LENGTH_INFO[lengthMode].label} (${getQuestionCount(entry, lengthMode)} Q) →`
                        : `Start ${LENGTH_INFO[lengthMode].label} (${getQuestionCount(entry, lengthMode)} Q) →`}
                    </button>
                  </div>
                )}
              </article>
              </ScrollReveal>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}
