'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

// Only the food moves: it rises and fills out as the card scrolls in, scrubbed
// to scroll so it reverses naturally. Card text and links never move.
export function MenuCardMotion({ children, index, className }: {
  children: ReactNode;
  index: number;
  className?: string;
}) {
  const card = useRef<HTMLElement>(null);

  useGSAP(() => {
    const element = card.current;
    if (!element) return;
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 761px)' }, context => {
      const { motion, desktop } = context.conditions as Record<string, boolean>;
      if (!motion) return;
      gsap.fromTo(element,
        { '--menu-food-y': `${desktop ? 48 : 28}px`, '--menu-food-scale': .92, '--menu-food-shadow': .45 },
        {
          '--menu-food-y': '0px', '--menu-food-scale': 1, '--menu-food-shadow': 1, ease: 'power2.out',
          // Desktop cards share a row, so offset each by scroll distance, never a timer.
          scrollTrigger: { trigger: element, start: `top ${desktop ? 100 - index * 4.5 : 100}%`, end: 'top 42%', scrub: .5 },
        });
    });
    return () => mm.revert();
  }, { scope: card });

  return <article ref={card} className={className} data-menu-motion>{children}</article>;
}
