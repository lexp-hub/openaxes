import Link from 'next/link';
import { useRouter } from 'next/router';

export function Header() {
  const router = useRouter();

  return (
    <header className="oa-header">
      <div className="oa-header-inner">
        <Link href="/" className="oa-brand">
          <svg
            width="24"
            height="24"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="22.25" strokeWidth="4" stroke="#0D3128" />
            <path d="M32 14V50" strokeWidth="4" strokeLinecap="round" stroke="#0D3128" />
            <path d="M32 34L46 20" strokeWidth="4" strokeLinecap="round" stroke="#0D3128" />
            <circle cx="46" cy="20" r="5" fill="#8B1224" />
          </svg>
          <span>OpenAxes</span>
        </Link>

        <nav className="oa-nav" aria-label="Primary Navigation">
          <Link href="/#axes">Axes</Link>
          <Link href="/evaluate" data-active={router.pathname === '/evaluate'}>
            Evaluate
          </Link>
          <Link href="/results" data-active={router.pathname === '/results'}>
            Results
          </Link>
        </nav>

        <Link
          href="/evaluate"
          className="oa-btn oa-btn-primary"
          style={{ padding: '0.48rem 1rem', fontSize: '0.85rem' }}
        >
          Start →
        </Link>
      </div>
    </header>
  );
}
