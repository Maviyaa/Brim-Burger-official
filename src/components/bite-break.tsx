'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { PinIcon, Star } from './icons';
import './bite-break.css';

/*
  A "bite break": a loud full-bleed band between home sections with a reserved
  landing spot (.bite-break-slot). The hero's travelling burger drops into that
  spot with a flip, takes its bites there, and rides away with the band.
  Copy has a burger and a shake version; the page shows the one that matches
  html[data-burger-companion] (set by the hero while motion is on).
*/

type Copy = { title: [string, string]; line: string; sticker: string };

export function BiteBreak({ side, tone, burger, shake, children }: {
  side: 'left' | 'right' | 'center';
  tone: 'paper' | 'ink';
  burger: Copy;
  shake: Copy;
  children?: ReactNode;
}) {
  const band = useRef<HTMLElement>(null);

  useGSAP(() => {
    const element = band.current;
    if (!element) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // The ticker slides with scroll, alternating direction band to band.
      const direction = element.dataset.side === 'left' ? 1 : -1;
      gsap.fromTo(element.querySelector('.bite-break-ticker-track'), { xPercent: direction > 0 ? -25 : 0 }, {
        xPercent: direction > 0 ? 0 : -25, ease: 'none',
        scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      // The big words lean in as the band crosses the screen.
      gsap.fromTo(element.querySelectorAll('.bite-break-word'), { xPercent: (index: number) => (index ? 6 : -6) }, {
        xPercent: 0, ease: 'none',
        scrollTrigger: { trigger: element, start: 'top bottom', end: 'center center', scrub: true },
      });
    });
    return () => mm.revert();
  }, { scope: band });

  const copy = (data: Copy, kind: 'burger' | 'shake') => <div className="bite-break-copy" data-kind={kind}>
    <span className="bite-break-sticker" aria-hidden="true"><Star/>{data.sticker}</span>
    <h2 className="bite-break-title">
      <span className="bite-break-word">{data.title[0]}</span>
      <span className="bite-break-word bite-break-word--outline">{data.title[1]}</span>
    </h2>
    <p className="bite-break-line">{data.line}</p>
  </div>;

  return <section ref={band} className={`bite-break bite-break--${tone} bite-break--${side}`} data-side={side} aria-label={burger.title.join(' ')}>
    <div className="bite-break-ticker" aria-hidden="true">
      <div className="bite-break-ticker-track">
        {Array.from({ length: 12 }, (_, index) => <span key={index}>BIG. JUICY. BRIM. <Star/></span>)}
      </div>
    </div>
    <div className="bite-break-inner">
      {copy(burger, 'burger')}
      {copy(shake, 'shake')}
      <div className="bite-break-slot" aria-hidden="true"/>
      {children && <div className="bite-break-actions">{children}</div>}
    </div>
  </section>;
}

export function FinishActions() {
  return <>
    <Link href="/menu/" className="button bite-break-button">See the full menu</Link>
    <Link href="/locations/" className="bite-break-link"><PinIcon/>Find a BRIM</Link>
  </>;
}
