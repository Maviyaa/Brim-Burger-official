'use client';

import { useEffect } from 'react';
import './scroll-choreography.css';

export function ScrollChoreography() {
  useEffect(() => {
    const elements = [...document.querySelectorAll<HTMLElement>('.editorial-home [data-reveal], .site-footer .footer-brand')];
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let observer: IntersectionObserver | null = null;
    function reveal(element: HTMLElement) {
      element.dataset.revealed = 'true';
      observer?.unobserve(element);
    }
    function setup() {
      observer?.disconnect();
      if (media.matches || typeof IntersectionObserver === 'undefined') {
        elements.forEach(element => { delete element.dataset.revealReady; reveal(element); });
        return;
      }
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) reveal(entry.target as HTMLElement);
      }), { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      elements.forEach(element => {
        // Never hide already-visible content, including restored scroll positions.
        if (element.getBoundingClientRect().top < window.innerHeight - 30) reveal(element);
        if (element.dataset.revealed !== 'true') {
          element.dataset.revealReady = 'true';
          observer?.observe(element);
        }
      });
    }
    const focus = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      const element = event.target.closest<HTMLElement>('[data-reveal-ready]');
      if (element) reveal(element);
    };
    setup();
    media.addEventListener('change', setup);
    document.addEventListener('focusin', focus);
    return () => {
      observer?.disconnect();
      media.removeEventListener('change', setup);
      document.removeEventListener('focusin', focus);
      elements.forEach(element => { delete element.dataset.revealReady; delete element.dataset.revealed; });
    };
  }, []);
  return null;
}
