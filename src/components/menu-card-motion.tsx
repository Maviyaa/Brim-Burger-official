'use client';

import { useCallback, useRef, type ReactNode } from 'react';
import { clampProgress, useScrollScene } from './use-scroll-scene';

function settle(element: HTMLElement) {
  element.style.setProperty('--menu-food-y', '0px');
  element.style.setProperty('--menu-food-scale', '1');
  element.style.setProperty('--menu-food-shadow', '1');
}

// Only the food moves. Measuring the stationary card avoids feedback between
// scroll position and transforms; links and their text never move under focus.
export function MenuCardMotion({ children, index, className }: {
  children: ReactNode;
  index: number;
  className?: string;
}) {
  const card = useRef<HTMLElement>(null);
  const update = useCallback((element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || rect.height <= 0 || element.contains(document.activeElement)) {
      settle(element);
      return;
    }

    const desktop = window.matchMedia('(min-width: 761px)').matches;
    const viewport = window.innerHeight;
    // Desktop cards share a row, so stagger by scroll distance, never a timer.
    // Stacked mobile cards each use their own position with no extra delay.
    const delay = desktop ? index * viewport * .045 : 0;
    const entry = clampProgress((viewport - rect.top - delay) / Math.max(1, viewport * .6));
    const progress = entry * entry * (3 - 2 * entry);
    element.style.setProperty('--menu-food-y', `${(1 - progress) * (desktop ? 48 : 28)}px`);
    element.style.setProperty('--menu-food-scale', `${.92 + progress * .08}`);
    element.style.setProperty('--menu-food-shadow', `${.45 + progress * .55}`);
  }, [index]);
  useScrollScene(card, update);

  return <article ref={card} className={className} data-menu-motion
    onFocusCapture={() => { if (card.current) settle(card.current); }}>{children}</article>;
}
