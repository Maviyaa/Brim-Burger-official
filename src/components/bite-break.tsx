'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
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

  // The ticker slides with a CSS animation (runs on the compositor, no scroll work).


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
