import Link from 'next/link';
import { useRouter } from 'next/router';

export function Header() {
  const router = useRouter();

  return (
    <header className="oa-header">
      <div className="oa-header-inner">
        <Link href="/" className="oa-brand">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <polygon
              points="12,2 21,7 21,17 12,22 3,17 3,7"
              stroke="#38bdf8"
              strokeWidth="1.75"
            />
            <circle cx="12" cy="12" r="3" fill="#a78bfa" />
          </svg>
          <span>OpenAxes</span>
          <span className="oa-badge">ZERO-TELEMETRY</span>
        </Link>

        <nav className="oa-nav" aria-label="Primary Navigation">
          <Link href="/" data-active={router.pathname === '/'}>
            Overview
          </Link>
          <Link href="/evaluate" data-active={router.pathname === '/evaluate'}>
            Evaluate
          </Link>
          <Link href="/results" data-active={router.pathname === '/results'}>
            Topology &amp; Results
          </Link>
        </nav>
      </div>
    </header>
  );
}
