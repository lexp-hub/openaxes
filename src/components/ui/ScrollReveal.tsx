import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type RevealState = 'ready' | 'pending' | 'revealed';

/**
 * Helper for passing `--oa-i` stagger index as a typed React `CSSProperties`.
 */
export function staggerStyle(index: number, extra?: CSSProperties): CSSProperties {
  return {
    ['--oa-i' as string]: index,
    ...extra,
  } as CSSProperties;
}

/**
 * Lightweight IntersectionObserver hook that powers coordinated scroll choreography
 * (telescoping color bars, staggered card cascades, rising chart bars, icon pops).
 * Elements already inside or above the viewport stay immediately crisp with zero
 * flicker or stuck-invisible sections.
 */
export function useInView<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
}): { ref: React.RefObject<T | null>; state: RevealState } {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<RevealState>('ready');
  const threshold = options?.threshold ?? 0.12;
  const rootMargin = options?.rootMargin ?? '0px 0px -64px 0px';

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

    const rect = el.getBoundingClientRect();
    // Already visible on initial load or already scrolled past -> stay crisp immediately
    if (rect.top <= window.innerHeight * 0.92 || rect.bottom < 0) {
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
      { threshold, rootMargin }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, rootMargin]);

  return { ref, state };
}

interface ScrollRevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Single-block scroll reveal wrapper with subtle blur-to-sharp entrance.
 */
export function ScrollReveal({ children, delayMs = 0, className, style }: ScrollRevealProps) {
  const { ref, state } = useInView<HTMLDivElement>();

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
