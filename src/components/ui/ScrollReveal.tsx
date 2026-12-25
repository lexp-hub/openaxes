import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Lightweight GPU-composited scroll reveal with subtle blur-to-sharp entrance.
 * Content starts visible for SSR/initial paint and only animates elements that
 * begin below the initial viewport, guaranteeing zero stuck-invisible sections
 * and zero layout shift.
 */
export function ScrollReveal({ children, delayMs = 0, className, style }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<'ready' | 'pending' | 'revealed'>('ready');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setState('revealed');
      return;
    }

    // Elements already in/above the viewport stay immediately crisp with zero flicker
    if (el.getBoundingClientRect().top <= window.innerHeight * 0.96) {
      setState('revealed');
      return;
    }

    setState('pending');
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState('revealed');
            obs.disconnect();
            return;
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -32px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={['oa-reveal', className].filter(Boolean).join(' ')}
      data-state={state}
      style={{
        transitionDelay: state === 'revealed' && delayMs > 0 ? `${delayMs}ms` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
