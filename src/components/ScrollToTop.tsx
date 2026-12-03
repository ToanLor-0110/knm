import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function scrollToElementById(id: string): boolean {
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {
    decodedId = id;
  }
  const target = document.getElementById(decodedId) ?? document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}

export function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    const targetId = hash.slice(1);
    if (!targetId) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    let rafId = 0;
    let attempts = 0;
    const maxAttempts = 12;

    const tryScroll = () => {
      if (scrollToElementById(targetId)) return;
      attempts += 1;
      if (attempts < maxAttempts) {
        rafId = window.requestAnimationFrame(tryScroll);
      }
    };

    // Wait a frame so newly mounted route content and layout are ready before smooth scrolling
    rafId = window.requestAnimationFrame(tryScroll);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname, hash, key]);

  return null;
}
