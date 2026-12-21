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
    <section className="oa-home-sec" style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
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
    <section className="oa-home-sec" style={{ padding: '48px 0 54px', borderTop: '1px solid var(--hair)' }}>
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
