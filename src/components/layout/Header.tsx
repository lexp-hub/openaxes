import Link from 'next/link';
import { useRouter } from 'next/router';

export function Header() {
  const router = useRouter();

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
          Axes
        </Link>
        <Link
          href="/evaluate"
          className="oa-nav-link"
          data-active={router.pathname === '/evaluate'}
        >
          Evaluate
        </Link>
        <Link
          href="/results"
          className="oa-nav-link"
          data-active={router.pathname === '/results'}
        >
          Results
        </Link>
        <Link
          href="/evaluate"
          className="oa-btn oa-btn-primary"
          style={{ padding: '7px 15px', fontSize: '12px', letterSpacing: '0.04em' }}
        >
          START
        </Link>
      </nav>
    </header>
  );
}
