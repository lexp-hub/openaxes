import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { useThemeStore } from '@/engine/state/useTheme';
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { Header } from './Header';

interface ShellProps {
  children: ReactNode;
  flushBottom?: boolean;
  wide?: boolean;
}

export function Shell({ children, flushBottom = false, wide = false }: ShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const hydrateLocale = useLocaleStore((s) => s.hydrateLocale);
  const hydrateTheme = useThemeStore((s) => s.hydrateTheme);

  useEffect(() => {
    hydrateTheme();
    hydrateLocale();
  }, [hydrateTheme, hydrateLocale]);

  return (
    <>
      <div className="oa-light" aria-hidden="true" />
      <div className="oa-grain" aria-hidden="true" />
      <div className="oa-shell">
        <Header />
        <main className={['oa-main', flushBottom ? 'oa-main-flush' : '', wide ? 'oa-main-wide' : ''].filter(Boolean).join(' ')}>{children}</main>
        <footer className="oa-footer-dark">
          <div className="oa-footer-inner">
            <div className="oa-footer-bottom">
              <div>
                <Link
                  href="/"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '9px',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '20px',
                    letterSpacing: '-0.025em',
                    marginBottom: '8px',
                  }}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 32 32"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                    style={{ flexShrink: 0, display: 'block' }}
                  >
                    <defs>
                      <mask id="oa-footer-leaf-cutout">
                        <rect x="0" y="0" width="32" height="32" fill="#FFFFFF" />
                        <path d="M7.5 24.5L21 11" stroke="#000000" strokeWidth="2.1" strokeLinecap="round" />
                        <path d="M13.8 18.2L13.5 13.5M13.8 18.2L18.5 18.5" stroke="#000000" strokeWidth="1.7" strokeLinecap="round" />
                      </mask>
                    </defs>
                    <path
                      d="M5.5 26.5C5.5 13.2 13.8 4.8 27 4C26.2 17.2 17.8 26.5 5.5 26.5Z"
                      fill="#A8C4B5"
                      mask="url(#oa-footer-leaf-cutout)"
                    />
                    <path
                      d="M4.2 27.8L7.2 24.8"
                      stroke="#A8C4B5"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>OpenAxes</span>
                </Link>
                <p style={{ margin: 0, fontSize: '13px', color: '#7D8B82', maxWidth: '320px', lineHeight: 1.55 }}>
                  {L(
                    locale,
                    'Branching political map across six axes.',
                    'Mappa politica ad albero su sei assi.',
                    'Rozgałęziona mapa polityczna na sześciu osiach.'
                  )}
                </p>
              </div>

              <div className="oa-footer-cols">
                <div>
                  <div className="oa-footer-col-title">{L(locale, 'Explore', 'Esplora', 'Eksploruj')}</div>
                  <div className="oa-footer-col-links">
                    <Link href="/tests">{L(locale, 'Archive', 'Archivio', 'Archiwum')}</Link>
                    <Link href="/atlas">Atlas</Link>
                    <Link href="/values">OpenValues</Link>
                    <Link href="/results">{L(locale, 'Results', 'Risultati', 'Wyniki')}</Link>
                    <Link href="/results?demo=1">{L(locale, 'Sample', 'Esempio', 'Przykład')}</Link>
                  </div>
                </div>

                <div>
                  <div className="oa-footer-col-title">{L(locale, 'Project', 'Progetto', 'Projekt')}</div>
                  <div className="oa-footer-col-links">
                    <Link href="/legal#privacy">
                      {L(locale, 'Privacy', 'Privacy', 'Prywatność')}
                    </Link>
                    <Link href="/legal#terms">
                      {L(locale, 'Terms of Service', 'Termini di Servizio', 'Regulamin')}
                    </Link>
                    <a
                      href="https://github.com/lexp-hub/openaxes"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
