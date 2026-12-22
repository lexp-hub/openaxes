import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLocaleStore } from '@/i18n/useLocale';
import { Header } from './Header';

interface ShellProps {
  children: ReactNode;
  flushBottom?: boolean;
}

export function Shell({ children, flushBottom = false }: ShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  return (
    <>
      <div className="oa-light" aria-hidden="true" />
      <div className="oa-grain" aria-hidden="true" />
      <div className="oa-shell">
        <Header />
        <main className={flushBottom ? 'oa-main oa-main-flush' : 'oa-main'}>{children}</main>
        <footer className="oa-footer-dark">
          <div className="oa-footer-inner">
            <div className="oa-footer-top">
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
                      fill="#A7F3D0"
                      mask="url(#oa-footer-leaf-cutout)"
                    />
                    <path
                      d="M4.2 27.8L7.2 24.8"
                      stroke="#A7F3D0"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>OpenAxes</span>
                </Link>
                <div style={{ fontSize: '13.5px', color: '#8F9C93' }}>
                  {isIt
                    ? '100% Locale · Open Source (MIT)'
                    : '100% Local · Open Source (MIT)'}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                <Link href="/evaluate" className="oa-footer-pill">
                  {isIt ? 'Inizia il test →' : 'Start test →'}
                </Link>
                <Link href="/tests" className="oa-footer-pill">
                  {isIt ? 'Esplora l’Archivio' : 'Browse Archive'}
                </Link>
              </div>
            </div>

            <div className="oa-footer-bottom">
              <p style={{ margin: 0, fontSize: '13px', color: '#7D8B82', maxWidth: '340px', lineHeight: 1.55 }}>
                {isIt
                  ? 'Diagnostica politica ad albero eseguita interamente nel tuo browser. Nessun server, nessun account, nessun tracciamento.'
                  : 'Branching political diagnostic executed entirely in your browser. Zero servers, zero accounts, zero tracking.'}
              </p>

              <div className="oa-footer-cols">
                <div>
                  <div className="oa-footer-col-title">{isIt ? 'Esplora' : 'Explore'}</div>
                  <div className="oa-footer-col-links">
                    <Link href="/tests">{isIt ? 'Archivio' : 'Archive'}</Link>
                    <Link href="/atlas">{isIt ? 'Atlante' : 'Atlas'}</Link>
                    <Link href="/values">OpenValues</Link>
                    <Link href="/results">{isIt ? 'Risultati' : 'Results'}</Link>
                    <Link href="/results?demo=1">{isIt ? 'Esempio' : 'Sample'}</Link>
                  </div>
                </div>

                <div>
                  <div className="oa-footer-col-title">{isIt ? 'Progetto' : 'Project'}</div>
                  <div className="oa-footer-col-links">
                    <Link href="/legal#privacy">
                      {isIt ? 'Privacy & Zero Dati' : 'Privacy & Zero Data'}
                    </Link>
                    <Link href="/legal#terms">
                      {isIt ? 'Termini di Servizio' : 'Terms of Service'}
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
