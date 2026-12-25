import Link from 'next/link';
import {
  BookOpen,
  Compass,
  GitBranch,
  Globe,
  Share2,
  Users,
} from 'lucide-react';
import { SpectrumBadge } from '@/components/icons/SubAxisIcon';
import { staggerStyle, useInView } from '@/components/ui/ScrollReveal';
import type { SpectrumFamilyId } from '@/engine/math/projectionsExtended';
import { useThemeStore } from '@/engine/state/useTheme';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const FEATURE_ICONS = [Compass, Globe, Users, BookOpen, GitBranch, Share2];

export function HomePortraitSection() {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].portrait;
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      className="oa-home-sec"
      style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}
    >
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
            <div key={feat.title} className="oa-stagger-item" style={staggerStyle(idx, { minWidth: 0 })}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px' }}>
                <span
                  className="oa-icon-pop"
                  style={staggerStyle(idx, {
                    color: 'var(--accent-em)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  })}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.25 }}>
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
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section ref={ref} data-reveal-group={state} className="oa-band-full-dark">
      <div className="oa-band-full-inner">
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
          {t.steps.map((s, idx) => (
            <div
              key={s.n}
              className="oa-stagger-item"
              style={staggerStyle(idx)}
            >
              <div
                className="oa-line-draw"
                style={staggerStyle(idx, {
                  height: '1px',
                  background: 'rgba(167, 243, 208, 0.35)',
                  marginBottom: '18px',
                })}
                aria-hidden="true"
              />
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

const SPECTRUM_TILES: Array<{
  id: SpectrumFamilyId;
  color: string;
  bg: string;
  title_en: string;
  title_it: string;
  desc_en: string;
  desc_it: string;
}> = [
  {
    id: 'radical_left',
    color: '#9E3B3B',
    bg: '#F5ECEB',
    title_en: 'Radical Left',
    title_it: 'Sinistra radicale',
    desc_en: 'Eco-communism, council democracy, and collective planning beyond capitalism.',
    desc_it: 'Eco-comunismo, democrazia consiliare e pianificazione comune oltre il capitalismo.',
  },
  {
    id: 'left',
    color: '#236B4E',
    bg: '#EBF3EE',
    title_en: 'Left',
    title_it: 'Sinistra',
    desc_en: 'Social democracy, universal welfare, progressive taxation, and labor rights.',
    desc_it: 'Socialdemocrazia, welfare universale, fiscalità progressiva e tutela del lavoro.',
  },
  {
    id: 'center',
    color: '#5B736C',
    bg: '#EDF1EF',
    title_en: 'Center',
    title_it: 'Centro',
    desc_en: 'Social-market balance, institutional reform, pluralism, and mixed economy.',
    desc_it: 'Equilibrio sociale di mercato, riformismo istituzionale e pluralismo civico.',
  },
  {
    id: 'right',
    color: '#2F5A8A',
    bg: '#EBF0F5',
    title_en: 'Right',
    title_it: 'Destra',
    desc_en: 'Free markets, fiscal discipline, liberal-conservatism, and property rights.',
    desc_it: 'Mercati aperti, rigore fiscale, liberismo conservatore e proprietà privata.',
  },
  {
    id: 'conservatism',
    color: '#35416E',
    bg: '#ECEEF4',
    title_en: 'Conservatism',
    title_it: 'Conservatorismo',
    desc_en: 'Traditional continuity, civic order, national cohesion, and institutional prudence.',
    desc_it: 'Continuità tradizionale, ordine civico, coesione nazionale e prudenza istituzionale.',
  },
  {
    id: 'heterodox',
    color: '#6B508A',
    bg: '#F1EEF5',
    title_en: 'Heterodox Currents',
    title_it: 'Correnti eterodosse',
    desc_en: 'Distributism, Georgism, corporativism, national-syndicalism, and guild models.',
    desc_it: 'Distributismo, georgismo, sindacalismo nazionale e tradizioni corporative.',
  },
  {
    id: 'libertarian',
    color: '#A6762C',
    bg: '#F5F1E8',
    title_en: 'Libertarian',
    title_it: 'Libertario',
    desc_en: 'Minarchism, civil liberties, voluntary exchange, and strictly limited authority.',
    desc_it: 'Minarchismo, libertà civili, scambio volontario e potere pubblico minimo.',
  },
  {
    id: 'anarchist',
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
  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
      className="oa-home-sec"
      style={{ padding: '56px 0 60px', borderTop: '1px solid var(--hair)' }}
    >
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
        {SPECTRUM_TILES.map((tile, idx) => (
          <div
            key={tile.title_en}
            className="oa-antenna-seg"
            style={staggerStyle(idx, { background: tile.color })}
          />
        ))}
      </div>

      <div className="oa-spectrum-grid">
        {SPECTRUM_TILES.map((tile, idx) => (
          <Link
            key={tile.title_en}
            href="/atlas"
            className="oa-card-hover oa-stagger-item"
            style={staggerStyle(idx + 2, {
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '16px 17px',
              borderRadius: '16px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              borderLeft: `3.5px solid ${tile.color}`,
              minWidth: 0,
            })}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="oa-icon-pop" style={staggerStyle(idx + 2, { display: 'inline-flex', flexShrink: 0 })}>
                <SpectrumBadge id={tile.id} color={tile.color} size={26} iconSize={14} />
              </span>
              <strong style={{ fontSize: '14.5px', color: 'var(--ink-strong)', lineHeight: 1.25 }}>
                {isIt ? tile.title_it : tile.title_en}
              </strong>
            </div>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.48, color: 'var(--quiet)' }}>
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
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const isIt = locale === 'it';

  const cGrid = isDark ? 'rgba(214, 232, 222, 0.12)' : '#E5E7EB';
  const cBase = isDark ? 'rgba(214, 232, 222, 0.32)' : '#6B7280';
  const cTick = isDark ? '#93A69B' : '#6B7280';
  const cTitle = isDark ? '#F2F6F3' : '#15211C';
  const cRaw = isDark ? '#64748B' : '#9CA3AF';
  const cRawText = isDark ? '#94A3B8' : '#6B7280';
  const cNorm = isDark ? '#6EE7B7' : '#1D4B3B';
  const cNormText = isDark ? '#A7F3D0' : '#1D4B3B';
  const cExact = isDark ? '#34D399' : '#10B981';
  const cExactText = isDark ? '#6EE7B7' : '#047857';

  // SVG chart geometry (viewBox 640×250)
  const plotLeft = 56;
  const plotTop = 26;
  const plotW = 556;
  const plotH = 172;
  const yFor = (pct: number) => plotTop + plotH - (pct / 100) * plotH;
  const groupW = plotW / BENCHMARK_ROWS.length;

  const { ref, state } = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      data-reveal-group={state}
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
        <div className="oa-card oa-stagger-item" style={staggerStyle(0, { padding: '18px 20px' })}>
          <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1.1 }}>
            100%
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--ink-strong)', marginTop: '4px' }}>
            {isIt ? 'Famiglia corretta in Top-3' : 'Correct family in Top-3'}
          </div>
          <div className="oa-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
            {isIt ? '10/10 su Bodhi, Irminsul e Yggdrasil' : '10/10 on Bodhi, Irminsul & Yggdrasil'}
          </div>
        </div>

        <div className="oa-card oa-stagger-item" style={staggerStyle(1, { padding: '18px 20px' })}>
          <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1.1 }}>
            90%
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--ink-strong)', marginTop: '4px' }}>
            {isIt ? 'Match #1 nella stessa corrente' : '#1 match in same current'}
          </div>
          <div className="oa-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
            {isIt ? '9/10 su Irminsul (72) e Yggdrasil (135)' : '9/10 on Irminsul (72) & Yggdrasil (135)'}
          </div>
        </div>

        <div className="oa-card oa-stagger-item" style={staggerStyle(2, { padding: '18px 20px' })}>
          <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--accent-em)', lineHeight: 1.1 }}>
            0%
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--ink-strong)', marginTop: '4px' }}>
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
          <strong style={{ fontSize: '15px', color: 'var(--ink-strong)' }}>
            {isIt
              ? 'Accuratezza Top-3: somma grezza classica vs. motore OpenAxes calibrato'
              : 'Top-3 Accuracy: flat additive scoring vs. calibrated OpenAxes engine'}
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '12px', color: 'var(--quiet)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: cRaw, display: 'inline-block' }} />
              {isIt ? 'Somma grezza' : 'Flat additive'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: cNorm, display: 'inline-block' }} />
              {isIt ? 'OpenAxes calibrato' : 'Calibrated OpenAxes'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: cExact, display: 'inline-block' }} />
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
                  stroke={tick === 0 ? cBase : cGrid}
                  strokeWidth={tick === 0 ? 1.2 : 1}
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={plotLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill={cTick}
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

            const drawBar = (x: number, pct: number, fill: string, textColor: string, barIdx: number) => {
              const y = yFor(pct);
              const h = Math.max(2, plotTop + plotH - y);
              return (
                <>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={6}
                    fill={fill}
                    className="oa-bar-rise"
                    style={staggerStyle(barIdx)}
                  />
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
                {drawBar(xRaw, row.rawTop3, cRaw, cRawText, idx * 3)}
                {drawBar(xNorm, row.normTop3, cNorm, cNormText, idx * 3 + 1)}
                {drawBar(xExact, row.exactTop1, cExact, cExactText, idx * 3 + 2)}
                <text
                  x={centerX}
                  y={plotTop + plotH + 22}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill={cTitle}
                >
                  {row.mode}
                </text>
                <text
                  x={centerX}
                  y={plotTop + plotH + 37}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={cTick}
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
            borderTop: '1px solid var(--hair)',
            fontSize: '12.5px',
            color: 'var(--quiet)',
          }}
        >
          <span>
            {isIt
              ? 'Suite riproducibile open source: '
              : 'Reproducible open-source test suite: '}
            <code style={{ fontSize: '12px', color: 'var(--accent-em)', fontWeight: 600 }}>
              tests/ideology_accuracy_benchmark.test.ts
            </code>
          </span>
          <Link href="/atlas" style={{ color: 'var(--accent-em)', fontWeight: 700, fontSize: '12.5px' }}>
            {isIt ? 'Ispeziona i 130 vettori nell’Atlante →' : 'Inspect all 130 vectors in Atlas →'}
          </Link>
        </div>
      </div>
    </section>
  );
}
