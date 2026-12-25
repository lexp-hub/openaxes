import Link from 'next/link';
import { useRouter } from 'next/router';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/engine/state/useTheme';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

function CurrentFlagIcon({ locale }: { locale: 'en' | 'it' }) {
  if (locale === 'it') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{ display: 'block', borderRadius: '999px', boxShadow: '0 0 0 1px rgba(0,0,0,0.14)' }}
      >
        <clipPath id="oa-flag-it">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#oa-flag-it)">
          <rect x="0" y="0" width="8" height="24" fill="#009246" />
          <rect x="8" y="0" width="8" height="24" fill="#FFFFFF" />
          <rect x="16" y="0" width="8" height="24" fill="#CE2B37" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'block', borderRadius: '999px', boxShadow: '0 0 0 1px rgba(0,0,0,0.14)' }}
    >
      <clipPath id="oa-flag-gb">
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath="url(#oa-flag-gb)">
        <rect x="0" y="0" width="24" height="24" fill="#012169" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4.6" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#C8102E" strokeWidth="2.2" />
        <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="6.4" />
        <path d="M12 0V24M0 12H24" stroke="#C8102E" strokeWidth="3.6" />
      </g>
    </svg>
  );
}

export function Header() {
  const router = useRouter();
  const { locale, setLocale } = useLocaleStore();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const t = UI_COPY[locale].nav;

  const handleToggleLocale = () => {
    setLocale(locale === 'it' ? 'en' : 'it');
  };

  return (
    <header className="oa-header">
      <div className="oa-header-inner">
        <Link href="/" className="oa-brand">
          <svg
            width="25"
            height="25"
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
              fill={theme === 'dark' ? '#6EE7B7' : '#1D4B3B'}
              mask="url(#oa-header-leaf-cutout)"
            />
            <path
              d="M4.2 27.8L7.2 24.8"
              stroke={theme === 'dark' ? '#6EE7B7' : '#1D4B3B'}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span>OpenAxes</span>
        </Link>

        <nav className="oa-nav-links" aria-label="Primary Navigation">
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
        </nav>

        <div className="oa-header-actions">
          <div className="oa-control-pill">
            <button
              type="button"
              className="oa-flag-btn"
              onClick={handleToggleLocale}
              aria-label={
                locale === 'it'
                  ? 'Lingua attuale: Italiano. Clicca per passare a English'
                  : 'Current language: English. Click to switch to Italiano'
              }
              title={
                locale === 'it'
                  ? 'Italiano → English'
                  : 'English → Italiano'
              }
            >
              <CurrentFlagIcon locale={locale} />
            </button>

            <span className="oa-control-divider" aria-hidden="true" />

            <button
              type="button"
              className="oa-theme-inline-btn"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? locale === 'it' ? 'Attiva tema chiaro' : 'Switch to light theme'
                  : locale === 'it' ? 'Attiva tema scuro' : 'Switch to dark theme'
              }
              title={
                theme === 'dark'
                  ? locale === 'it' ? 'Tema chiaro' : 'Light theme'
                  : locale === 'it' ? 'Tema scuro' : 'Dark theme'
              }
            >
              {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            </button>
          </div>

          <Link
            href="/evaluate"
            className="oa-btn oa-btn-primary"
            style={{ padding: '7px 16px', fontSize: '13px' }}
          >
            {locale === 'it' ? 'Inizia →' : 'Start →'}
          </Link>
        </div>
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
