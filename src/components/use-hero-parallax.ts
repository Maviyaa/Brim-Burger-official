'use client';

import { useEffect, type RefObject } from 'react';

export function useHeroParallax(stage: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof window === 'undefined' || !window.matchMedia ||
        !window.requestAnimationFrame || !window.cancelAnimationFrame) return;

    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number | null = null;
    let x = 0;
    let y = 0;

    const reset = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      element.removeAttribute('data-lit');
      element.style.setProperty('--hero-x', '0');
      element.style.setProperty('--hero-y', '0');
    };
    const axis = (position: number, size: number) =>
      Math.max(-1, Math.min(1, 2 * position / size - 1)).toFixed(4);
    const update = () => {
      frame = null;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return reset();
      element.toggleAttribute('data-lit', true);
      element.style.setProperty('--hero-x', axis(x - rect.left, rect.width));
      element.style.setProperty('--hero-y', axis(y - rect.top, rect.height));
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !mouse.matches || reduced.matches) return;
      x = event.clientX;
      y = event.clientY;
      if (frame === null) frame = window.requestAnimationFrame(update);
    };

    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', reset);
    element.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    for (const query of [mouse, reduced]) {
      if (query.addEventListener) query.addEventListener('change', reset);
      else query.addListener?.(reset);
    }
    return () => {
      reset();
      element.style.removeProperty('--hero-x');
      element.style.removeProperty('--hero-y');
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', reset);
      element.removeEventListener('pointercancel', reset);
      window.removeEventListener('blur', reset);
      for (const query of [mouse, reduced]) {
        if (query.removeEventListener) query.removeEventListener('change', reset);
        else query.removeListener?.(reset);
      }
    };
  }, [stage]);
}
