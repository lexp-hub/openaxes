import Link from 'next/link';
import {
  BookOpen,
  Compass,
  GitBranch,
  Globe,
  Share2,
  Users,
} from 'lucide-react';
import { MiniFlag } from '@/components/canvas/IdentityEmblemBadge';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const FEATURE_ICONS = [Compass, Globe, Users, BookOpen, GitBranch, Share2];

export function HomePortraitSection() {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].portrait;

  return (
    <section style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '18px 36px',
          alignItems: 'end',
          paddingBottom: '26px',
          borderBottom: '1px solid var(--hair)',
        }}
      >
        <h2
          className="oa-serif"
          style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
        >
          {t.titleStart}
          <em>{t.titleEm}</em>.
        </h2>
        <p className="oa-muted" style={{ margin: 0, fontSize: '15.5px', lineHeight: 1.55 }}>
          {t.subtitle}
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '26px 32px',
          paddingTop: '28px',
        }}
      >
        {t.features.map((feat, idx) => {
          const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
          return (
            <div key={feat.title} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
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
                  marginTop: '2px',
                }}
              >
                <Icon size={17} strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '15.5px', fontWeight: 700, color: 'var(--ink)' }}>
                  {feat.title}
                </h3>
                <p className="oa-muted" style={{ margin: 0, fontSize: '13.8px', lineHeight: 1.5 }}>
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

export function HomeResultPreviewSection() {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';
  const t = UI_COPY[locale].preview;

  const sampleBars = isIt
    ? [
        { label: 'Sovranità', pole: 'Autonomia Distribuita', left: 'Centralismo', right: 'Autonomia', pct: 89, color: '#2563EB' },
        { label: 'Economia', pole: 'Beni Comuni', left: 'Beni Comuni', right: 'Mercati', pct: 87, color: '#DC2626', invert: true },
        { label: 'Giustizia', pole: 'Riparazione', left: 'Deterrenza', right: 'Riparazione', pct: 87, color: '#D97706' },
      ]
    : [
        { label: 'Sovereignty', pole: 'Distributed Autonomy', left: 'Centralized', right: 'Autonomy', pct: 89, color: '#2563EB' },
        { label: 'Economy', pole: 'Collective Commons', left: 'Commons', right: 'Markets', pct: 87, color: '#DC2626', invert: true },
        { label: 'Justice', pole: 'Restorative Repair', left: 'Deterrence', right: 'Repair', pct: 87, color: '#D97706' },
      ];

  return (
    <section style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
      <h2
        className="oa-serif"
        style={{ margin: '0 0 24px', fontSize: 'clamp(28px, 3.6vw, 40px)', lineHeight: 1.08 }}
      >
        {t.titleStart}
        <em>{t.titleEm}</em>.
      </h2>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '18px',
          alignItems: 'stretch',
        }}
      >
        {/* Left: Primary Profile + 3 Bidirectional Axis Bars */}
        <article
          style={{
            background: '#FFFFFF',
            border: '1px solid #DCDFD9',
            borderRadius: '20px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <span
                  className="oa-mono"
                  style={{
                    display: 'inline-block',
                    padding: '3px 9px',
                    borderRadius: '999px',
                    background: '#ECFDF5',
                    color: '#1D4B3B',
                    fontSize: '11px',
                    fontWeight: 700,
                    marginBottom: '8px',
                  }}
                >
                  {t.exampleTag}
                </span>
                <h3 className="oa-serif" style={{ margin: 0, fontSize: '28px', color: '#111827' }}>
                  {isIt ? 'Socialismo Libertario' : 'Libertarian Socialism'}
                </h3>
              </div>
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '999px',
                  border: '3px solid #1D4B3B',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#1D4B3B',
                }}
              >
                <strong style={{ fontSize: '16px', lineHeight: 1 }}>89%</strong>
                <span style={{ fontSize: '9px', fontWeight: 600 }}>{t.fit}</span>
              </div>
            </div>

            <p style={{ margin: '12px 0 0', fontSize: '14.2px', color: '#4B5563', lineHeight: 1.55 }}>
              {t.desc}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {sampleBars.map((bar) => (
              <div key={bar.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px', gap: '8px' }}>
                  <strong style={{ fontSize: '13px', color: '#111827' }}>{bar.label}</strong>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: bar.color }}>
                    {bar.pole} · {bar.pct}%
                  </span>
                </div>
                <div
                  style={{
                    height: '7px',
                    borderRadius: '999px',
                    background: '#E5E7EB',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: bar.invert ? `${100 - bar.pct}%` : '50%',
                      width: `${Math.max(6, bar.pct - 50)}%`,
                      background: bar.color,
                      borderRadius: '999px',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: '50%',
                      width: '1.5px',
                      background: '#111827',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#6B7280', marginTop: '2px' }}>
                  <span>{bar.left}</span>
                  <span>{bar.right}</span>
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* Right: Stacked Closest System & Thinker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <article
            style={{
              background: '#FFFFFF',
              border: '1px solid #DCDFD9',
              borderRadius: '20px',
              padding: '20px 22px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, color: '#1D4B3B' }}>
                {isIt ? 'SISTEMA PIÙ AFFINE' : 'CLOSEST SYSTEM'}
              </span>
              <span
                className="oa-mono"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '2px 9px',
                  borderRadius: '999px',
                  background: '#ECFDF5',
                  color: '#1D4B3B',
                }}
              >
                87% {t.fit}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <MiniFlag id="rojava" width={40} height={26} />
              <div>
                <strong style={{ fontSize: '17px', color: '#111827', display: 'block' }}>
                  {isIt ? 'Confederalismo Democratico (Rojava)' : 'AANES (Rojava)'}
                </strong>
                <span style={{ fontSize: '12.5px', color: '#6B7280' }}>
                  {isIt ? 'Comuni municipalisti, parità di genere ed ecologia sociale' : 'Municipalist communes, gender parity & social ecology'}
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#4B5563', lineHeight: 1.5 }}>
              {isIt
                ? 'Condivide assemblee locali revocabili, economia cooperativa e giustizia riparativa con forte attenzione ai limiti ecologici.'
                : 'Shares recallable local assemblies, cooperative economics, and restorative justice grounded in ecological limits.'}
            </p>
          </article>

          <article
            style={{
              background: '#FFFFFF',
              border: '1px solid #DCDFD9',
              borderRadius: '20px',
              padding: '20px 22px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="oa-mono" style={{ fontSize: '11px', fontWeight: 700, color: '#1D4B3B' }}>
                {t.thinkerTag}
              </span>
              <span
                className="oa-mono"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '2px 9px',
                  borderRadius: '999px',
                  background: '#ECFDF5',
                  color: '#1D4B3B',
                }}
              >
                89% {t.fit}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img
                src={`${BASE_PATH}/portraits/LIB_SOC.jpg`}
                alt="Noam Chomsky"
                width={54}
                height={54}
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  flexShrink: 0,
                  border: '1px solid #E5E7EB',
                }}
              />
              <div>
                <strong style={{ fontSize: '17px', color: '#111827', display: 'block' }}>
                  Noam Chomsky
                </strong>
                <span style={{ fontSize: '12.5px', color: '#6B7280' }}>
                  {isIt ? 'Linguista e teorico politico' : 'Linguist & Political Theorist'}
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#4B5563', lineHeight: 1.5 }}>
              {isIt
                ? 'Criticità verso ogni autorità non giustificata, autogestione dei luoghi di lavoro e solidarietà internazionalista.'
                : 'Skepticism of unjustified hierarchy, democratic workplace self-management, and international solidarity.'}
            </p>
          </article>
        </div>
      </div>

      <div
        style={{
          marginTop: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <span className="oa-muted" style={{ fontSize: '12.5px' }}>
          {isIt
            ? 'Profilo illustrativo: il tuo dossier si genera interamente in locale dalle tue risposte.'
            : 'Illustrative profile: your dossier is computed entirely locally from your answers.'}
        </span>
        <Link href="/results?demo=1" className="oa-btn oa-btn-primary">
          {isIt ? 'Esplora il dossier di esempio →' : 'Explore sample dossier →'}
        </Link>
      </div>
    </section>
  );
}

export function HomeHowItWorksBand() {
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].how;

  return (
    <section style={{ padding: '12px 0 44px' }}>
      <div className="oa-band-dark">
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
    <section style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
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
          height: '8px',
          borderRadius: '999px',
          overflow: 'hidden',
          marginBottom: '20px',
        }}
        aria-hidden="true"
      >
        {SPECTRUM_CARDS.map((card) => (
          <div key={card.title_en} style={{ background: card.color }} />
        ))}
      </div>

      <div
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
              background: card.bg,
              border: '1px solid rgba(47, 50, 47, 0.08)',
              borderRadius: '16px',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
            }}
          >
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '3px',
                background: card.color,
                display: 'inline-block',
              }}
              aria-hidden="true"
            />
            <strong style={{ fontSize: '15px', color: card.color, lineHeight: 1.25 }}>
              {isIt ? card.title_it : card.title_en}
            </strong>
            <p style={{ margin: 0, fontSize: '13.2px', color: '#374151', lineHeight: 1.48 }}>
              {isIt ? card.desc_it : card.desc_en}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
