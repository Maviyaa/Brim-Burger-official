'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef } from 'react';
import { FoodImage } from './food-image';
import { useScrollScene, clampProgress, headerHeight } from './use-scroll-scene';
import './scroll-feast.css';

const ease = (value: number) => value * value * (3 - 2 * value);

export function ScrollFeast() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const setBiteReady = useCallback((ready: boolean) => {
    if (section.current) section.current.dataset.biteReady = String(ready);
  }, []);

  useEffect(() => {
    const photo = section.current?.querySelector<HTMLImageElement>('.feast-burger--bitten');
    if (photo?.complete) setBiteReady(photo.naturalWidth > 0);
  }, [setBiteReady]);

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
    // One bite arrives with the closing headline. Every effect is a scroll pose,
    // so rewinding restores the burger without timers or repeated animations.
    const bitePhase = reduced || distance <= 1 ? 0 : clampProgress((travel - .8) / .09);
    // Reveal the photographed torn edge at peak compression, over a short part
    // of the chomp, instead of sliding a geometric hole through the food.
    const bite = ease(clampProgress((bitePhase - .32) / .22));
    const chomp = Math.sin(Math.PI * bitePhase);
    const crumbs = reduced || distance <= 1 ? 0 : clampProgress((travel - .82) / .18);
    const crumbOpacity = ease(clampProgress(crumbs / .12)) * (1 - ease(clampProgress((crumbs - .55) / .45)));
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
    element.style.setProperty('--feast-bite-reveal', `${bite}`);
    element.style.setProperty('--feast-chomp-x', `${-6 * chomp}px`);
    element.style.setProperty('--feast-chomp-y', `${2 * chomp}px`);
    element.style.setProperty('--feast-chomp-rotation', `${-1.1 * chomp}deg`);
    element.style.setProperty('--feast-chomp-scale', `${1 - .035 * chomp}`);
    element.style.setProperty('--feast-crumb-progress', `${crumbs}`);
    element.style.setProperty('--feast-crumb-opacity', `${crumbOpacity}`);
  }, []);
  useScrollScene(section, update);

  return <section ref={section} id="brim-moment" className="scroll-feast" aria-label="The BRIM experience">
    <div ref={stage} className="feast-sticky">
      <p className="feast-kicker">Big flavour. Up close.</p>
      <h2 className="feast-accessible-title">Big flavour in every bite.</h2>
      <div className="feast-headline feast-headline--opening" aria-hidden="true">GET<br/>CLOSER.</div>
      <div className="feast-headline feast-headline--ending" aria-hidden="true">EVERY.<br/>BITE.</div>
      <div className="feast-product">
        <div className="feast-chomp">
          <div className="feast-bite-image">
            <FoodImage className="feast-burger--whole" src="/images/motion/burger-900.webp"
              srcSet="/images/motion/burger-480.webp 480w, /images/motion/burger-900.webp 854w"
              alt="The BRIM Burger with double American cheese, gherkins and signature sauces"
              width="854" height="615" loading="lazy" sizes="(max-width: 900px) 96vw, 62vw"/>
            <FoodImage className="feast-burger--bitten" src="/images/motion/burger-half-bitten-900.webp"
              srcSet="/images/motion/burger-half-bitten-480.webp 480w, /images/motion/burger-half-bitten-900.webp 900w"
              alt="" aria-hidden="true" width="900" height="648" loading="lazy"
              sizes="(max-width: 900px) 96vw, 62vw"
              onLoad={() => setBiteReady(true)} onError={() => setBiteReady(false)}/>
          </div>
          <span className="feast-crumbs" aria-hidden="true"><i/><i/><i/></span>
        </div>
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
