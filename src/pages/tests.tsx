import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Shell } from '@/components/layout/Shell';
import catalogData from '@/data/catalog/tests.json';
import type { CatalogCategory, CatalogDepth, CatalogTestDef } from '@/engine/catalog/types';
import { useOpenAxesStore } from '@/engine/state/store';
import { useLocaleStore } from '@/i18n/useLocale';

const STANDALONE_TESTS = catalogData as CatalogTestDef[];

interface MarketEntry {
  id: string;
  category: CatalogCategory;
  depth: CatalogDepth;
  accent: string;
  icon: CatalogTestDef['icon'];
  title_en: string;
  title_it: string;
  subtitle_en: string;
  subtitle_it: string;
  desc_en: string;
  desc_it: string;
  questionCount: number;
  minutes: number;
  tags: string[];
  chipLabels_en: string[];
  chipLabels_it: string[];
  kind: 'bodhi' | 'irminsul' | 'yggdrasil' | 'values' | 'catalog';
}

const FLAGSHIP_ENTRIES: MarketEntry[] = [
  {
    id: 'oa_bodhi',
    category: 'politics',
    depth: 'quick',
    accent: '#1D4B3B',
    icon: 'compass',
    title_en: 'OpenAxes Bodhi',
    title_it: 'OpenAxes Bodhi',
    subtitle_en: 'Focused 18-node branching tree',
    subtitle_it: 'Albero ramificato rapido (18 nodi)',
    desc_en: 'Fast adaptive political evaluation mapping your core axioms, 6 axes, 16 values, 54 thinkers, and 30 forms of government.',
    desc_it: 'Diagnosi politica rapida su 6 assi, 16 valori, 54 pensatori e 30 forme di governo con innesti di revisione.',
    questionCount: 18,
    minutes: 5,
    tags: ['politics', 'core', 'dag', 'bodhi', 'quick'],
    chipLabels_en: ['Sovereignty', 'Economy', 'Culture', 'Ecology'],
    chipLabels_it: ['Sovranità', 'Economia', 'Cultura', 'Ecologia'],
    kind: 'bodhi',
  },
  {
    id: 'oa_irminsul',
    category: 'politics',
    depth: 'standard',
    accent: '#1E3A5F',
    icon: 'scale',
    title_en: 'OpenAxes Irminsul',
    title_it: 'OpenAxes Irminsul',
    subtitle_en: 'Balanced 30-node thematic DAG',
    subtitle_it: 'Esplorazione bilanciata (30 nodi)',
    desc_en: 'Follows your chosen premises into deeper thematic branches across all six ideological axes with full dossier posters.',
    desc_it: 'Segue le premesse scelte lungo rami tematici più profondi con dossier completo e poster esportabile.',
    questionCount: 30,
    minutes: 8,
    tags: ['politics', 'core', 'dag', 'irminsul', 'standard'],
    chipLabels_en: ['6 Core Axes', '12 Sub-Axes', '16 Values', '18 Conflicts'],
    chipLabels_it: ['6 Assi', '12 Sottocategorie', '16 Valori', '18 Conflitti'],
    kind: 'irminsul',
  },
  {
    id: 'oa_yggdrasil',
    category: 'politics',
    depth: 'deep',
    accent: '#7B1E24',
    icon: 'book',
    title_en: 'OpenAxes Yggdrasil',
    title_it: 'OpenAxes Yggdrasil',
    subtitle_en: 'Full 48-node edge-case diagnostic',
    subtitle_it: 'Diagnosi completa (48 nodi)',
    desc_en: 'Our flagship deep evaluation with Tier-3 edge cases, continuous retroactive revision grafts, and full reasoning tree.',
    desc_it: 'La valutazione più approfondita con casi limite di terzo livello, innesti continui e albero completo.',
    questionCount: 48,
    minutes: 13,
    tags: ['politics', 'deep', 'dag', 'yggdrasil', 'full', 'comprehensive'],
    chipLabels_en: ['Full DAG', 'Revision Grafts', '54 Thinkers', '39 States'],
    chipLabels_it: ['DAG Completo', 'Innesti', '54 Pensatori', '39 Stati'],
    kind: 'yggdrasil',
  },
  {
    id: 'oa_openvalues',
    category: 'politics',
    depth: 'quick',
    accent: '#0F766E',
    icon: 'shield' as unknown as CatalogTestDef['icon'],
    title_en: 'OpenValues Decision Tree',
    title_it: 'Albero Decisionale OpenValues',
    subtitle_en: 'Fast 22-outcome branching flowchart',
    subtitle_it: 'Flusso decisionale rapido (22 esiti)',
    desc_en: 'Direct question-to-question flowchart identifying your ideology, 6 identity emblems, and matching form of government.',
    desc_it: 'Percorso rapido a bivio che individua ideologia, 6 emblemi identitari e forma di governo affine.',
    questionCount: 4,
    minutes: 2,
    tags: ['politics', 'flowchart', 'quick', 'values', 'emblems'],
    chipLabels_en: ['22 Outcomes', '6 Emblems', 'Instant Dossier'],
    chipLabels_it: ['22 Esiti', '6 Emblemi', 'Dossier Rapido'],
    kind: 'values',
  },
];

const ALL_ENTRIES: MarketEntry[] = [
  ...FLAGSHIP_ENTRIES,
  ...STANDALONE_TESTS.map((t) => ({
    id: t.id,
    category: t.category,
    depth: t.depth,
    accent: t.accent,
    icon: t.icon,
    title_en: t.title_en,
    title_it: t.title_it,
    subtitle_en: t.subtitle_en,
    subtitle_it: t.subtitle_it,
    desc_en: t.desc_en,
    desc_it: t.desc_it,
    questionCount: t.questions.length,
    minutes: t.minutes,
    tags: t.tags,
    chipLabels_en: t.axes.map((a) => a.name_en),
    chipLabels_it: t.axes.map((a) => a.name_it),
    kind: 'catalog' as const,
  })),
];

function TestBadgeIcon({ icon }: { icon: string }) {
  const props = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: '#FFFFFF', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (icon) {
    case 'coins':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M12 7v10M9 10c0-1.1 1.3-2 3-2s3 .9 3 2-1.3 2-3 2-3 .9-3 2 1.3 2 3 2 3-.9 3-2" /></svg>;
    case 'scale':
      return <svg {...props}><path d="M12 4v16M6 8h12M6 8l-2 6h4l-2-6ZM18 8l-2 6h4l-2-6ZM8 20h8" /></svg>;
    case 'globe':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></svg>;
    case 'cpu':
      return <svg {...props}><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" /></svg>;
    case 'book':
      return <svg {...props}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z" /><path d="M6 19h13" /></svg>;
    case 'leaf':
      return <svg {...props}><path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14Zm0 0 8-8" /></svg>;
    case 'crown':
      return <svg {...props}><path d="M4 17l2-9 6 4 6-4 2 9H4ZM4 20h16" /></svg>;
    case 'shield':
      return <svg {...props}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" /></svg>;
    default:
      return <svg {...props}><circle cx="12" cy="12" r="9" /><polygon points="10,10 16,8 14,14 8,16" /></svg>;
  }
}

export default function TestsHubPage() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const startSession = useOpenAxesStore((s) => s.startSession);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | CatalogCategory>('all');
  const [depth, setDepth] = useState<'all' | CatalogDepth>('all');

  const categories: { key: 'all' | CatalogCategory; label: string }[] = [
    { key: 'all', label: isIt ? 'Tutti' : 'All' },
    { key: 'politics', label: isIt ? 'Politica & Stato' : 'Politics & State' },
    { key: 'economics', label: isIt ? 'Economia' : 'Economics' },
    { key: 'ethics', label: isIt ? 'Etica & Filosofia' : 'Ethics & Philosophy' },
    { key: 'geopolitics', label: isIt ? 'Geopolitica' : 'Geopolitics' },
    { key: 'technology', label: isIt ? 'Tech & Pianeta' : 'Tech & Planet' },
    { key: 'minigame', label: isIt ? 'Mini-Giochi' : 'Mini-Games' },
  ];

  const depths: { key: 'all' | CatalogDepth; label: string }[] = [
    { key: 'all', label: isIt ? 'Tutte le durate' : 'All lengths' },
    { key: 'quick', label: isIt ? 'Rapido / Mini' : 'Quick / Mini' },
    { key: 'standard', label: isIt ? 'Standard' : 'Standard' },
    { key: 'deep', label: isIt ? 'Approfondito' : 'Deep' },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (depth !== 'all' && entry.depth !== depth) return false;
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
  }, [query, category, depth]);

  const handleLaunch = (entry: MarketEntry) => {
    if (entry.kind === 'bodhi' || entry.kind === 'irminsul' || entry.kind === 'yggdrasil') {
      startSession(entry.kind);
      void router.push('/evaluate');
    } else if (entry.kind === 'values') {
      void router.push('/values');
    } else {
      void router.push(`/play?id=${entry.id}`);
    }
  };

  const depthBadge = (d: CatalogDepth, cat: CatalogCategory) => {
    if (cat === 'minigame') return isIt ? 'MINI-GIOCO' : 'MINI-GAME';
    if (d === 'quick') return isIt ? 'RAPIDO' : 'QUICK';
    if (d === 'deep') return isIt ? 'PROFONDO' : 'DEEP';
    return 'STANDARD';
  };

  return (
    <Shell>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Solid Flat Hub Banner */}
        <section
          style={{
            background: '#1D4B3B',
            color: '#FFFFFF',
            borderRadius: '20px',
            padding: 'clamp(24px, 4vw, 40px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div>
            <span className="oa-mono" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', color: '#D1FAE5' }}>
              {isIt ? 'MARKETPLACE DIAGNOSTICO OPEN SOURCE' : 'OPEN-SOURCE DIAGNOSTIC MARKETPLACE'}
            </span>
            <h1 className="oa-serif" style={{ margin: '6px 0 8px', fontSize: 'clamp(30px, 4.5vw, 46px)', color: '#FFFFFF' }}>
              {isIt ? 'Catalogo ' : 'Test '}
              <em>{isIt ? 'Test & Mini-Giochi' : 'Hub'}</em>
            </h1>
            <p style={{ margin: 0, maxWidth: '640px', color: '#E2ECE6', fontSize: '0.98rem' }}>
              {isIt
                ? `${ALL_ENTRIES.length} percorsi giocabili divisi per categoria: politica, economia, etica, geopolitica, tecnologia e mini-giochi rapidi. Tutto gira localmente e con scelte di premessa ragionate.`
                : `${ALL_ENTRIES.length} playable evaluations organized by category: politics, economics, ethics, geopolitics, technology, and rapid mini-games. 100% local premise-choice scoring.`}
            </p>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isIt
                ? 'Cerca un test (es. economia, etica, IA, carrello, geopolitica, repubblica)…'
                : 'Search tests (e.g. economics, ethics, AI, trolley, geopolitics, republic)…'
            }
            style={{
              width: '100%',
              maxWidth: '580px',
              padding: '12px 18px',
              borderRadius: '999px',
              border: '2px solid #FFFFFF',
              background: '#FFFFFF',
              color: '#111827',
              fontSize: '14.5px',
              outline: 'none',
            }}
          />
        </section>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {categories.map((c) => {
              const active = category === c.key;
              const count =
                c.key === 'all'
                  ? ALL_ENTRIES.length
                  : ALL_ENTRIES.filter((e) => e.category === c.key).length;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  className="oa-btn"
                  style={{
                    padding: '7px 14px',
                    fontSize: '13px',
                    background: active ? '#1D4B3B' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#1F2937',
                    borderColor: active ? '#1D4B3B' : '#CFD5CC',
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

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            <span className="oa-mono" style={{ fontSize: '11.5px', color: 'var(--quiet)' }}>
              {isIt ? 'Durata:' : 'Length:'}
            </span>
            {depths.map((d) => {
              const active = depth === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  className="oa-pill"
                  onClick={() => setDepth(d.key)}
                  style={{
                    cursor: 'pointer',
                    background: active ? '#2F322F' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#4B5563',
                    borderColor: active ? '#2F322F' : '#CFD5CC',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Test Cards Grid */}
        {filtered.length === 0 ? (
          <div className="oa-card" style={{ background: '#FFFFFF', textAlign: 'center', padding: '2.5rem' }}>
            <strong style={{ display: 'block', marginBottom: '6px' }}>
              {isIt ? 'Nessun test corrisponde alla ricerca' : 'No tests match your search'}
            </strong>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setDepth('all');
              }}
            >
              {isIt ? 'Mostra tutti i test' : 'Show all tests'}
            </button>
          </div>
        ) : (
          <div className="oa-grid-3">
            {filtered.map((entry) => (
              <article
                key={entry.id}
                className="oa-card oa-card-hover"
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #D4DAD1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: entry.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <TestBadgeIcon icon={entry.icon} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                    <span
                      className="oa-mono"
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '999px',
                        background: entry.accent,
                        color: '#FFFFFF',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {depthBadge(entry.depth, entry.category)}
                    </span>
                    <span className="oa-mono" style={{ fontSize: '11px', color: '#6B7280' }}>
                      {entry.questionCount} Q · ~{entry.minutes} min
                    </span>
                  </div>
                </div>

                <div>
                  <h2 style={{ margin: '0 0 3px', fontSize: '1.12rem', color: '#111827' }}>
                    {isIt ? entry.title_it : entry.title_en}
                  </h2>
                  <div style={{ fontSize: '0.82rem', color: '#6B7280', fontWeight: 600 }}>
                    {isIt ? entry.subtitle_it : entry.subtitle_en}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.88rem', color: '#374151', lineHeight: 1.5, flex: 1 }}>
                  {isIt ? entry.desc_it : entry.desc_en}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {(isIt ? entry.chipLabels_it : entry.chipLabels_en).slice(0, 4).map((lbl) => (
                    <span
                      key={lbl}
                      className="oa-mono"
                      style={{
                        fontSize: '10px',
                        padding: '3px 7px',
                        borderRadius: '6px',
                        background: '#EFF2EC',
                        color: '#374151',
                      }}
                    >
                      {lbl}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleLaunch(entry)}
                  className="oa-btn"
                  style={{
                    width: '100%',
                    background: entry.accent,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    marginTop: '4px',
                  }}
                >
                  {isIt ? 'Avvia Test →' : 'Start Test →'}
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
