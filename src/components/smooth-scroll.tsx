'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { ScrollTrigger } from '@/lib/gsap';
import 'lenis/dist/lenis.css';
import './smooth-scroll.css';

// Respect native touch scrolling, browser zoom, modal scroll and keyboard input.
export function SmoothScroll() {
  useEffect(() => {
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer=window.matchMedia('(pointer: fine)');
    let scroller:Lenis|null=null;
    function sync() {
      scroller?.destroy();scroller=null;
      if(reduced.matches||!pointer.matches)return;
      scroller=new Lenis({
        autoRaf:true,lerp:.14,smoothWheel:true,syncTouch:false,wheelMultiplier:1,
        respectReducedMotion:true,stopInertiaOnNavigate:true,
        anchors:{offset:-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'))||88)},
        prevent:node=>Boolean(node.closest('dialog, textarea, select, [data-lenis-prevent]')),
        virtualScroll:({event})=>!event.ctrlKey&&!event.shiftKey&&!document.querySelector('dialog[open]'),
      });
      // Keep pinned GSAP scenes in lockstep with the smoothed scroll position.
      scroller.on('scroll',ScrollTrigger.update);
    }
    sync();
    reduced.addEventListener('change',sync);
    pointer.addEventListener('change',sync);
    return()=>{scroller?.destroy();reduced.removeEventListener('change',sync);pointer.removeEventListener('change',sync);};
  },[]);
  return null;
}
