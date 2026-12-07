import Link from 'next/link';
import { useRouter } from 'next/router';

export function Header() {
  const router = useRouter();

  return (
    <header className="oa-header">
      <div className="oa-header-inner">
        <Link href="/" className="oa-brand">
          <svg
            width="28"
            height="28"
            viewBox="0 0 128 128"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M35 10H93L118 35V93L93 118H35L10 93V35L35 10Z"
              strokeWidth="5"
              stroke="#0D3128"
            />
            <path
              d="M99 40L79 43L48 64L79 85L99 89M79 43L99 64L79 85"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              stroke="#0D3128"
            />
            <path
              d="M48 26L52 53L66 39L57 57L75 55L59 64L70 71L56 70L63 88L52 75L48 102L44 74L31 87L39 70L22 72L37 64L27 49L40 57L33 36L44 53L48 26Z"
              fill="#0D3128"
            />
            <path d="M48 26L52 53L48 64L44 53L48 26Z" fill="#8B1224" />
            <circle cx="79" cy="43" r="4.5" fill="#0D3128" />
            <circle cx="79" cy="85" r="4.5" fill="#0D3128" />
            <circle cx="99" cy="40" r="5" fill="#8B1224" />
            <circle cx="99" cy="64" r="5" fill="#8B1224" />
            <circle cx="99" cy="89" r="5" fill="#8B1224" />
          </svg>
          <span>OpenAxes</span>
          <span className="oa-badge">ZERO-TELEMETRY</span>
        </Link>

        <nav className="oa-nav" aria-label="Primary Navigation">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#ten-axes">10 Axes</Link>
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
          style={{ padding: '0.5rem 1.05rem', fontSize: '0.85rem' }}
        >
          Start →
        </Link>
      </div>
    </header>
  );
}
