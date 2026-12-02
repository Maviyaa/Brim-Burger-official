'use client';

import { useCallback, useRef, type ReactNode } from 'react';
import { useScrollScene, clampProgress } from './use-scroll-scene';

const ease = (progress:number) => progress * progress * (3 - 2 * progress);

export function FooterMotion({children}:{children:ReactNode}) {
  const footer = useRef<HTMLElement>(null);
  const update = useCallback((element:HTMLElement) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rect = element.getBoundingClientRect();
    const signature = element.querySelector('.footer-signature-window')?.getBoundingClientRect();
    const progress = reduced ? 1 : ease(clampProgress((window.innerHeight - rect.top) / (window.innerHeight * .55)));
    const brandProgress = reduced ? 1 : ease(clampProgress((window.innerHeight - (signature?.top ?? rect.top)) / (window.innerHeight * .65)));
    element.style.setProperty('--footer-copy-y',`${(1-progress)*24}px`);
    element.style.setProperty('--footer-brand-y',`${(1-brandProgress)*40}px`);
  },[]);
  useScrollScene(footer,update);
  return <footer ref={footer} id="site-footer" className="site-footer">{children}</footer>;
}
