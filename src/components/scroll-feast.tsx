'use client';

import Link from 'next/link';
import { useCallback, useRef } from 'react';
import { FoodImage } from './food-image';
import { useScrollScene, clampProgress, headerHeight } from './use-scroll-scene';
import './scroll-feast.css';

const ease = (value: number) => value * value * (3 - 2 * value);

export function ScrollFeast() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const update = useCallback((element: HTMLElement) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Static content remains complete before JS and with reduced motion.
    const motion = String(!reduced);
    if (element.dataset.feastMotion !== motion) element.dataset.feastMotion = motion;
    const rect = element.getBoundingClientRect();
    const stageHeight = stage.current?.getBoundingClientRect().height || window.innerHeight - headerHeight();
    const distance = rect.height - stageHeight;
    const progress = reduced || distance <= 1 ? 1 : clampProgress((headerHeight() - rect.top) / distance);
    const travel = ease(clampProgress((progress - .05) / .85));
    const arc = 4 * travel * (1 - travel);
    const opening = 1 - ease(clampProgress(travel / .32));
    const ending = ease(clampProgress((travel - .68) / .27));
    // The same scroll position produces the same pose, including on reverse scroll.
    // Copy clears the centre while the photographed burger crosses the screen.
    element.style.setProperty('--feast-progress', `${travel}`);
    element.style.setProperty('--feast-lift', `${-24 * arc}px`);
    element.style.setProperty('--feast-rotation', `${-9 + 16 * travel}deg`);
    element.style.setProperty('--feast-zoom', `${1 + .08 * arc}`);
    element.style.setProperty('--feast-opening', `${opening}`);
    element.style.setProperty('--feast-opening-x', `${-36 * (1 - opening)}px`);
    element.style.setProperty('--feast-ending', `${ending}`);
    element.style.setProperty('--feast-ending-x', `${36 * (1 - ending)}px`);
  }, []);
  useScrollScene(section, update);

  return <section ref={section} id="brim-moment" className="scroll-feast" aria-label="The BRIM experience">
    <div ref={stage} className="feast-sticky">
      <p className="feast-kicker">Big flavour. Up close.</p>
      <h2 className="feast-accessible-title">Big flavour in every bite.</h2>
      <div className="feast-headline feast-headline--opening" aria-hidden="true">GET<br/>CLOSER.</div>
      <div className="feast-headline feast-headline--ending" aria-hidden="true">EVERY.<br/>BITE.</div>
      <div className="feast-product">
        <FoodImage src="/images/motion/burger-900.webp"
          srcSet="/images/motion/burger-480.webp 480w, /images/motion/burger-900.webp 854w"
          alt="The BRIM Burger with double American cheese, gherkins and signature sauces"
          width="854" height="615" loading="lazy" sizes="(max-width: 900px) 96vw, 62vw"/>
      </div>
      <div className="feast-footer">
        <div className="feast-caption">
          <p>The BRIM Burger</p>
          <span>Double cheese. Signature sauce.</span>
        </div>
        <Link href="/menu/?category=beef-burgers" className="feast-menu-link">Find your favourite</Link>
      </div>
    </div>
  </section>;
}
