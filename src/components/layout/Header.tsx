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
            width="28"
            height="28"
            viewBox="0 0 32 32"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            style={{ flexShrink: 0, display: 'block' }}
          >
            <rect x="0" y="0" width="32" height="32" rx="7" fill="#1D4B3B" />
            <path
              d="M8.5 23.5C8.5 14.2 14.8 8 24 7.5C23.5 16.7 17.3 23.5 8.5 23.5Z"
              fill="#FFFFFF"
            />
            <path
              d="M9.5 22.5L20 12"
              stroke="#1D4B3B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M14.2 17.8L14 13.8M14.2 17.8L18.2 18"
              stroke="#1D4B3B"
              strokeWidth="1.6"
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
    </header>
  );
}
