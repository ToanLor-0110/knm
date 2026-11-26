import { useEffect } from 'react';

/**
 * Observes [data-reveal] and [data-reveal-tile] elements once per mount/route
 * and adds `.is-in` when intersecting so motion respects reduced-motion rules
 * and never leaves elements hidden.
 */
export function useReveal(depKey?: string) {
  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-tile]')
    );
    if (!targets.length) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );

    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add('is-in');
      } else {
        observer.observe(el);
      }
    }

    return () => observer.disconnect();
  }, [depKey]);
}
