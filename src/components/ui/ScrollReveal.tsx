import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type RevealState =
  | 'ready'
  | 'pending-down'
  | 'pending-up'
  | 'revealed-down'
  | 'revealed-up';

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
 * Lightweight IntersectionObserver hook that powers repeatable, bidirectional
 * scroll choreography (telescoping color bars, staggered card cascades, rising
 * chart bars, icon pops). Scrolling back into a section replays the animation,
 * and scrolling UP triggers the inverse direction.
 */
export function useInView<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
}): { ref: React.RefObject<T | null>; state: RevealState } {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<RevealState>('ready');
  const lastStateRef = useRef<RevealState>('ready');
  const threshold = options?.threshold ?? 0.06;
  const rootMargin = options?.rootMargin ?? '-20px 0px -48px 0px';

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const commit = (next: RevealState) => {
      if (lastStateRef.current !== next) {
        lastStateRef.current = next;
        setState(next);
      }
    };

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      commit('revealed-down');
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.94) {
      commit('pending-down');
    } else if (rect.bottom < 0) {
      commit('pending-up');
    } else {
      commit('revealed-down');
    }

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            commit(lastStateRef.current === 'pending-up' ? 'revealed-up' : 'revealed-down');
          } else {
            if (entry.boundingClientRect.top >= window.innerHeight * 0.5) {
              commit('pending-down');
            } else {
              commit('pending-up');
            }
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
 * Single-block scroll reveal wrapper with subtle bidirectional blur-to-sharp entrance.
 */
export function ScrollReveal({ children, delayMs = 0, className, style }: ScrollRevealProps) {
  const { ref, state } = useInView<HTMLDivElement>();
  const isRevealed = state === 'revealed-down' || state === 'revealed-up';

  return (
    <div
      ref={ref}
      className={['oa-reveal', className].filter(Boolean).join(' ')}
      data-state={state}
      style={{
        transitionDelay: isRevealed && delayMs > 0 ? `${delayMs}ms` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
