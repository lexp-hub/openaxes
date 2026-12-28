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
 * Bidirectional IntersectionObserver hook that replays crisp entrances both
 * scrolling down and scrolling back up. Strict off-screen-only reset guarantees
 * tall sections never disappear while any part remains in the viewport, and
 * a rAF-throttled scroll listener catches fast anchor jumps immediately.
 */
export function useInView<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
}): { ref: React.RefObject<T | null>; state: RevealState } {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<RevealState>('ready');
  const lastStateRef = useRef<RevealState>('ready');
  const threshold = options?.threshold ?? 0;
  const rootMargin = options?.rootMargin ?? '-20px 0px -40px 0px';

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

    const syncFromRect = (rect: DOMRect) => {
      const vh = window.innerHeight;
      if (rect.top >= vh - 8) {
        commit('pending-down');
      } else if (rect.bottom <= 8) {
        commit('pending-up');
      } else {
        commit(lastStateRef.current === 'pending-up' ? 'revealed-up' : 'revealed-down');
      }
    };

    syncFromRect(el.getBoundingClientRect());

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const rect = entry.boundingClientRect;
          const vh = window.innerHeight;
          if (entry.isIntersecting || (rect.bottom > 12 && rect.top < vh - 12)) {
            commit(lastStateRef.current === 'pending-up' ? 'revealed-up' : 'revealed-down');
          } else if (rect.top >= vh - 8) {
            commit('pending-down');
          } else if (rect.bottom <= 8) {
            commit('pending-up');
          }
        }
      },
      { threshold, rootMargin }
    );
    obs.observe(el);

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.bottom > 12 && rect.top < vh - 12) {
          commit(lastStateRef.current === 'pending-up' ? 'revealed-up' : 'revealed-down');
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      obs.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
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
 * Single-block one-shot scroll reveal wrapper (crisp opacity + subtle lift, zero blur).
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
