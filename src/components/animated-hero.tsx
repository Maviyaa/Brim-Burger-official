'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PinIcon } from './icons';
import { BurgerAssembly } from './burger-assembly';
import { ChickenAssembly, ShakeAssembly, warmFlavour } from './flavour-assembly';
import { useScrollScene, clampProgress, headerHeight } from './use-scroll-scene';
import './poster-hero.css';
import './assembly-hero.css';
import './flavour-assembly.css';
import './wide-hero-type.css';
import './hero-finish.css';
import './scroll-hero.css';

const scenes = [
  { id: 'beef', label: 'Beef burgers', words: ['BIG.', 'JUICY.', 'BRIM.'], description: 'Double cheese. Signature sauce. A proper handful.', cta: 'Meet the burgers', category: 'beef-burgers', product: 'The BRIM Burger', main: 'burger', ghost: 'BRIM.', theme: 'dark', ingredients: ['Seeded brioche', 'Double cheese', 'Smashed beef'] },
  { id: 'chicken', label: 'Crispy chicken', words: ['HOT.', 'CRISPY.', 'CHICKEN.'], description: 'Golden chicken. Monterey Jack. Big bite energy.', cta: 'Find your crunch', category: 'chicken-burgers', product: 'The Chicken Run', main: 'chicken', ghost: 'CRUNCH', theme: 'dark', ingredients: ['Seeded brioche', 'Monterey Jack', 'Crispy chicken'] },
  { id: 'shakes', label: 'Shakes', words: ['SIP.', 'SMILE.', 'REPEAT.'], description: 'Cookies, cream and the sweetest way to finish.', cta: 'Shake things up', category: 'shakes-desserts', product: 'Oreo Vanilla Shake', main: 'shake', ghost: 'SHAKE', theme: 'paper', ingredients: ['Whipped cream', 'Cookie pieces', 'Vanilla shake'] },
] as const;

function Product({index}:{index:number}) {
  return index===0?<BurgerAssembly/>:index===1?<ChickenAssembly/>:<ShakeAssembly/>;
}

function smoothstep(start: number, end: number, value: number) {
  const t = clampProgress((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

type HeroIntro = {
  phase: 'waiting' | 'opening' | 'done';
  value: number;
  frame: number;
  measured: boolean;
  progress: number;
  opening: number;
  handoff?: { progress: number; opening: number };
};

export function AnimatedHero() {
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const touchStart = useRef<{x:number;y:number}|null>(null);
  const intro = useRef<HeroIntro>({ phase: 'waiting', value: 0, frame: 0, measured: false, progress: 0, opening: 0 });
  const scene = scenes[active];

  // The one-time introduction opens the assembled burger. After that, the
  // scroll track is the only timeline: stopping/reversing also stops/reverses the food.
  const updateScroll = useCallback((element: HTMLDivElement) => {
    const artwork = hero.current;
    if (!artwork) return;
    const rect = element.getBoundingClientRect();
    const disabled = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const viewport = artwork.getBoundingClientRect().height || window.innerHeight - headerHeight();
    const distance = rect.height - viewport;
    const progress = disabled || distance <= 1 ? 0 : clampProgress((headerHeight() - rect.top) / distance);
    const scrollable = !disabled && distance > 1;
    const motion = intro.current;
    if (!scrollable || (!motion.measured && progress > .001)) {
      // Restored scroll positions and static layouts must not replay the introduction.
      motion.phase = 'done';
      motion.value = 1;
      motion.handoff = undefined;
      cancelAnimationFrame(motion.frame);
      motion.frame = 0;
    } else if (motion.phase !== 'done' && motion.measured && Math.abs(progress - motion.progress) > .0001) {
      // Give scrolling control immediately, starting from the last painted pose.
      motion.handoff = { progress, opening: motion.opening };
      motion.phase = 'done';
      cancelAnimationFrame(motion.frame);
      motion.frame = 0;
    }
    const scrollOpening = 1 - smoothstep(.04, .82, progress);
    let opening = scrollable ? scrollOpening * motion.value : 0;
    if (scrollable && motion.handoff) {
      const anchor = motion.handoff;
      const anchorOpening = 1 - smoothstep(.04, .82, anchor.progress);
      opening = progress >= anchor.progress
        ? anchorOpening > 0 ? anchor.opening * scrollOpening / anchorOpening : 0
        : anchor.opening + (1 - anchor.opening) * (1 - smoothstep(0, anchor.progress, progress));
    }
    motion.measured = true;
    motion.progress = progress;
    motion.opening = opening;
    const melt = scrollable ? smoothstep(.24, .86, progress) : 0;
    const focus = scrollable ? smoothstep(.82, 1, progress) : 0;
    const labels = scrollable ? smoothstep(.15, .7, opening) * (1 - smoothstep(.08, .4, progress)) : 0;
    artwork.style.setProperty('--hero-progress', `${progress}`);
    artwork.style.setProperty('--layer-open', `${opening}`);
    artwork.style.setProperty('--cheese-melt', `${melt}`);
    artwork.style.setProperty('--hero-focus', `${focus}`);
    artwork.style.setProperty('--ingredient-labels', `${labels}`);
    artwork.style.setProperty('--layer-shadow-y', `${3 + opening * 14}px`);
    artwork.style.setProperty('--layer-shadow-blur', `${3 + opening * 15}px`);
    artwork.style.setProperty('--layer-shadow-alpha', `${.32 - opening * .18}`);
    artwork.style.setProperty('--hero-art-y', `${disabled ? 0 : -18 * opening}px`);
    artwork.style.setProperty('--hero-art-scale', `${1 - .13 * opening + .08 * focus}`);
    artwork.style.setProperty('--hero-art-rotate', `${disabled ? -5 : -5 + 8 * progress}deg`);
    artwork.style.setProperty('--hero-type-y', `${disabled ? 0 : progress * 55}px`);
  }, []);
  useScrollScene(track, updateScroll);

  const choose = useCallback((index: number) => {
    // Manual flavour selection takes priority, without restarting an entrance.
    const motion = intro.current;
    if (motion.phase !== 'done') {
      motion.phase = 'done';
      motion.value = 1;
      cancelAnimationFrame(motion.frame);
      motion.frame = 0;
      if (track.current) updateScroll(track.current);
    }
    setActive((index + scenes.length) % scenes.length);
  }, [updateScroll]);

  useEffect(() => {
    const element = track.current;
    const artwork = hero.current;
    if (!element || !artwork || intro.current.phase === 'done') return;
    let disposed = false;
    let startedAt: number | undefined;
    const images = Array.from(artwork.querySelectorAll<HTMLImageElement>('.burger-layer'));
    const pendingImages = new Set(images.filter(image => !image.complete));
    const tick = (now: number) => {
      const motion = intro.current;
      motion.frame = 0;
      if (disposed || motion.phase !== 'opening') return;
      startedAt ??= now;
      // Hold the assembled product briefly, then ease its layers apart.
      motion.value = smoothstep(220, 1640, now - startedAt);
      updateScroll(element);
      if (motion.phase !== 'opening') return;
      if (motion.value === 1) motion.phase = 'done';
      else motion.frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (disposed || intro.current.phase !== 'waiting' || pendingImages.size) return;
      intro.current.phase = 'opening';
      intro.current.frame = requestAnimationFrame(tick);
    };
    const settled = (event: Event) => {
      pendingImages.delete(event.currentTarget as HTMLImageElement);
      start();
    };
    images.forEach(image => {
      image.addEventListener('load', settled);
      image.addEventListener('error', settled);
    });
    start();
    return () => {
      disposed = true;
      cancelAnimationFrame(intro.current.frame);
      intro.current.frame = 0;
      // Strict Mode can set up the same effect again before its first frame.
      if (intro.current.phase === 'opening') intro.current.phase = 'waiting';
      images.forEach(image => {
        image.removeEventListener('load', settled);
        image.removeEventListener('error', settled);
      });
    };
  }, [updateScroll]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  // Preload the next manually selectable flavour without advancing the scene.
  useEffect(() => { warmFlavour(scenes[(active + 1) % scenes.length].id); }, [active]);

  return <div className="motion-experience scroll-driven-hero" data-playing={false} data-moving={!reduced} data-reduced={reduced}>
    <div ref={track} className="hero-scroll-track">
      <section ref={hero} className={`motion-hero motion-hero--${scene.theme} motion-hero--${scene.id}`} aria-label="Discover BRIM favourites" onKeyDown={e => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); choose(active + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); choose(active - 1); }
      }}>
        <div className="motion-grain" aria-hidden="true"/>
        <div className="motion-type-scroll" aria-hidden="true"><span className="motion-ghost">{scene.ghost}</span></div>
        <div className="motion-topline">
          <span className="hero-brandline">{scene.product}</span>
          <a className="hero-skip" href="#on-the-menu">Skip to menu</a>
        </div>
        <div className="motion-copy">
          <h1 className="motion-title" id="motion-title">{scene.words.map(word => <span key={word}>{word}</span>)}</h1>
          <p className="motion-description">{scene.description}</p>
          <Link href="/locations/" className="motion-location"><PinIcon/>Find a BRIM</Link>
        </div>
        <Link className="motion-menu-cta" href={`/menu/?category=${scene.category}`}><span>{scene.cta}</span><span aria-hidden="true">+</span></Link>
        <div className={`motion-stage motion-stage--${scene.id}`} role="img" aria-label={`${scene.product}: ${scene.ingredients.join(', ')}`} onTouchStart={e => {
          touchStart.current = {x: e.touches[0].clientX, y: e.touches[0].clientY};
        }} onTouchCancel={() => { touchStart.current = null; }} onTouchEnd={e => {
          if (!touchStart.current) return;
          const dx = e.changedTouches[0].clientX - touchStart.current.x;
          const dy = e.changedTouches[0].clientY - touchStart.current.y;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) choose(active + (dx < 0 ? 1 : -1));
          touchStart.current = null;
        }}>
          <div className="motion-scroll-art">
            <div className="hero-current-scene">
              <div className="food-actor food-actor--main">
                <div className="hero-product-shadow" aria-hidden="true"/>
                <Product index={active}/>
                <div className="hero-ingredient-labels" aria-hidden="true">{scene.ingredients.map((ingredient, index) =>
                  <span key={ingredient} className={`hero-ingredient-label hero-ingredient-label--${index + 1}`}><span>{ingredient}</span><i/></span>
                )}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="motion-bottom">
          <div className="motion-flavours" role="group" aria-label="Choose a flavour">{scenes.map((item, index) => <button type="button" key={item.id} className={active === index ? 'selected' : ''} aria-pressed={active === index} aria-label={item.label} onClick={() => choose(index)}><span className="flavour-thumbnail" aria-hidden="true"><img src={`/images/motion/${item.main}-480.webp`} alt="" width="64" height="64" decoding="async"/></span><span className="flavour-button-copy">{['Burgers', 'Chicken', 'Shakes'][index]}</span><i aria-hidden="true"/></button>)}</div>
          <span className="hero-scroll-cue" aria-hidden="true">Scroll to stack it <span>↓</span></span>
        </div>
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">{scene.label}: {scene.product}</p>
      </section>
    </div>
  </div>;
}
