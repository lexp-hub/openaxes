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
 * Bidirectional two-way IntersectionObserver hook for smooth entrance animations
 * on both scroll-down and scroll-up. Resets ONLY when an element is completely
 * outside the viewport (`bottom <= 0` or `top >= window.innerHeight`), so tall
 * sections and partially visible cards never disappear mid-screen.
 */
export function useInView<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
}): { ref: React.RefObject<T | null>; state: RevealState } {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<RevealState>('ready');
  const stateRef = useRef<RevealState>('ready');
  const threshold = options?.threshold ?? 0;
  const rootMargin = options?.rootMargin ?? '0px';

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const updateState = (next: RevealState) => {
      if (stateRef.current !== next) {
        stateRef.current = next;
        setState(next);
      }
    };

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      updateState('ready');
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.bottom <= 0) {
      updateState('pending-up');
    } else if (rect.top >= window.innerHeight) {
      updateState('pending-down');
    } else {
      updateState('ready');
    }

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (stateRef.current === 'pending-up') {
              updateState('revealed-up');
            } else if (stateRef.current === 'pending-down') {
              updateState('revealed-down');
            }
          } else {
            if (entry.boundingClientRect.bottom <= 0) {
              updateState('pending-up');
            } else if (entry.boundingClientRect.top >= window.innerHeight) {
              updateState('pending-down');
            }
          }
        }
      },
      { threshold, rootMargin }
    );
    obs.observe(el);

    return () => {
      obs.disconnect();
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
 * Bidirectional two-way scroll reveal wrapper (replays smoothly on scroll down and up).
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
