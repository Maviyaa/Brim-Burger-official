'use client';

import { useEffect, type RefObject } from 'react';

// Scroll-driven scenes share the same scheduling policy: at most one update per
// frame, and no scroll work while the scene is outside the viewport.
export function useScrollScene<T extends HTMLElement>(ref: RefObject<T | null>, update: (element: T) => void) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    let nearby = true;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const schedule = () => {
      if (!nearby || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; update(element); });
    };
    const refresh = () => update(element);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      // Set the final state when a scene exits, including fast scrolls.
      refresh();
    }, { rootMargin: '150px 0px' });
    refresh();
    observer?.observe(element);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', refresh);
    media.addEventListener('change', refresh);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', refresh);
      media.removeEventListener('change', refresh);
    };
  }, [ref, update]);
}

export function headerHeight() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 88;
}

export function clampProgress(value: number) { return Math.max(0, Math.min(1, value)); }
