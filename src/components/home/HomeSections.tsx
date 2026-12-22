import Link from 'next/link';
import {
  BookOpen,
  Compass,
  GitBranch,
  Globe,
  Share2,
  Users,
} from 'lucide-react';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const FEATURE_ICONS = [Compass, Globe, Users, BookOpen, GitBranch, Share2];

export function HomePortraitSection() {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].portrait;

  return (
    <section className="oa-home-sec" style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '16px 40px',
          alignItems: 'end',
          marginBottom: '34px',
        }}
      >
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
        >
          {t.titleStart}
          <em>{t.titleEm}</em>.
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.58 }}>
          {t.subtitle}
        </p>
      </div>

      <div className="oa-portrait-grid">
        {t.features.map((feat, idx) => {
          const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
          return (
            <div key={feat.title} style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px' }}>
                <span
                  style={{
                    color: '#1D4B3B',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#17221D', lineHeight: 1.25 }}>
                  {feat.title}
                </h3>
              </div>
              <p className="oa-muted" style={{ margin: 0, fontSize: '13.8px', lineHeight: 1.54, paddingLeft: '28px' }}>
                {feat.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomeHowItWorksBand() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].how;

  return (
    <section className="oa-band-full-dark">
      <div className="oa-band-full-inner">
        <span
          className="oa-mono"
          style={{
            display: 'inline-block',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.09em',
            color: '#A7F3D0',
            marginBottom: '10px',
          }}
        >
          {isIt ? '— COME FUNZIONA' : '— HOW IT WORKS'}
        </span>
        <h2
          className="oa-serif"
          style={{ margin: '0 0 12px', fontSize: 'clamp(28px, 3.8vw, 44px)', lineHeight: 1.08, color: '#FFFFFF' }}
        >
          {isIt ? (
            <>
              Come funziona <em>OpenAxes</em>.
            </>
          ) : (
            <>
              How <em>OpenAxes</em> works.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 38px', maxWidth: '580px', fontSize: '15.5px', lineHeight: 1.55 }}>
          {t.subtitle}
        </p>

        <div className="oa-grid-3" style={{ gap: '28px' }}>
          {t.steps.map((s) => (
            <div
              key={s.n}
              style={{
                borderTop: '1px solid rgba(232, 236, 230, 0.2)',
                paddingTop: '18px',
              }}
            >
              <span
                className="oa-mono"
                style={{ fontSize: '12px', fontWeight: 700, color: '#A7F3D0', display: 'block', marginBottom: '10px' }}
              >
                {s.n}
              </span>
              <h3 style={{ margin: '0 0 8px', fontSize: '19px', fontWeight: 700, color: '#FFFFFF' }}>
                {s.t}
              </h3>
              <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55 }}>
                {s.d}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const SPECTRUM_TILES = [
  {
    color: '#9E3B3B',
    bg: '#F5ECEB',
    title_en: 'Radical Left',
    title_it: 'Sinistra radicale',
    desc_en: 'Eco-communism, council democracy, and collective planning beyond capitalism.',
    desc_it: 'Eco-comunismo, democrazia consiliare e pianificazione comune oltre il capitalismo.',
  },
  {
    color: '#236B4E',
    bg: '#EBF3EE',
    title_en: 'Left',
    title_it: 'Sinistra',
    desc_en: 'Social democracy, universal welfare, progressive taxation, and labor rights.',
    desc_it: 'Socialdemocrazia, welfare universale, fiscalità progressiva e tutela del lavoro.',
  },
  {
    color: '#5B736C',
    bg: '#EDF1EF',
    title_en: 'Center',
    title_it: 'Centro',
    desc_en: 'Social-market balance, institutional reform, pluralism, and mixed economy.',
    desc_it: 'Equilibrio sociale di mercato, riformismo istituzionale e pluralismo civico.',
  },
  {
    color: '#2F5A8A',
    bg: '#EBF0F5',
    title_en: 'Right',
    title_it: 'Destra',
    desc_en: 'Free markets, fiscal discipline, liberal-conservatism, and property rights.',
    desc_it: 'Mercati aperti, rigore fiscale, liberismo conservatore e proprietà privata.',
  },
  {
    color: '#35416E',
    bg: '#ECEEF4',
    title_en: 'Conservatism',
    title_it: 'Conservatorismo',
    desc_en: 'Traditional continuity, civic order, national cohesion, and institutional prudence.',
    desc_it: 'Continuità tradizionale, ordine civico, coesione nazionale e prudenza istituzionale.',
  },
  {
    color: '#6B508A',
    bg: '#F1EEF5',
    title_en: 'Heterodox Currents',
    title_it: 'Correnti eterodosse',
    desc_en: 'Distributism, Georgism, corporativism, national-syndicalism, and guild models.',
    desc_it: 'Distributismo, georgismo, sindacalismo nazionale e tradizioni corporative.',
  },
  {
    color: '#A6762C',
    bg: '#F5F1E8',
    title_en: 'Libertarian',
    title_it: 'Libertario',
    desc_en: 'Minarchism, civil liberties, voluntary exchange, and strictly limited authority.',
    desc_it: 'Minarchismo, libertà civili, scambio volontario e potere pubblico minimo.',
  },
  {
    color: '#4D544F',
    bg: '#EEEFED',
    title_en: 'Anarchist',
    title_it: 'Anarchico',
    desc_en: 'Mutualism, syndicalism, municipalist commons, and stateless federalism.',
    desc_it: 'Mutualismo, anarco-sindacalismo, beni comuni e federalismo senza Stato.',
  },
];

export function HomeSpectrumSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  return (
    <section className="oa-home-sec" style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}>
      <div style={{ maxWidth: '640px', marginBottom: '22px' }}>
        <h2
          className="oa-serif"
          style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
        >
          {isIt ? (
            <>
              Scopri lo <em>spettro politico</em>.
            </>
          ) : (
            <>
              Explore the <em>political spectrum</em>.
            </>
          )}
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.56 }}>
          {isIt
            ? 'Oltre l’asse destra-sinistra: OpenAxes mappa otto grandi famiglie politiche, incluse tradizioni storiche, federaliste ed eterodosse.'
            : 'Beyond left and right: OpenAxes maps eight broad political families, including historical, federalist, and heterodox traditions.'}
        </p>
      </div>

      {/* Thin 8-segment muted botanical bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
          height: '6px',
          borderRadius: '999px',
          overflow: 'hidden',
          marginBottom: '18px',
        }}
        aria-hidden="true"
      >
        {SPECTRUM_TILES.map((tile) => (
          <div key={tile.title_en} style={{ background: tile.color }} />
        ))}
      </div>

      <div className="oa-spectrum-grid">
        {SPECTRUM_TILES.map((tile) => (
          <Link
            key={tile.title_en}
            href="/atlas"
            className="oa-card-hover"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '16px 17px',
              borderRadius: '16px',
              background: tile.bg,
              border: '1px solid rgba(23, 34, 29, 0.11)',
              minWidth: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '3px',
                  background: tile.color,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <strong style={{ fontSize: '14.5px', color: '#17221D', lineHeight: 1.25 }}>
                {isIt ? tile.title_it : tile.title_en}
              </strong>
            </div>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.48, color: '#4A524C' }}>
              {isIt ? tile.desc_it : tile.desc_en}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

const BENCHMARK_ROWS = [
  { mode: 'Bodhi', nodes: 30, rawTop3: 60, normTop3: 100, familyTop1: 70, exactTop1: 50 },
  { mode: 'Irminsul', nodes: 72, rawTop3: 50, normTop3: 100, familyTop1: 90, exactTop1: 60 },
  { mode: 'Yggdrasil', nodes: 135, rawTop3: 40, normTop3: 100, familyTop1: 90, exactTop1: 80 },
];

export function HomeAccuracySection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  // SVG chart geometry (viewBox 640×250)
  const plotLeft = 56;
  const plotTop = 26;
  const plotW = 556;
  const plotH = 172;
  const yFor = (pct: number) => plotTop + plotH - (pct / 100) * plotH;
  const groupW = plotW / BENCHMARK_ROWS.length;

  return (
    <section
      id="accuracy"
      className="oa-home-sec"
      style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '16px 36px',
          alignItems: 'end',
          marginBottom: '22px',
        }}
      >
        <div>
          <span
            className="oa-mono"
            style={{
              display: 'inline-block',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#1D4B3B',
              marginBottom: '6px',
            }}
          >
            {isIt ? '— BENCHMARK SCIENTIFICO VERIFICATO' : '— VERIFIED SCIENTIFIC BENCHMARK'}
          </span>
          <h2
            className="oa-serif"
            style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
          >
            {isIt ? (
              <>
                Accuratezza verificata su <em>10 ideologie</em>.
              </>
            ) : (
              <>
                Verified accuracy across <em>10 ideologies</em>.
              </>
            )}
          </h2>
        </div>
        <p className="oa-muted" style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55 }}>
          {isIt
            ? 'Test automatico eseguito con profili simulati tratti da letteratura accademica (Stanford Encyclopedia of Philosophy, Scuola di Friburgo, Modello Nordico, Rerum Novarum, Marx in the Anthropocene).'
            : 'Automated test suite simulating profiles grounded in academic scholarship (Stanford Encyclopedia of Philosophy, Freiburg School, Nordic Model, Rerum Novarum, Marx in the Anthropocene).'}
        </p>
      </div>

      {/* 3 KPI highlights */}
      <div className="oa-grid-3" style={{ gap: '14px', marginBottom: '18px' }}>
        <div
          className="oa-card"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(23, 34, 29, 0.13)',
            padding: '18px 20px',
          }}
        >
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#1D4B3B', lineHeight: 1.1 }}>
            100%
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827', marginTop: '4px' }}>
            {isIt ? 'Famiglia corretta in Top-3' : 'Correct family in Top-3'}
          </div>
          <div className="oa-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
            {isIt ? '10/10 su Bodhi, Irminsul e Yggdrasil' : '10/10 on Bodhi, Irminsul & Yggdrasil'}
          </div>
        </div>

        <div
          className="oa-card"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(23, 34, 29, 0.13)',
            padding: '18px 20px',
          }}
        >
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#1D4B3B', lineHeight: 1.1 }}>
            90%
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827', marginTop: '4px' }}>
            {isIt ? 'Match #1 nella stessa corrente' : '#1 match in same current'}
          </div>
          <div className="oa-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
            {isIt ? '9/10 su Irminsul (72) e Yggdrasil (135)' : '9/10 on Irminsul (72) & Yggdrasil (135)'}
          </div>
        </div>

        <div
          className="oa-card"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(23, 34, 29, 0.13)',
            padding: '18px 20px',
          }}
        >
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#1D4B3B', lineHeight: 1.1 }}>
            0%
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827', marginTop: '4px' }}>
            {isIt ? 'Saturazione degli assi moderati' : 'Moderate-axis clipping'}
          </div>
          <div className="oa-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
            {isIt ? 'Normalizzazione direzionale su 6 assi' : 'Directional normalization across 6 axes'}
          </div>
        </div>
      </div>

      {/* Main Chart Card */}
      <div
        className="oa-card"
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(23, 34, 29, 0.13)',
          padding: '20px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <strong style={{ fontSize: '15px', color: '#111827' }}>
            {isIt
              ? 'Accuratezza Top-3: somma grezza classica vs. motore OpenAxes calibrato'
              : 'Top-3 Accuracy: flat additive scoring vs. calibrated OpenAxes engine'}
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '12px', color: '#374151' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#9CA3AF', display: 'inline-block' }} />
              {isIt ? 'Somma grezza' : 'Flat additive'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#1D4B3B', display: 'inline-block' }} />
              {isIt ? 'OpenAxes calibrato' : 'Calibrated OpenAxes'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#34D399', display: 'inline-block' }} />
              {isIt ? 'Pensatore #1 esatto' : 'Exact #1 thinker'}
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 640 242"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label={
            isIt
              ? 'Grafico di accuratezza del benchmark OpenAxes su Bodhi, Irminsul e Yggdrasil'
              : 'OpenAxes benchmark accuracy chart across Bodhi, Irminsul, and Yggdrasil'
          }
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={plotLeft}
                  y1={y}
                  x2={plotLeft + plotW}
                  y2={y}
                  stroke={tick === 0 ? '#6B7280' : '#E5E7EB'}
                  strokeWidth={tick === 0 ? 1.2 : 1}
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={plotLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#6B7280"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {BENCHMARK_ROWS.map((row, idx) => {
            const centerX = plotLeft + groupW * idx + groupW / 2;
            const barW = 34;
            const gap = 8;
            const xRaw = centerX - (barW * 1.5 + gap);
            const xNorm = centerX - barW / 2;
            const xExact = centerX + (barW / 2 + gap);

            const drawBar = (x: number, pct: number, fill: string, textColor: string) => {
              const y = yFor(pct);
              const h = Math.max(2, plotTop + plotH - y);
              return (
                <>
                  <rect x={x} y={y} width={barW} height={h} rx={6} fill={fill} />
                  <text
                    x={x + barW / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={textColor}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {pct}%
                  </text>
                </>
              );
            };

            return (
              <g key={row.mode}>
                {drawBar(xRaw, row.rawTop3, '#9CA3AF', '#6B7280')}
                {drawBar(xNorm, row.normTop3, '#1D4B3B', '#1D4B3B')}
                {drawBar(xExact, row.exactTop1, '#34D399', '#047857')}
                <text
                  x={centerX}
                  y={plotTop + plotH + 22}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="#111827"
                >
                  {row.mode}
                </text>
                <text
                  x={centerX}
                  y={plotTop + plotH + 37}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#6B7280"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {row.nodes} {isIt ? 'domande' : 'questions'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Footer methodological note */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            paddingTop: '12px',
            borderTop: '1px solid #E5E7EB',
            fontSize: '12.5px',
            color: '#4B5563',
          }}
        >
          <span>
            {isIt
              ? 'Suite riproducibile open source: '
              : 'Reproducible open-source test suite: '}
            <code style={{ fontSize: '12px', color: '#1D4B3B', fontWeight: 600 }}>
              tests/ideology_accuracy_benchmark.test.ts
            </code>
          </span>
          <Link href="/atlas" style={{ color: '#1D4B3B', fontWeight: 700, fontSize: '12.5px' }}>
            {isIt ? 'Ispeziona i 64 vettori nell’Atlante →' : 'Inspect all 64 vectors in Atlas →'}
          </Link>
        </div>
      </div>
    </section>
  );
}
