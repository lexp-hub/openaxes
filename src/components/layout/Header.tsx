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
            width="26"
            height="26"
            viewBox="0 0 32 32"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            style={{ flexShrink: 0, display: 'block' }}
          >
            <defs>
              <mask id="oa-header-leaf-cutout">
                <rect x="0" y="0" width="32" height="32" fill="#FFFFFF" />
                <path d="M7.5 24.5L21 11" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
                <path d="M13.8 18.2L13.5 13.5M13.8 18.2L18.5 18.5" stroke="#000000" strokeWidth="1.6" strokeLinecap="round" />
              </mask>
            </defs>
            <path
              d="M5.5 26.5C5.5 13.2 13.8 4.8 27 4C26.2 17.2 17.8 26.5 5.5 26.5Z"
              fill="#1D4B3B"
              mask="url(#oa-header-leaf-cutout)"
            />
            <path
              d="M4.2 27.8L7.2 24.8"
              stroke="#1D4B3B"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span>OpenAxes</span>
        </Link>

        <nav className="oa-nav-pill" aria-label="Primary Navigation">
          <Link
            href="/tests"
            className="oa-nav-link"
            data-active={router.pathname === '/tests' || router.pathname === '/play' || router.pathname === '/values'}
          >
            {t.tests}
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

      <nav className="oa-mobile-nav" aria-label="Mobile Navigation">
        <Link
          href="/tests"
          data-active={router.pathname === '/tests' || router.pathname === '/play' || router.pathname === '/values'}
        >
          {t.tests}
        </Link>
        <Link href="/atlas" data-active={router.pathname === '/atlas'}>
          {t.atlas}
        </Link>
        <Link href="/results" data-active={router.pathname === '/results'}>
          {t.results}
        </Link>
      </nav>
    </header>
  );
}
