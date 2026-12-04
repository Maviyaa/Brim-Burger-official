'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import './home-3d.css';

/*
  Home-page depth:
  - content sections tilt up out of the page in perspective as they arrive (scrubbed);
  - bite-break copy swings in on its X axis;
  - [data-tilt] cards lean towards the pointer.
  Bands' landing spots are never transformed, so the travelling burger's
  measurements stay exact.
*/
export function Home3D() {
  const anchor = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const page = anchor.current?.closest('.editorial-home');
    if (!page) return;
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', fine: '(pointer: fine)' }, context => {
      const { motion, fine } = context.conditions as Record<string, boolean>;
      if (!motion) return;

      // Sections rise out of the page like a card being lifted.
      page.querySelectorAll<HTMLElement>('.burger-layer[data-lane]').forEach(layer => {
        const content = layer.firstElementChild as HTMLElement | null;
        if (!content || content.querySelector('[style*="sticky"], .sides-stage')) return;
        gsap.fromTo(content, { rotationX: 9, y: 70, transformPerspective: 1600, transformOrigin: '50% 0%' }, {
          rotationX: 0, y: 0, ease: 'none',
          scrollTrigger: { trigger: layer, start: 'top bottom', end: 'top 35%', scrub: .5 },
        });
      });

      // Band copy swings in on its X axis.
      page.querySelectorAll<HTMLElement>('.bite-break-copy').forEach(copy => {
        gsap.fromTo(copy, { rotationX: -38, rotationY: copy.closest('[data-side="left"]') ? -10 : 10, transformPerspective: 900, transformOrigin: '50% 100%' }, {
          rotationX: 0, rotationY: 0, ease: 'none',
          scrollTrigger: { trigger: copy, start: 'top bottom', end: 'center 55%', scrub: .5 },
        });
      });

      if (!fine) return;
      // Cards lean towards the pointer.
      const detach: (() => void)[] = [];
      page.querySelectorAll<HTMLElement>('[data-tilt]').forEach(card => {
        gsap.set(card, { transformPerspective: 900 });
        const rx = gsap.quickTo(card, 'rotationX', { duration: .5, ease: 'power3' });
        const ry = gsap.quickTo(card, 'rotationY', { duration: .5, ease: 'power3' });
        const move = (event: PointerEvent) => {
          const box = card.getBoundingClientRect();
          ry(((event.clientX - box.left) / box.width - .5) * 10);
          rx(-((event.clientY - box.top) / box.height - .5) * 8);
        };
        const leave = () => { rx(0); ry(0); };
        card.addEventListener('pointermove', move);
        card.addEventListener('pointerleave', leave);
        detach.push(() => { card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', leave); });
      });
      return () => detach.forEach(off => off());
    });
    return () => mm.revert();
  });

  return <span ref={anchor} hidden/>;
}
