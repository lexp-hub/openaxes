import { useEffect, useState } from 'react';
import systemsData from '@/data/countries/systems.json';
import movementsData from '@/data/movements/movements.json';
import { AnchorMatch, AxisName, CORE_AXES_ORDER } from '@/engine/dag/types';
import {
  ComparePayload,
  computeVectorMatchPct,
  decodeCompareHash,
  encodeCompareHash,
  projectToCompass,
} from '@/engine/math/projection';
import { AXIS_IT, AXIS_PL, L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { MiniFlag } from './IdentityEmblemBadge';

interface CountrySystem {
  id: string;
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  system_en: string;
  system_it: string;
  vector: Partial<Record<AxisName, number>>;
  alignment_en: string;
  alignment_it: string;
  friction_en: string;
  friction_it: string;
}

interface MovementEntry {
  id: string;
  flag_colors?: string[];
  region: 'italia_eu' | 'global' | 'historical';
  name_en: string;
  name_it: string;
  summary_en: string;
  summary_it: string;
  vector: Partial<Record<AxisName, number>>;
}

interface ExploreAffinitiesProps {
  mode: string;
  positions: Float64Array;
  doubt: Float64Array;
  rankedAnchors: AnchorMatch[];
}

const SYSTEMS = systemsData as CountrySystem[];
const MOVEMENTS = movementsData as MovementEntry[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

type TabKey = 'thinkers' | 'countries' | 'movements' | 'compare';
type RegionFilter = 'all' | 'italia_eu' | 'global' | 'historical';

export function ExploreAffinities({
  mode,
  positions,
  doubt,
  rankedAnchors,
}: ExploreAffinitiesProps) {
  const locale = useLocaleStore((s) => s.locale);
  const axisLabel = (axis: AxisName) => L(locale, axis, AXIS_IT[axis].name, AXIS_PL[axis].name);

  const [tab, setTab] = useState<TabKey>('thinkers');
  const [region, setRegion] = useState<RegionFilter>('all');
  const [copied, setCopied] = useState(false);
  const [peer, setPeer] = useState<ComparePayload | null>(null);
  const [pasteInput, setPasteInput] = useState('');
  const [pasteError, setPasteError] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogTargetId, setCatalogTargetId] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const parsed = decodeCompareHash(window.location.hash);
    if (parsed) {
      setPeer(parsed);
      setTab('compare');
    }
  }, []);

  const rankedSystems = SYSTEMS.map((s) => ({
    ...s,
    ...computeVectorMatchPct(positions, doubt, s.vector),
  })).sort((a, b) => a.distance - b.distance);

  const rankedMovements = MOVEMENTS.filter(
    (m) => region === 'all' || m.region === region
  )
    .map((m) => ({
      ...m,
      ...computeVectorMatchPct(positions, doubt, m.vector),
    }))
    .sort((a, b) => a.distance - b.distance);

  const handleCopyCompareLink = async () => {
    if (typeof window === 'undefined') return;
    const hash = encodeCompareHash(positions, doubt, mode);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.location.hash = hash;
    }
  };

  const handlePasteCompare = () => {
    const raw = pasteInput.trim();
    const hashIdx = raw.indexOf('#compare=');
    const hashStr = hashIdx >= 0 ? raw.slice(hashIdx) : raw.startsWith('compare=') ? `#${raw}` : `#compare=${raw}`;
    const parsed = decodeCompareHash(hashStr);
    if (parsed) {
      setPeer(parsed);
      setPasteError(false);
    } else {
      setPasteError(true);
    }
  };

  // Unified searchable catalog entries for direct side-by-side comparison
  const catalogEntries = [
    ...rankedAnchors.map((m) => ({
      id: `anchor:${m.anchor.anchor_id}`,
      type: L(locale, 'Thinker', 'Pensatore', 'Myśliciel'),
      label: `${m.anchor.thinker_name} — ${m.anchor.label}`,
      vector: m.anchor.target_vector,
    })),
    ...SYSTEMS.map((s) => ({
      id: `sys:${s.id}`,
      type: L(locale, 'Country', 'Sistema', 'Kraj'),
      label: locale === 'it' ? s.name_it : s.name_en,
      vector: s.vector,
    })),
    ...MOVEMENTS.map((m) => ({
      id: `mov:${m.id}`,
      type: L(locale, 'Movement', 'Movimento', 'Ruch'),
      label: locale === 'it' ? m.name_it : m.name_en,
      vector: m.vector,
    })),
  ];
  const filteredCatalog = catalogQuery.trim()
    ? catalogEntries.filter((e) => e.label.toLowerCase().includes(catalogQuery.trim().toLowerCase())).slice(0, 8)
    : [];
  const selectedCatalog = catalogEntries.find((e) => e.id === catalogTargetId) ?? null;

  const myCompass = projectToCompass(positions);
  const peerCompass = peer ? projectToCompass(new Float64Array(peer.p)) : null;

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'thinkers', label: L(locale, 'Thinkers', 'Pensatori', 'Myśliciele') },
    { key: 'countries', label: L(locale, 'Countries & Systems', 'Paesi & Sistemi', 'Kraje i systemy') },
    { key: 'movements', label: L(locale, 'Movements & Parties', 'Movimenti & Partiti', 'Ruchy i partie') },
    { key: 'compare', label: L(locale, 'Compare', 'Confronta', 'Porównaj') },
  ];

  return (
    <section
      className="oa-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.15rem',
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '24px' }}>
            {L(locale, 'Explore Affinities', 'Esplora Affinità', 'Odkryj zbieżności')}
          </h3>
          <p className="oa-muted" style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
            {L(
              locale,
              '0–100% scale: 6-axis average proximity (100% = identical, 50% = halfway, 0% = opposite), always sorted highest first.',
              'Scala 0–100%: vicinanza media sui 6 assi (100% = identico, 50% = metà strada, 0% = opposto), ordinata sempre in modo decrescente.',
              'Skala 0–100%: średnie dopasowanie na 6 osiach (100% = identyczne, 50% = w połowie drogi, 0% = przeciwne), sortowane malejąco.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className="oa-btn"
                style={{
                  padding: '6px 14px',
                  fontSize: '13px',
                  background: active ? 'var(--btn-primary-bg)' : 'var(--card-soft)',
                  color: active ? 'var(--btn-primary-fg)' : 'var(--ink-strong)',
                  borderColor: active ? 'var(--btn-primary-bg)' : 'var(--card-border)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Thinkers */}
      {tab === 'thinkers' && (
        <div className="oa-grid-2">
          {rankedAnchors.slice(0, 6).map((match, idx) => (
            <div
              key={match.anchor.anchor_id}
              style={{
                padding: '0.85rem',
                borderRadius: '14px',
                background: 'var(--card-soft)',
                border: idx === 0 ? '1.5px solid var(--accent-em)' : 'none',
                display: 'flex',
                gap: '0.9rem',
                alignItems: 'center',
              }}
            >
              <img
                src={`${BASE_PATH}/portraits/${match.anchor.anchor_id}.jpg`}
                alt={match.anchor.thinker_name}
                width={54}
                height={54}
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <strong>
                    {match.anchor.thinker_name} · {match.anchor.label}
                  </strong>
                  <span className="oa-mono" style={{ fontWeight: 700 }}>
                    {Math.round(match.confidenceScore)}%
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--quiet)' }}>
                  {match.anchor.thinker_role} · {match.anchor.school_of_thought}
                </div>
                <div className="oa-mono" style={{ fontSize: '0.72rem', color: 'var(--quiet)', marginTop: '0.2rem' }}>
                  {match.anchor.primary_texts[0]}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Countries & Systems */}
      {tab === 'countries' && (
        <div className="oa-grid-2">
          {rankedSystems.slice(0, 6).map((sys, idx) => (
            <div
              key={sys.id}
              style={{
                padding: '0.95rem 1.05rem',
                borderRadius: '14px',
                background: 'var(--card-soft)',
                border: idx === 0 ? '1.5px solid var(--accent-em)' : 'none',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <MiniFlag id={sys.id} colors={sys.flag_colors} width={24} height={16} />
                  <strong>{locale === 'it' ? sys.name_it : sys.name_en}</strong>
                </div>
                <span className="oa-mono" style={{ fontWeight: 700 }}>
                  {Math.round(sys.fitPct)}%
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginBottom: '6px' }}>
                {locale === 'it' ? sys.system_it : sys.system_en}
              </div>
              <div style={{ fontSize: '0.82rem' }}>
                <strong>{L(locale, 'Alignment:', 'Allineamento:', 'Zbieżność:')}</strong>{' '}
                {locale === 'it' ? sys.alignment_it : sys.alignment_en}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--quiet)', marginTop: '2px' }}>
                <strong>{L(locale, 'Friction:', 'Attrito:', 'Napięcie:')}</strong>{' '}
                {locale === 'it' ? sys.friction_it : sys.friction_en}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Movements & Parties with Regional Filter */}
      {tab === 'movements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            <span className="oa-mono" style={{ fontSize: '12px', color: 'var(--quiet)' }}>
              {L(locale, 'Region:', 'Filtro regionale:', 'Region:')}
            </span>
            {(
              [
                ['all', L(locale, 'All', 'Tutti', 'Wszystkie')],
                ['italia_eu', L(locale, 'Italy & Europe', 'Italia & Europa', 'Włochy i Europa')],
                ['global', L(locale, 'Global', 'Globale', 'Globalne')],
                ['historical', L(locale, 'Historical', 'Storici', 'Historyczne')],
              ] as [RegionFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="oa-pill"
                onClick={() => setRegion(key)}
                style={{
                  cursor: 'pointer',
                  borderColor: region === key ? 'var(--ink)' : 'var(--hair)',
                  color: region === key ? 'var(--ink)' : 'var(--quiet)',
                  fontWeight: region === key ? 700 : 400,
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="oa-grid-2">
            {rankedMovements.slice(0, 6).map((mov, idx) => (
              <div
                key={mov.id}
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: '14px',
                  background: 'var(--card-soft)',
                  border: idx === 0 ? '1.5px solid var(--accent-em)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <MiniFlag id={mov.id} colors={mov.flag_colors} width={22} height={15} />
                    <strong>{locale === 'it' ? mov.name_it : mov.name_en}</strong>
                  </div>
                  <span className="oa-mono" style={{ fontWeight: 700 }}>
                    {Math.round(mov.fitPct)}%
                  </span>
                </div>
                <p className="oa-muted" style={{ margin: '4px 0 0', fontSize: '0.84rem' }}>
                  {locale === 'it' ? mov.summary_it : mov.summary_en}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Compare two users via URL hash + Catalog comparative analysis */}
      {tab === 'compare' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Friend Link Compare */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '14px',
              background: 'var(--card-soft)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <button type="button" className="oa-btn oa-btn-primary" onClick={handleCopyCompareLink}>
                {copied
                  ? L(locale, 'Link copied ✓', 'Link copiato ✓', 'Link skopiowany ✓')
                  : L(locale, 'Copy compare link', 'Copia link confronto', 'Kopiuj link porównania')}
              </button>
              <span className="oa-muted" style={{ fontSize: '0.84rem' }}>
                {L(
                  locale,
                  'Share your URL or paste a friend’s link below to overlay both profiles.',
                  'Condividi l’URL o incolla il link di un amico qui sotto per sovrapporre i due profili.',
                  'Udostępnij URL lub wklej link znajomego poniżej, aby nałożyć oba profile.'
                )}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                value={pasteInput}
                onChange={(e) => {
                  setPasteInput(e.target.value);
                  if (pasteError) setPasteError(false);
                }}
                placeholder={L(locale, 'Paste friend’s #compare=... link', 'Incolla link #compare=... di un amico', 'Wklej link #compare=... znajomego')}
                style={{
                  flex: '1 1 240px',
                  minWidth: 0,
                  padding: '9px 13px',
                  borderRadius: '999px',
                  border: '1px solid var(--hair-strong)',
                  background: 'var(--card-bg)',
                  color: 'var(--ink)',
                  fontSize: '13.5px',
                }}
              />
              <button
                type="button"
                className="oa-btn oa-btn-secondary"
                style={{ padding: '8px 14px', fontSize: '13px', fontWeight: 600 }}
                onClick={handlePasteCompare}
              >
                {L(locale, 'Compare →', 'Confronta →', 'Porównaj →')}
              </button>
            </div>
            {pasteError && (
              <span style={{ fontSize: '0.8rem', color: '#B45309' }}>
                {L(
                  locale,
                  'Invalid compare link. Make sure it includes #compare=...',
                  'Link di confronto non valido. Verifica che contenga #compare=...',
                  'Nieprawidłowy link porównania. Upewnij się, że zawiera #compare=...'
                )}
              </span>
            )}

            {peer && peerCompass && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
                <div className="oa-mono" style={{ fontSize: '0.8rem', color: 'var(--quiet)' }}>
                  {L(locale, 'Comparing with shared profile:', 'Confronto attivo:', 'Porównanie z profilem:')} ({peer.m}) ·{' '}
                  {L(locale, 'You', 'Tu', 'Ty')}: ({myCompass.x.toFixed(0)}, {myCompass.y.toFixed(0)}) vs{' '}
                  {L(locale, 'Peer', 'Altro', 'Drugi')}: ({peerCompass.x.toFixed(0)}, {peerCompass.y.toFixed(0)})
                </div>

                <div className="oa-grid-2">
                  {CORE_AXES_ORDER.map((axis, idx) => {
                    const mine = positions[idx] ?? 0;
                    const theirs = peer.p[idx] ?? 0;
                    const delta = Math.abs(mine - theirs);
                    const label = axisLabel(axis);
                    return (
                      <div
                        key={axis}
                        style={{
                          padding: '0.75rem 0.9rem',
                          borderRadius: '12px',
                          background: 'var(--card-bg)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.84rem',
                        }}
                      >
                        <strong>{label}</strong>
                        <span className="oa-mono">
                          {mine >= 0 ? `+${mine.toFixed(0)}` : mine.toFixed(0)} vs{' '}
                          {theirs >= 0 ? `+${theirs.toFixed(0)}` : theirs.toFixed(0)}{' '}
                          <span style={{ color: 'var(--quiet)' }}>(Δ {delta.toFixed(0)})</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Direct Catalog Comparative Analysis */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '14px',
              background: 'var(--card-soft)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div>
              <strong style={{ fontSize: '0.96rem', color: 'var(--ink-strong)' }}>
                {L(locale, 'Compare against the Atlas', 'Analisi comparativa con l’Atlante', 'Porównaj z Atlasem')}
              </strong>
              <p className="oa-muted" style={{ margin: '2px 0 0', fontSize: '0.82rem' }}>
                {L(
                  locale,
                  'Compare your 6 axes head-to-head with any thinker, country, or movement.',
                  'Confronta i tuoi 6 assi con qualsiasi pensatore, paese o movimento.',
                  'Porównaj swoje 6 osi z dowolnym myślicielem, krajem lub ruchem.'
                )}
              </p>
            </div>

            <input
              type="search"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder={L(locale, 'Search e.g. Keynes, Switzerland, Chomsky…', 'Cerca es. Keynes, Svizzera, Chomsky…', 'Szukaj np. Keynes, Szwajcaria, Chomsky…')}
              style={{
                padding: '9px 13px',
                borderRadius: '999px',
                border: '1px solid var(--hair-strong)',
                background: 'var(--card-bg)',
                color: 'var(--ink)',
                fontSize: '13.5px',
              }}
            />

            {filteredCatalog.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {filteredCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="oa-pill"
                    onClick={() => {
                      setCatalogTargetId(item.id);
                      setCatalogQuery('');
                    }}
                    style={{
                      cursor: 'pointer',
                      background: catalogTargetId === item.id ? 'var(--btn-primary-bg)' : 'var(--card-bg)',
                      color: catalogTargetId === item.id ? 'var(--btn-primary-fg)' : 'var(--ink)',
                    }}
                  >
                    {item.label} <span style={{ opacity: 0.65, fontSize: '0.7rem' }}>· {item.type}</span>
                  </button>
                ))}
              </div>
            )}

            {selectedCatalog && (() => {
              const overall = computeVectorMatchPct(positions, doubt, selectedCatalog.vector);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.94rem', color: 'var(--ink-strong)' }}>
                      {selectedCatalog.label}
                    </strong>
                    <span className="oa-pill" style={{ background: 'var(--btn-primary-bg)', borderColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)', fontWeight: 700 }}>
                      {Math.round(overall.fitPct)}% {L(locale, 'match', 'affinità', 'zgodność')}
                    </span>
                  </div>
                  <div className="oa-grid-2">
                    {CORE_AXES_ORDER.map((axis, idx) => {
                      const mine = positions[idx] ?? 0;
                      const theirs = selectedCatalog.vector[axis] ?? 0;
                      const delta = Math.abs(mine - theirs);
                      const label = axisLabel(axis);
                      return (
                        <div
                          key={axis}
                          style={{
                            padding: '0.75rem 0.9rem',
                            borderRadius: '12px',
                            background: 'var(--card-bg)',
                            border: '1px solid var(--card-border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.84rem',
                          }}
                        >
                          <strong>{label}</strong>
                          <span className="oa-mono">
                            {mine >= 0 ? `+${mine.toFixed(0)}` : mine.toFixed(0)} vs{' '}
                            {theirs >= 0 ? `+${theirs.toFixed(0)}` : theirs.toFixed(0)}{' '}
                            <span style={{ color: 'var(--quiet)' }}>(Δ {delta.toFixed(0)})</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
