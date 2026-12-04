'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

// Register once for the whole app. Importing this module from any client
// component guarantees the plugins exist before the first useGSAP() runs.
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  // Mobile URL bars resize the viewport while scrolling; the journey is sized
  // with svh units, so these resizes must not re-measure pinned scenes.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger, useGSAP };
