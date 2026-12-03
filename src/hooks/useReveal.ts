import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function extractTargetAnchorId(routerHash?: string): string | null {
  if (routerHash && routerHash.length > 1) {
    const clean = routerHash.slice(1);
    if (clean && !clean.startsWith('/')) {
      try {
        return decodeURIComponent(clean);
      } catch {
        return clean;
      }
    }
  }

  const rawHash = window.location.hash;
  if (!rawHash) return null;
  const lastHashIndex = rawHash.lastIndexOf('#');
  if (lastHashIndex <= 0 && rawHash.startsWith('#/')) return null;
  const fragment = rawHash.slice(lastHashIndex + 1);
  if (!fragment || fragment.startsWith('/')) return null;
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
}

function revealElementsForAnchor(targets: HTMLElement[], anchorId: string | null) {
  if (!anchorId) return;
  const anchorEl = document.getElementById(anchorId);
  if (!anchorEl) return;
  for (const el of targets) {
    if (el === anchorEl || el.contains(anchorEl) || anchorEl.contains(el)) {
      el.classList.add('is-in');
    }
  }
}

/**
 * Observes [data-reveal] and [data-reveal-tile] elements once per mount/route
 * with generous pre-reveal margins, immediate anchor reveal, reduced-motion
 * handling, and a 600ms safety fallback so nothing stays hidden at opacity: 0.
 */
export function useReveal(depKey?: string) {
  const { hash } = useLocation();

  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-tile]')
    );
    if (!targets.length) return;

    const revealAll = () => {
      for (const el of targets) {
        el.classList.add('is-in');
      }
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }

    const revealAnchorSection = () => {
      revealElementsForAnchor(targets, extractTargetAnchorId());
    };

    revealElementsForAnchor(targets, extractTargetAnchorId(hash));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '200px 0px 200px 0px', threshold: 0.05 }
    );

    for (const el of targets) {
      if (el.classList.contains('is-in')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 200 && rect.bottom > -200) {
        el.classList.add('is-in');
      } else {
        observer.observe(el);
      }
    }

    window.addEventListener('hashchange', revealAnchorSection);
    window.addEventListener('popstate', revealAnchorSection);

    // Guarantee every section and tile becomes visible within 600ms even if IO hasn't fired
    const fallbackTimer = window.setTimeout(() => {
      revealAll();
      observer.disconnect();
    }, 600);

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', revealAnchorSection);
      window.removeEventListener('popstate', revealAnchorSection);
      window.clearTimeout(fallbackTimer);
    };
  }, [depKey]);

  useEffect(() => {
    const anchorId = extractTargetAnchorId(hash);
    if (!anchorId) return;
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-tile]')
    );
    revealElementsForAnchor(targets, anchorId);
  }, [hash]);
}
