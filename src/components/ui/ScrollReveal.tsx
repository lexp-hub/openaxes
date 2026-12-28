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
 * One-shot IntersectionObserver hook for crisp, reliable entrance animations.
 * Once a section enters the viewport it stays visible forever — preventing
 * disappearing charts/bands on fast jumps, short screens, or print/PDF export.
 */
export function useInView<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
}): { ref: React.RefObject<T | null>; state: RevealState } {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<RevealState>('ready');
  const revealedRef = useRef<boolean>(false);
  const threshold = options?.threshold ?? 0.01;
  const rootMargin = options?.rootMargin ?? '0px 0px -28px 0px';

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined' || revealedRef.current) return;

    const reveal = () => {
      if (!revealedRef.current) {
        revealedRef.current = true;
        setState('revealed-down');
      }
    };

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      reveal();
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 20) {
      reveal();
      return;
    }

    setState('pending-down');

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 20) {
            reveal();
            obs.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin }
    );
    obs.observe(el);

    let rafId: number | null = null;
    const onScroll = () => {
      if (revealedRef.current || rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (revealedRef.current) return;
        const r = el.getBoundingClientRect();
        if (r.top <= window.innerHeight + 20) {
          reveal();
          obs.disconnect();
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
