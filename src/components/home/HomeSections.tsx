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
  const isIt = locale === 'it';
  const t = UI_COPY[locale].portrait;

  return (
    <section className="oa-home-sec" style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '18px 36px',
          alignItems: 'end',
          paddingBottom: '24px',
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
            {isIt ? '— COSA INCLUDE' : '— WHAT YOU GET'}
          </span>
          <h2
            className="oa-serif"
            style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
          >
            {t.titleStart}
            <em>{t.titleEm}</em>.
          </h2>
        </div>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15px', lineHeight: 1.55 }}>
          {t.subtitle}
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
          gap: '14px',
        }}
      >
        {t.features.map((feat, idx) => {
          const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
          return (
            <div
              key={feat.title}
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-start',
                padding: '16px 18px',
                borderRadius: '16px',
                background: 'rgba(255, 255, 255, 0.72)',
                border: '1px solid var(--hair)',
              }}
            >
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '9px',
                  background: 'rgba(29, 75, 59, 0.1)',
                  color: '#1D4B3B',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '1px',
                }}
              >
                <Icon size={17} strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: 700, color: '#17221D' }}>
                  {feat.title}
                </h3>
                <p className="oa-muted" style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.48 }}>
                  {feat.desc}
                </p>
              </div>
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
    <section className="oa-fullbleed oa-fullbleed-dark">
      <div className="oa-fullbleed-inner">
        <span
          className="oa-mono"
          style={{
            display: 'inline-block',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: '#A7F3D0',
            marginBottom: '8px',
          }}
        >
          {isIt ? '— COME FUNZIONA' : '— HOW IT WORKS'}
        </span>
        <h2
          className="oa-serif"
          style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 3.6vw, 42px)', lineHeight: 1.08 }}
        >
          {t.titleStart}
          <em>{t.titleEm}</em>.
        </h2>
        <p className="oa-muted" style={{ margin: '0 0 32px', maxWidth: '580px', fontSize: '15.5px' }}>
          {t.subtitle}
        </p>

        <div className="oa-grid-3" style={{ gap: '24px' }}>
          {t.steps.map((s) => (
            <div
              key={s.n}
              style={{
                borderTop: '1px solid rgba(232, 236, 230, 0.22)',
                paddingTop: '16px',
              }}
            >
              <span
                className="oa-mono"
                style={{ fontSize: '12px', fontWeight: 700, color: '#A7F3D0', display: 'block', marginBottom: '8px' }}
              >
                {s.n}
              </span>
              <h3 style={{ margin: '0 0 6px', fontSize: '19px', fontWeight: 700, color: '#FFFFFF' }}>
                {s.t}
              </h3>
              <p className="oa-muted" style={{ margin: 0, fontSize: '14.2px', lineHeight: 1.55 }}>
                {s.d}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

interface SpectrumCard {
  color: string;
  bg: string;
  title_en: string;
  title_it: string;
  desc_en: string;
  desc_it: string;
}

const SPECTRUM_CARDS: SpectrumCard[] = [
  {
    color: '#DC2626',
    bg: '#FDECEC',
    title_en: 'Radical Left & Commons',
    title_it: 'Sinistra Radicale & Comuni',
    desc_en: 'Eco-communism, democratic planning, universal public commons, and deep structural equality.',
    desc_it: 'Eco-comunismo, pianificazione democratica, beni comuni universali ed eguaglianza strutturale.',
  },
  {
    color: '#16A34A',
    bg: '#E9F8EE',
    title_en: 'Social Democracy & Reform',
    title_it: 'Sinistra Riformista',
    desc_en: 'Mixed economy, robust welfare states, collective bargaining, and gradual parliamentary progress.',
    desc_it: 'Economia mista, welfare universalistico, contrattazione collettiva e riforme parlamentari.',
  },
  {
    color: '#475569',
    bg: '#EEF2F6',
    title_en: 'Center & Social Liberalism',
    title_it: 'Centro & Social-Liberalismo',
    desc_en: 'Constitutional checks, regulated markets, civic pluralism, and pragmatic evidence-based policy.',
    desc_it: 'Contrappesi costituzionali, mercati regolati, pluralismo civico e pragmatismo riformista.',
  },
  {
    color: '#2563EB',
    bg: '#EAF2FE',
    title_en: 'Liberal Conservatism',
    title_it: 'Destra Liberale & Conservatrice',
    desc_en: 'Fiscal discipline, ordoliberal rules, rule of law, enterprise dynamism, and measured change.',
    desc_it: 'Disciplina fiscale, ordoliberalismo, stato di diritto, iniziativa privata e gradualità.',
  },
  {
    color: '#1E3A8A',
    bg: '#E8EDF8',
    title_en: 'National & Traditionalist',
    title_it: 'Destra Nazionale & Tradizione',
    desc_en: 'Sovereign nationhood, cultural continuity, historic heritage, and strong institutional order.',
    desc_it: 'Sovranità nazionale, continuità culturale, radici storiche e ordine istituzionale stabile.',
  },
  {
    color: '#7C3AED',
    bg: '#F2ECFE',
    title_en: 'Third Position & Heterodox',
    title_it: 'Terza Posizione & Eterodossi',
    desc_en: 'Distributism, national-syndicalism, organic guilds, and communitarian alternatives beyond left/right.',
    desc_it: 'Distributismo, nazional-sindacalismo, gilde organiche e comunitarismo oltre destra e sinistra.',
  },
  {
    color: '#D97706',
    bg: '#FEF6E4',
    title_en: 'Libertarian & Free Markets',
    title_it: 'Libertarismo & Mercati Liberi',
    desc_en: 'Classical liberalism, Georgism, Freiwirtschaft, civil libertarianism, and anarcho-capitalism.',
    desc_it: 'Liberalismo classico, georgismo, Freiwirtschaft, liberismo civile e anarco-capitalismo.',
  },
  {
    color: '#374151',
    bg: '#ECEEEB',
    title_en: 'Anarchism & Autonomy',
    title_it: 'Anarchismo & Autonomia',
    desc_en: 'Mutualism, councilism, social ecology, post-left critique, egoism, and confederated communes.',
    desc_it: 'Mutualismo, consiliarismo, ecologia sociale, post-left, egoismo e comuni federate.',
  },
];

export function HomeSpectrumSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  return (
    <section className="oa-fullbleed oa-fullbleed-mist">
      <div className="oa-fullbleed-inner">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '12px',
            marginBottom: '20px',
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
            {isIt ? '— SPETTRO POLITICO' : '— POLITICAL SPECTRUM'}
          </span>
          <h2
            className="oa-serif"
            style={{ margin: '0 0 8px', fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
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
          <p className="oa-muted" style={{ margin: 0, maxWidth: '560px', fontSize: '15px' }}>
            {isIt
              ? 'OpenAxes mappa correnti classiche ed eterodosse su sei assi indipendenti — dalle tradizioni storiche fino ai modelli più di nicchia.'
              : 'OpenAxes maps mainstream and heterodox traditions across six independent axes — from classic schools to niche currents.'}
          </p>
        </div>
        <Link href="/atlas" className="oa-btn oa-btn-secondary">
          {isIt ? 'Apri Atlante Completo →' : 'Open Full Atlas →'}
        </Link>
      </div>

      {/* 8-segment color bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 1fr)',
          height: '6px',
          borderRadius: '999px',
          overflow: 'hidden',
          marginBottom: '18px',
        }}
        aria-hidden="true"
      >
        {SPECTRUM_CARDS.map((card) => (
          <div key={card.title_en} style={{ background: card.color }} />
        ))}
      </div>

      <div
        className="oa-mobile-2col"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 235px), 1fr))',
          gap: '14px',
        }}
      >
        {SPECTRUM_CARDS.map((card) => (
          <div
            key={card.title_en}
            style={{
              background: 'rgba(255, 255, 255, 0.72)',
              border: '1px solid var(--hair-strong)',
              borderRadius: '16px',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '999px',
                  background: card.color,
                  display: 'inline-block',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <strong style={{ fontSize: '14.5px', color: '#17221D', lineHeight: 1.25 }}>
                {isIt ? card.title_it : card.title_en}
              </strong>
            </div>
            <p className="oa-muted" style={{ margin: 0, fontSize: '13.2px', lineHeight: 1.48 }}>
              {isIt ? card.desc_it : card.desc_en}
            </p>
          </div>
        ))}
        </div>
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
    <section id="accuracy" className="oa-fullbleed oa-fullbleed-mist">
      <div className="oa-fullbleed-inner">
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
      <div
        className="oa-grid-3"
        style={{ gap: '12px', marginBottom: '18px' }}
      >
        <div
          className="oa-card"
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid var(--hair-strong)',
            padding: '16px 18px',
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
            background: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid var(--hair-strong)',
            padding: '16px 18px',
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
            background: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid var(--hair-strong)',
            padding: '16px 18px',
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
          border: '1px solid var(--hair-strong)',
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
      </div>
    </section>
  );
}
