import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  BarChart3,
  BookOpen,
  Compass,
  ExternalLink,
  Home,
  LayoutGrid,
  Menu,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { clearAllSiteData } from '@/engine/state/clearSiteData';
import { useThemeStore } from '@/engine/state/useTheme';
import { L, UI_COPY } from '@/i18n/translations';
import { type Locale, useLocaleStore } from '@/i18n/useLocale';

function CurrentFlagIcon({ locale }: { locale: Locale }) {
  if (locale === 'it') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{ display: 'block', borderRadius: '999px', boxShadow: '0 0 0 1px rgba(0,0,0,0.14)', flexShrink: 0 }}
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

  if (locale === 'pl') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{ display: 'block', borderRadius: '999px', boxShadow: '0 0 0 1px rgba(0,0,0,0.14)', flexShrink: 0 }}
      >
        <clipPath id="oa-flag-pl">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#oa-flag-pl)">
          <rect x="0" y="0" width="24" height="12" fill="#FFFFFF" />
          <rect x="0" y="12" width="24" height="12" fill="#DC143C" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'block', borderRadius: '999px', boxShadow: '0 0 0 1px rgba(0,0,0,0.14)', flexShrink: 0 }}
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
  const { locale, setLocale, toggleLocale } = useLocaleStore();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const t = UI_COPY[locale].nav;
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const headerHiddenRef = useRef(false);
  const menuOpenRef = useRef(false);
  const lastScrollYRef = useRef(0);
  const lastScrollTimeRef = useRef(0);
  const lastScrollEventTimeRef = useRef(0);
  const upAccumRef = useRef(0);
  const downAccumRef = useRef(0);
  const hoverTopRef = useRef(false);
  const revealedByHoverRef = useRef(false);
  const focusWithinRef = useRef(false);

  const applyHidden = (hidden: boolean) => {
    headerHiddenRef.current = hidden;
    setHeaderHidden(hidden);
  };

  // Close drawer and reveal top bar on route change
  useEffect(() => {
    setMenuOpen(false);
    setConfirmReset(false);
    applyHidden(false);
    revealedByHoverRef.current = false;
    upAccumRef.current = 0;
    downAccumRef.current = 0;
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    lastScrollTimeRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
  }, [router.asPath]);

  // Keep menuOpenRef synced and reset confirm state when closing drawer
  useEffect(() => {
    menuOpenRef.current = menuOpen;
    if (menuOpen) {
      applyHidden(false);
      revealedByHoverRef.current = false;
    } else {
      setConfirmReset(false);
    }
  }, [menuOpen]);

  // Auto-disarm two-step reset confirmation after 4 seconds
  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  const handleResetAllSiteData = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearAllSiteData();
    setConfirmReset(false);
    setMenuOpen(false);
    void router.push('/evaluate');
  };

  // Sync hidden state to <html> so sticky section pills glide up cleanly
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.headerHidden = headerHidden && !menuOpen ? 'true' : 'false';
    return () => {
      document.documentElement.dataset.headerHidden = 'false';
    };
  }, [headerHidden, menuOpen]);

  // Smart auto-hide: requires deliberate sustained upward scroll or a fast flick to reveal
  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollYRef.current = window.scrollY;
    lastScrollTimeRef.current = performance.now();

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const now = performance.now();
        const dt = Math.max(8, now - lastScrollTimeRef.current);
        const delta = y - lastScrollYRef.current;

        lastScrollYRef.current = y;
        lastScrollTimeRef.current = now;
        lastScrollEventTimeRef.current = now;

        if (y <= 56 || menuOpenRef.current || focusWithinRef.current) {
          upAccumRef.current = 0;
          downAccumRef.current = 0;
          applyHidden(false);
          revealedByHoverRef.current = false;
          return;
        }

        if (delta === 0 || hoverTopRef.current) {
          return;
        }

        if (delta > 0) {
          upAccumRef.current = 0;
          downAccumRef.current += delta;
          if (y > 96 && downAccumRef.current >= 28) {
            applyHidden(true);
            revealedByHoverRef.current = false;
            downAccumRef.current = 0;
          }
        } else {
          downAccumRef.current = 0;
          upAccumRef.current += Math.abs(delta);
          const velocity = Math.abs(delta) / dt;
          if (upAccumRef.current >= 160 || (velocity >= 2.2 && upAccumRef.current >= 55)) {
            applyHidden(false);
            revealedByHoverRef.current = false;
            upAccumRef.current = 0;
          }
        }
      });
    };

    const canHover = window.matchMedia('(hover: hover)').matches;
    const onMouseMove = (e: MouseEvent) => {
      if (!canHover) return;
      if (e.clientY <= 14) {
        if (performance.now() - lastScrollEventTimeRef.current < 260) return;
        hoverTopRef.current = true;
        if (headerHiddenRef.current) {
          revealedByHoverRef.current = true;
          applyHidden(false);
        }
      } else if (hoverTopRef.current && e.clientY > 84) {
        hoverTopRef.current = false;
        if (revealedByHoverRef.current && window.scrollY > 96 && !menuOpenRef.current && !focusWithinRef.current) {
          revealedByHoverRef.current = false;
          applyHidden(true);
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    if (canHover) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      if (canHover) {
        window.removeEventListener('mousemove', onMouseMove);
      }
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const leafColor = theme === 'dark' ? '#8EB3A0' : '#234739';
  const hideStartCta =
    router.pathname === '/evaluate' ||
    router.pathname === '/values' ||
    router.pathname === '/play';

  const navItems = [
    { href: '/', label: 'Home', Icon: Home, active: router.pathname === '/' },
    {
      href: '/tests',
      label: L(locale, t.tests, 'Archivio Test', 'Archiwum Testów'),
      Icon: LayoutGrid,
      active: router.pathname === '/tests' || router.pathname === '/play',
    },
    { href: '/atlas', label: t.atlas, Icon: Compass, active: router.pathname === '/atlas' },
    { href: '/values', label: 'OpenValues', Icon: Shield, active: router.pathname === '/values' },
    {
      href: '/results',
      label: t.results,
      Icon: BarChart3,
      active: router.pathname === '/results' && router.query.demo !== '1',
    },
    {
      href: '/results?demo=1',
      label: L(locale, 'Sample profile', 'Profilo di esempio', 'Przykładowy profil'),
      Icon: BookOpen,
      active: router.pathname === '/results' && router.query.demo === '1',
    },
  ];

  return (
    <>
      <header
        className="oa-header"
        data-hidden={headerHidden && !menuOpen}
        onFocus={() => {
          focusWithinRef.current = true;
          applyHidden(false);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            focusWithinRef.current = false;
          }
        }}
      >
        <div className="oa-header-inner">
          <Link href="/" className="oa-brand">
            <svg
              width="20"
              height="20"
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
                fill={leafColor}
                mask="url(#oa-header-leaf-cutout)"
              />
              <path
                d="M4.2 27.8L7.2 24.8"
                stroke={leafColor}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <span>OpenAxes</span>
          </Link>

          <nav className="oa-desktop-nav" aria-label={L(locale, 'Primary navigation', 'Navigazione principale', 'Nawigacja główna')}>
            <Link
              href="/tests"
              className="oa-nav-link"
              data-active={router.pathname === '/tests' || router.pathname === '/play'}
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
            <div className="oa-desktop-controls">
              <button
                type="button"
                className="oa-flag-btn"
                onClick={toggleLocale}
                aria-label={L(
                  locale,
                  'Current language: English. Switch to Italiano',
                  'Lingua attuale: Italiano. Passa a Polski',
                  'Aktualny język: Polski. Przełącz na English'
                )}
                title={L(locale, 'English → Italiano', 'Italiano → Polski', 'Polski → English')}
              >
                <CurrentFlagIcon locale={locale} />
              </button>
              <span className="oa-control-divider" aria-hidden="true" />
              <button
                type="button"
                className="oa-theme-inline-btn"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label={
                  theme === 'dark'
                    ? L(locale, 'Switch to light theme', 'Passa al tema chiaro', 'Przełącz na jasny motyw')
                    : L(locale, 'Switch to dark theme', 'Passa al tema scuro', 'Przełącz na ciemny motyw')
                }
                title={
                  theme === 'dark'
                    ? L(locale, 'Light theme', 'Tema chiaro', 'Jasny motyw')
                    : L(locale, 'Dark theme', 'Tema scuro', 'Ciemny motyw')
                }
              >
                {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
              </button>
            </div>

            {!hideStartCta && (
              <Link
                href="/evaluate"
                className="oa-btn oa-btn-primary"
                style={{
                  pointerEvents: 'auto',
                  height: '38px',
                  padding: '0 16px',
                  fontSize: '13px',
                  boxShadow: '0 4px 14px rgba(15, 25, 20, 0.16)',
                }}
              >
                {L(locale, 'Start →', 'Inizia →', 'Start →')}
              </Link>
            )}

            <button
              type="button"
              className="oa-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="oa-nav-drawer"
              aria-label={
                menuOpen
                  ? L(locale, 'Close menu', 'Chiudi menu', 'Zamknij menu')
                  : L(locale, 'Open menu', 'Apri menu', 'Otwórz menu')
              }
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <>
          <div
            className="oa-drawer-backdrop"
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
          />
          <aside
            id="oa-nav-drawer"
            className="oa-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={L(locale, 'Main menu', 'Menu principale', 'Menu główne')}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--hair)' }}>
              <span style={{ fontWeight: 700, fontSize: '17px', letterSpacing: '-0.02em', color: 'var(--ink-strong)' }}>
                OpenAxes
              </span>
              <button
                type="button"
                className="oa-menu-btn"
                onClick={() => setMenuOpen(false)}
                aria-label={L(locale, 'Close menu', 'Chiudi menu', 'Zamknij menu')}
                style={{ width: '34px', height: '34px' }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <nav className="oa-drawer-section" aria-label={L(locale, 'Navigation', 'Navigazione', 'Nawigacja')}>
              <span className="oa-drawer-label">{L(locale, 'Explore', 'Esplora', 'Eksploruj')}</span>
              {navItems.map(({ href, label, Icon, active }) => (
                <Link
                  key={href}
                  href={href}
                  className="oa-drawer-link"
                  data-active={active}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>

            <div className="oa-drawer-section" style={{ paddingTop: '14px', borderTop: '1px solid var(--hair)' }}>
              <span className="oa-drawer-label">{L(locale, 'Preferences', 'Preferenze', 'Ustawienia')}</span>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px', padding: '0 4px 10px' }}>
                {(
                  [
                    ['it', 'Italiano'],
                    ['en', 'English'],
                    ['pl', 'Polski'],
                  ] as const
                ).map(([code, name]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLocale(code)}
                    aria-pressed={locale === code}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      padding: '8px 6px',
                      borderRadius: '10px',
                      border: locale === code ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                      background: locale === code ? 'var(--brand-soft)' : 'var(--card-soft)',
                      color: locale === code ? 'var(--accent-em)' : 'var(--ink-strong)',
                      fontSize: '12px',
                      fontWeight: locale === code ? 600 : 500,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <CurrentFlagIcon locale={code} />
                    <span>{name}</span>
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', padding: '0 4px' }}>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  aria-pressed={theme === 'light'}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: theme === 'light' ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                    background: theme === 'light' ? 'var(--brand-soft)' : 'var(--card-soft)',
                    color: theme === 'light' ? 'var(--accent-em)' : 'var(--ink-strong)',
                    fontSize: '13px',
                    fontWeight: theme === 'light' ? 600 : 500,
                  }}
                >
                  <Sun size={15} aria-hidden="true" />
                  <span>{L(locale, 'Light', 'Chiaro', 'Jasny')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  aria-pressed={theme === 'dark'}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: theme === 'dark' ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                    background: theme === 'dark' ? 'var(--brand-soft)' : 'var(--card-soft)',
                    color: theme === 'dark' ? 'var(--accent-em)' : 'var(--ink-strong)',
                    fontSize: '13px',
                    fontWeight: theme === 'dark' ? 600 : 500,
                  }}
                >
                  <Moon size={15} aria-hidden="true" />
                  <span>{L(locale, 'Dark', 'Scuro', 'Ciemny')}</span>
                </button>
              </div>
            </div>

            <div className="oa-drawer-section" style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid var(--hair)' }}>
              <span className="oa-drawer-label">{L(locale, 'Test & Data', 'Dati e Test', 'Dane i test')}</span>
              <button
                type="button"
                className="oa-drawer-link"
                onClick={handleResetAllSiteData}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: confirmReset ? 'rgba(143, 71, 50, 0.12)' : 'transparent',
                  border: confirmReset ? '1px solid var(--accent-crimson)' : '1px solid transparent',
                  color: confirmReset ? 'var(--accent-crimson)' : 'var(--ink-strong)',
                  fontWeight: confirmReset ? 600 : 500,
                }}
              >
                <RotateCcw size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>
                  {confirmReset
                    ? L(locale, 'Click again to wipe all data', 'Clicca di nuovo per azzerare tutto', 'Kliknij ponownie, aby wyczyścić')
                    : L(locale, 'Reset test & site data', 'Azzera test e cache', 'Wyczyść test i dane')}
                </span>
              </button>
            </div>

            <div className="oa-drawer-section" style={{ paddingTop: '14px', borderTop: '1px solid var(--hair)' }}>
              <span className="oa-drawer-label">{L(locale, 'Project', 'Progetto', 'Projekt')}</span>
              <Link href="/legal#privacy" className="oa-drawer-link" onClick={() => setMenuOpen(false)}>
                <span>{L(locale, 'Privacy', 'Privacy', 'Prywatność')}</span>
              </Link>
              <Link href="/legal#terms" className="oa-drawer-link" onClick={() => setMenuOpen(false)}>
                <span>{L(locale, 'Terms', 'Termini', 'Regulamin')}</span>
              </Link>
              <a
                href="https://github.com/lexp-hub/openaxes"
                target="_blank"
                rel="noopener noreferrer"
                className="oa-drawer-link"
              >
                <span>GitHub</span>
                <ExternalLink size={14} aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--quiet)' }} />
              </a>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
