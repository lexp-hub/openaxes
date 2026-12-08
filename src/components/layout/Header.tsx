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
      <Link href="/" className="oa-brand">
        <svg
          width="22"
          height="22"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="22.25" strokeWidth="3.5" stroke="currentColor" />
          <path d="M32 14V50" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" />
          <path d="M32 34L46 20" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" />
          <circle cx="46" cy="20" r="4.5" fill="currentColor" />
        </svg>
        <span style={{ position: 'relative', top: '-1px' }}>OpenAxes</span>
      </Link>

      <nav className="oa-nav-pill" aria-label="Primary Navigation">
        <Link href="/#axes" className="oa-nav-link">
          {t.axes}
        </Link>
        <Link
          href="/evaluate"
          className="oa-nav-link"
          data-active={router.pathname === '/evaluate'}
        >
          {t.evaluate}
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
    </header>
  );
}
