import Link from 'next/link';
import { useRouter } from 'next/router';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

export function Header() {
  const router = useRouter();
  const { locale, setLocale } = useLocaleStore();
  const t = UI_COPY[locale].nav;

  return (
    <header className="oa-header">
      <div className="oa-header-inner">
        <Link href="/" className="oa-brand">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
          </svg>
          <span style={{ position: 'relative', top: '-1px' }}>OpenAxes</span>
        </Link>

        <nav className="oa-nav-pill" aria-label="Primary Navigation">
          <Link href="/#axes" className="oa-nav-link">
            {t.axes}
          </Link>
          <Link
            href="/tests"
            className="oa-nav-link"
            data-active={router.pathname === '/tests' || router.pathname === '/play'}
          >
            {t.tests}
          </Link>
          <Link
            href="/evaluate"
            className="oa-nav-link"
            data-active={router.pathname === '/evaluate'}
          >
            {t.evaluate}
          </Link>
          <Link
            href="/values"
            className="oa-nav-link"
            data-active={router.pathname === '/values'}
          >
            {t.values}
          </Link>
          <Link
            href="/atlas"
            className="oa-nav-link"
            data-active={router.pathname === '/atlas'}
          >
            {t.atlas}
          </Link>
          <Link
            href="/results"
            className="oa-nav-link"
            data-active={router.pathname === '/results'}
          >
            {t.results}
          </Link>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2px',
              marginRight: '4px',
              padding: '2px',
              borderRadius: '999px',
              border: '1px solid var(--hair)',
            }}
          >
            <button
              type="button"
              onClick={() => setLocale('en')}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: 600,
                background: locale === 'en' ? 'var(--ink)' : 'transparent',
                color: locale === 'en' ? 'var(--site)' : 'var(--quiet)',
              }}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale('it')}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: 600,
                background: locale === 'it' ? 'var(--ink)' : 'transparent',
                color: locale === 'it' ? 'var(--site)' : 'var(--quiet)',
              }}
            >
              IT
            </button>
          </div>

          <Link
            href="/evaluate"
            className="oa-btn oa-btn-primary"
            style={{ padding: '7px 15px', fontSize: '12px', letterSpacing: '0.04em' }}
          >
            {t.start}
          </Link>
        </nav>
      </div>
    </header>
  );
}
