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
  Shield,
  Sprout,
  Users,
  Zap,
} from 'lucide-react';
import { Shell } from '@/components/layout/Shell';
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
        {/* Clean Solid Archive Header */}
        <section
          style={{
            background: 'var(--dark-band)',
            color: '#FFFFFF',
            borderRadius: '20px',
            padding: 'clamp(22px, 4vw, 36px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div>
            <h1 className="oa-serif" style={{ margin: '0 0 6px', fontSize: 'clamp(30px, 4.5vw, 44px)', color: '#FFFFFF' }}>
              {isIt ? 'Archivio ' : 'Test '}
              <em style={{ color: '#A7F3D0' }}>{isIt ? 'Test' : 'Archive'}</em>
            </h1>
            <p style={{ margin: 0, maxWidth: '620px', color: '#E2ECE6', fontSize: '0.96rem' }}>
              {isIt
                ? `${ALL_ENTRIES.length} test divisi per categoria. Ogni test si può avviare in modalità Bodhi (breve), Irminsul (standard) o Yggdrasil (lunga).`
                : `${ALL_ENTRIES.length} tests organized by topic. Every test supports Bodhi (short), Irminsul (standard), and Yggdrasil (deep).`}
            </p>
          </div>

          <input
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
              maxWidth: '520px',
              padding: '11px 16px',
              borderRadius: '999px',
              border: isDark ? '1px solid rgba(167, 243, 208, 0.3)' : '1px solid rgba(255, 255, 255, 0.45)',
              background: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
              color: isDark ? '#F3F7F4' : '#17221D',
              fontSize: '14px',
              outline: 'none',
            }}
          />
        </section>

        {/* Subcategory & Length Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
                  {c.label}{' '}
                  <span className="oa-mono" style={{ opacity: 0.72, fontSize: '11px' }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span className="oa-mono" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-strong)' }}>
              {isIt ? 'Lunghezza predefinita:' : 'Default length:'}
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
                    background: active ? '#1D4B3B' : 'var(--card-bg)',
                    color: active ? '#FFFFFF' : 'var(--quiet)',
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
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))',
              gap: '20px',
            }}
          >
            {filtered.map((entry) => (
              <article
                key={entry.id}
                className="oa-card oa-card-hover"
                style={{
                  background: 'var(--card-bg)',
                  border: entry.kind === 'openaxes' ? '1.5px solid var(--accent-em)' : '1px solid var(--card-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '22px',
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
                      className="oa-mono"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '10px',
                        fontWeight: 600,
                        color: 'var(--quiet)',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                        lineHeight: 1.2,
                        marginBottom: '2px',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '999px',
                          background: entry.accent,
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                      />
                      {subcatLabel(entry.subcategory)}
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

                {entry.kind === 'values' ? (
                  <button
                    type="button"
                    onClick={() => handleLaunch(entry)}
                    className="oa-btn"
                    style={{ width: '100%', marginTop: 'auto', background: entry.accent, color: '#FFFFFF', fontWeight: 600, padding: '10px 14px' }}
                  >
                    {isIt ? 'Avvia →' : 'Start →'}
                  </button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: 'auto', paddingTop: '6px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {LENGTH_MODES.map((m) => {
                        const isSel = lengthMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handleLaunch(entry, m)}
                            style={{
                              padding: '9px 6px',
                              borderRadius: '10px',
                              border: isSel ? `1.5px solid ${entry.accent}` : '1px solid var(--card-border)',
                              background: isSel ? entry.accent : 'var(--card-soft)',
                              color: isSel ? '#FFFFFF' : 'var(--ink-strong)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              lineHeight: 1.25,
                            }}
                          >
                            <span>{LENGTH_INFO[m].label}</span>
                            <span style={{ fontSize: '10.5px', opacity: 0.82, fontWeight: 400 }}>
                              {getQuestionCount(entry, m)} Q
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
