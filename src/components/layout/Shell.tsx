import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLocaleStore } from '@/i18n/useLocale';
import { Header } from './Header';

interface ShellProps {
  children: ReactNode;
}

export function Shell({ children }: ShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const isIt = locale === 'it';

  return (
    <>
      <div className="oa-light" aria-hidden="true" />
      <div className="oa-grain" aria-hidden="true" />
      <div className="oa-shell">
        <Header />
        <main className="oa-main">{children}</main>
        <div
          style={{
            width: '100%',
            background: 'rgba(255, 255, 255, 0.34)',
            borderTop: '1px solid var(--hair)',
          }}
        >
          <footer
            className="oa-footer"
            style={{ borderTop: 'none', flexWrap: 'wrap', gap: '10px 18px', alignItems: 'center' }}
          >
            <span>
              {isIt
                ? 'OpenAxes · 100% Locale · Open Source (MIT)'
                : 'OpenAxes · 100% Local · Open Source (MIT)'}
            </span>
            <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
              <Link href="/legal#privacy" style={{ color: 'inherit' }}>
                {isIt ? 'Privacy & Zero Dati' : 'Privacy & Zero Data'}
              </Link>
              <Link href="/legal#terms" style={{ color: 'inherit' }}>
                {isIt ? 'Termini di Servizio' : 'Terms of Service'}
              </Link>
              <a
                href="https://github.com/lexp-hub/openaxes"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'inherit' }}
              >
                GitHub ↗
              </a>
            </span>
          </footer>
        </div>
      </div>
    </>
  );
}
