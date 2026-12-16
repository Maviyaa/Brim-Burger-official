'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { menuItems } from '@/data/menu';
import { PinIcon } from './icons';
import { BITES, biteStart, BuildStack, ConsumableFood, foodViewBox, SHAKE_LEVEL, shakeSurface, warmFlavour, type FoodKind } from './consumable-food';
import { FoodImage } from './food-image';
import './burger-journey.css';

/*
  SCROLL TO FINISH IT — across the whole home page
  First the hero holds (BUILD) while the product is built: burger layers drop
  in bottom-first, or the shake cup fills and its cream and straw go on.
  Then the hero product is the one that travels, and it is always on screen. The page
  is a burger stack (burger-layer.tsx); the product flips from stop to stop:
  into each "bite break" band (.bite-break-slot), where it rides with the band,
  and into each section's side lane ([data-lane]), where it holds while the
  section scrolls by.
  The whole page (top → bottom) is one scrubbed timeline, 10 units long:
    burgers – whole in the hero · bites per band (BITES_PER_STOP) · last crumb fades
    shakes  – cream, then sips lower the level (SIPS_PER_STOP) · the empty cup leaves
  Journey shape: LAND_AT, FLIGHT, EAT_FOR, TILT, LANE. Bite shapes: consumable-food.tsx.
*/

const scenes = [
  {
    id: 'beef', label: 'Beef burgers', short: 'Burgers', thumb: 'burger', theme: 'dark', ghost: 'BRIM.',
    words: ['BIG.', 'JUICY.', 'BRIM.'], description: 'Four smashed patties. Four slices of cheese. A proper handful.',
    cta: 'Meet the burgers', category: 'beef-burgers', menuId: 'brim-burger', product: 'The BRIM Burger',
    kicker: 'The original', landing: ['THE BRIM', 'BURGER.'], landingCta: 'See the beef burgers',
    instruction: ['Scroll.', 'Bite.', 'Repeat.'], finish: ['ALL', 'GONE.'],
    pops: ['CHOMP!', 'NOM!', 'MUNCH!', 'CHOMP!', 'NOM NOM!', 'GULP!', 'GONE!'],
    ingredients: ['Seeded brioche', 'Quad cheese', '4× smashed beef'],
  },
  {
    id: 'chicken', label: 'Crispy chicken', short: 'Chicken', thumb: 'chicken', theme: 'dark', ghost: 'CRUNCH',
    words: ['HOT.', 'CRISPY.', 'CHICKEN.'], description: 'Golden chicken. Monterey Jack. Big bite energy.',
    cta: 'Find your crunch', category: 'chicken-burgers', menuId: 'the-chicken-run', product: 'The Chicken Run',
    kicker: 'Crispy & golden', landing: ['THE CHICKEN', 'RUN.'], landingCta: 'See the chicken burgers',
    instruction: ['Scroll.', 'Bite.', 'Repeat.'], finish: ['ALL', 'GONE.'],
    pops: ['CRUNCH!', 'NOM!', 'CRUNCH!', 'MUNCH!', 'NOM NOM!', 'CRUNCH!', 'GONE!'],
    ingredients: ['Seeded brioche', 'Monterey Jack', 'Crispy chicken'],
  },
  {
    id: 'shakes', label: 'Shakes', short: 'Shakes', thumb: 'shake', theme: 'dark', ghost: 'SHAKE',
    words: ['SIP.', 'SMILE.', 'REPEAT.'], description: 'Cookies, cream and the sweetest way to finish.',
    cta: 'Shake things up', category: 'shakes-desserts', menuId: 'oreo-vanilla-shake', product: 'Oreo Vanilla Shake',
    kicker: 'Sweet finish', landing: ['OREO VANILLA', 'SHAKE.'], landingCta: 'See shakes & desserts',
    instruction: ['Scroll.', 'Sip.', 'Repeat.'], finish: ['EVERY LAST', 'DROP.'],
    pops: ['SLURP!', 'SIP!', 'GLUG!', 'SLURRP!', 'GLUG!', 'AAAH!', 'EMPTY!'],
    ingredients: ['Whipped cream', 'Cookie pieces', 'Vanilla shake'],
  },
] as const;

/** Bites at each stop after the hero, in page order: band, lane, band, lane, band,
    lane, band, lane, band. Seven in all; the last band takes the final bite. */
const BITES_PER_STOP = [1, 1, 1, 1, 1, 0, 1, 0, 1] as const;
/** Shake stages at the same stops: cream, four sips, the last sip, then the empty cup leaves. */
const SIPS_PER_STOP = [1, 1, 1, 1, 1, 0, 1, 0, 1] as const;
/** Where the burger rides beside a content section: viewport position (x, y as 0–1) and
    width as a fraction of the viewport. Desktop sections pad that side to make room. */
const LANE = {
  wide: { left: { x: .155, y: .5, w: .2 }, right: { x: .845, y: .5, w: .2 } },
  compact: { left: { x: .17, y: .76, w: .28 }, right: { x: .83, y: .72, w: .28 } },
};
/** Fallback timings (units of the whole page, 0 = top, 10 = bottom) if the bands are missing. */
const BITE_AT = [1.1, 2.4, 3.7, 5.0, 6.3, 7.5, 8.6];
const BITE_LENGTH = .35;
/** Journey shape, in viewport heights of scroll: the product lands when its band's
    spot reaches LAND_AT down the screen, the flight there takes FLIGHT, and it eats
    for EAT_FOR after landing while riding along with the band. */
const LAND_AT = .52;
const FLIGHT = .4;
const EAT_FOR = .5;
/** Tilt at each landing, alternating for a bit of swagger. */
const TILT = [-4, 7, -6, 5, -5, 3];
/** Shake: cream sinks first, then each sip lowers the level to `to` (0 full → 1 empty). */
const CREAM = { at: 1.0, dur: 1.3 };
const SIPS = [{ at: 2.5, to: .3 }, { at: 3.8, to: .52 }, { at: 5.1, to: .74 }, { at: 6.4, to: .93 }, { at: 7.5, to: 1 }];
const SIP_LENGTH = .8;
const CUP_GONE = { at: 8.4, dur: .8 };
const T = { end: 10 };
/** Motion runs only where it can be enjoyed comfortably; everything else gets the static composition. */
/** 3D feel: how far the product turns (deg), how much its depth parallax shifts
    (SVG units), and the idle float's size (0–1) and speed. */
const DEPTH = { turn: 20, parallax: 42, idle: .35, idleSpeed: 1.1 };
/** The build: how long (in viewport heights of scroll) the hero holds while the
    product is assembled layer by layer, before it sets off down the page. */
const BUILD = { wide: 1.6, compact: 1.25 };
const MOTION_QUERY = '(prefers-reduced-motion: no-preference) and (min-height: 500px)';

function headerHeight() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 88;
}

export function AnimatedHero() {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLElement>(null);
  const firstBuild = useRef(true);
  const introPlayed = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const scene = scenes[active];
  const kind = scene.id as FoodKind;
  const item = menuItems.find(product => product.id === scene.menuId);
  
  const choose = useCallback((index: number) => setActive((index + scenes.length) % scenes.length), []);

  useGSAP(() => {
    const element = root.current;
    const hero = pin.current;
    if (!element || !hero) return;
    const isFirstBuild = firstBuild.current;
    firstBuild.current = false;
    const q = gsap.utils.selector(element);
    const mm = gsap.matchMedia();

    mm.add({ motion: MOTION_QUERY, wide: '(min-width: 761px)', finePointer: '(pointer: fine)' }, context => {
      const { motion, wide, finePointer } = context.conditions as Record<string, boolean>;
      if (!motion) {
        element.dataset.journey = 'static';
        return () => { delete element.dataset.journey; };
      }
      // The product becomes a fixed companion before anything is measured.
      element.dataset.journey = 'on';
      // Bands show copy for the travelling product (burger or shake).
      document.documentElement.dataset.burgerCompanion = kind;

      const stage = q('.journey-stage')[0] as HTMLElement;
      const travel = q('.journey-travel')[0] as HTMLElement;
      const food = q('.journey-food')[0] as HTMLElement;
      // Rebuilds (flavour change, breakpoint change) start from clean elements.
      gsap.set(q('.journey-type, .journey-copy, .journey-stage, .journey-travel, .journey-food, .journey-food-shadow, .journey-label, .journey-pop, .journey-pop--built, .journey-companion'), { clearProps: 'all' });
      gsap.set(travel, { transformOrigin: '50% 50%' });
      gsap.set(food, { transformOrigin: '50% 90%' });

      // Resolve outside the component scope: useGSAP scopes selector strings.
      const footer = document.getElementById('site-footer');
      // The hero holds still while the product is built, then the page moves on.
      const buildPin = ScrollTrigger.create({
        id: 'journey-build', trigger: hero, pin: true, anticipatePin: 1,
        start: () => `top ${headerHeight()}px`,
        end: () => `+=${Math.round(window.innerHeight * (wide ? BUILD.wide : BUILD.compact))}`,
      });
      const slots = () => Array.from(document.querySelectorAll<HTMLElement>('.bite-break-slot'));
      // The page timeline maps band positions to time, so it is rebuilt whenever
      // a refresh finds the layout has moved (late fonts, sticky scenes, resizes).
      let eatTimeline: gsap.core.Timeline | null = null;
      const layout = () => [window.innerWidth, window.innerHeight, ...[element, ...slots(), ...document.querySelectorAll('[data-lane]'), footer]
        .map(node => node ? Math.round(node.getBoundingClientRect().top + window.scrollY) : -1)].join(',');
      let built = '';
      const buildEat = () => {
        built = layout();
        eatTimeline?.scrollTrigger?.kill();
        eatTimeline?.kill();
        const vh = window.innerHeight;
        const startPx = element.getBoundingClientRect().top + window.scrollY;
        const endPx = Math.max(startPx + 1, ScrollTrigger.maxScroll(window));
        /** Scroll position (px) → timeline time (0–10). */
        const at = (px: number) => gsap.utils.clamp(0, 10, ((px - startPx) / (endPx - startPx)) * 10);
        gsap.set(travel, { x: 0, y: 0, scale: 1, rotation: TILT[0], rotationY: 0, transformPerspective: 1400 });

        // Stops in page order: the hero, then every band's landing spot and every
        // section lane. The stage is fixed, so its box is in viewport coordinates.
        const home = stage.getBoundingClientRect();
        const homeX = home.left + home.width / 2, homeY = home.top + home.height / 2;
        const narrow = !wide;
        type Stop = { x: number; s: number; r: number; land: number; leaveBy: number; y: (px: number) => number };
        const pinEnd = buildPin.end;
        const stops: Stop[] = [{ x: 0, s: 1, r: TILT[0], land: pinEnd, leaveBy: Infinity, y: px => pinEnd - px }];
        Array.from(document.querySelectorAll<HTMLElement>('.bite-break-slot, [data-lane]')).forEach((node, index) => {
          const box = node.getBoundingClientRect();
          const top = box.top + window.scrollY;
          const r = TILT[(index + 1) % TILT.length];
          if (node.classList.contains('bite-break-slot')) {
            // A band: land in its spot and ride along with it.
            const cy = top + box.height / 2;
            stops.push({ x: box.left + box.width / 2 - homeX, s: box.width / Math.max(1, home.width), r, land: cy - vh * LAND_AT, leaveBy: Infinity, y: px => cy - px - homeY });
          } else {
            // A section lane: hold a spot on the screen while the section scrolls by.
            const lane = (narrow ? LANE.compact : LANE.wide)[node.dataset.lane === 'left' ? 'left' : 'right'];
            const width = window.innerWidth * lane.w * (kind === 'shakes' ? .5 : 1);
            const y = vh * lane.y - homeY;
            stops.push({ x: window.innerWidth * lane.x - homeX, s: width / Math.max(1, home.width), r, land: top - vh * .2, leaveBy: top + box.height - vh * .55, y: () => y });
          }
        });

        const eat = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { id: 'journey-eat', trigger: element, start: 'top top', end: 'max', scrub: .6, invalidateOnRefresh: true },
        });

        /** [landed, done eating] for each stop after the hero: bites and sips happen in there. */
        const holds: [number, number][] = [];
        stops.forEach((stop, index) => {
          const next = stops[index + 1];
          const leave = next ? Math.max(stop.land + vh * .3, Math.min(stop.leaveBy, next.land - vh * FLIGHT)) : endPx;
          // Stay with this stop: ride with the hero or band, or hold the lane.
          eat.fromTo(travel, { y: stop.y(stop.land) }, { y: stop.y(leave), duration: Math.max(.001, at(leave) - at(stop.land)), immediateRender: index === 0 }, at(stop.land));
          if (index > 0) holds.push([at(stop.land - vh * .04), at(Math.min(leave, stop.land + vh * EAT_FOR))]);
          if (!next) return;
          // Then tumble across to the next stop (a spin, so it never turns edge-on).
          const flight = Math.max(.001, at(next.land) - at(leave));
          eat.fromTo(travel,
            { x: stop.x, y: stop.y(leave), scale: stop.s, rotation: stop.r },
            { x: next.x, y: next.y(next.land), scale: next.s, rotation: next.r + 360, duration: flight, ease: 'power2.inOut', immediateRender: false }, at(leave));
          // A little extra air mid-flight.
          eat.fromTo(food, { yPercent: 0 }, { yPercent: -14, duration: flight / 2, ease: 'sine.out', immediateRender: false }, at(leave));
          eat.fromTo(food, { yPercent: -14 }, { yPercent: 0, duration: flight / 2, ease: 'sine.in', immediateRender: false }, at(leave) + flight / 2);
        });
        // Spread each band's share of bites (or sips) across its eating window.
        const schedule = (perStop: readonly number[], fallback: number[]) => {
          if (holds.length !== perStop.length) return fallback;
          return holds.flatMap(([from, to], index) => Array.from({ length: perStop[index] },
            (_, k) => from + ((to - from) * (k + 1)) / (perStop[index] + 1) - BITE_LENGTH / 2));
        };
        const biteTimes = schedule(BITES_PER_STOP, BITE_AT);
        const sipTimes = schedule(SIPS_PER_STOP, [1, 2.5, 3.8, 5.1, 6.4, 7.5, 8.4]);

        // The hero hands the product over as it leaves.
        const b0 = at(startPx), b1 = at(pinEnd), span = Math.max(.01, b1 - b0);
        const heroOut = Math.max(b1 + .05, at(pinEnd + (hero.offsetHeight) * .8));
        eat.fromTo(q('.journey-type'), { yPercent: 0, scale: 1 }, { yPercent: 18, scale: .9, duration: heroOut - b1 }, b1);
        eat.fromTo(q('.journey-food-shadow'), { opacity: .8 }, { opacity: 0, duration: (heroOut - b1) * .5, immediateRender: false }, b1 + (heroOut - b1) * .2);

        // ── The build (hero pinned): the product is assembled layer by layer. ──
        const labels = q('.journey-label');
        gsap.set(labels, { autoAlpha: 0 });
        const showLabel = (index: number, time: number) => {
          const label = labels[index - 1];
          if (!label) return;
          eat.fromTo(label, { autoAlpha: 0, x: index === 1 ? 24 : -24 }, { autoAlpha: 1, x: 0, duration: span * .05, ease: 'power2.out', immediateRender: false }, time);
          eat.fromTo(label, { autoAlpha: 1 }, { autoAlpha: 0, duration: span * .05, immediateRender: false }, b0 + span * .9);
        };
        eat.fromTo(q('.journey-food-shadow'), { opacity: 0, scaleX: .5 }, { opacity: .8, scaleX: 1, duration: span * .7 }, b0 + span * .08);
        const landSquash = (time: number) => {
          eat.fromTo(food, { scaleY: 1, scaleX: 1 }, { scaleY: .95, scaleX: 1.03, duration: span * .03, ease: 'power1.out', immediateRender: false }, time);
          eat.fromTo(food, { scaleY: .95, scaleX: 1.03 }, { scaleY: 1, scaleX: 1, duration: span * .05, ease: 'back.out(3)', immediateRender: false }, time + span * .03);
        };
        const builtPop = q('.journey-pop--built')[0];
        if (builtPop) {
          eat.fromTo(builtPop, { autoAlpha: 0, scale: .2, rotation: -30 }, { autoAlpha: 1, scale: 1, rotation: -6, duration: span * .04, ease: 'back.out(3)' }, b0 + span * .85);
          eat.fromTo(builtPop, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 1.3, duration: span * .05, immediateRender: false }, b0 + span * .97);
        }
        if (kind !== 'shakes') {
          // Show the ingredients from the first frame, then close the gaps as
          // the visitor scrolls. The final stack still lines up with the photo.
          eat.fromTo(q('.food-build'), { scale: .64, transformOrigin: '50% 50%' },
            { scale: 1, duration: span * .76, ease: 'power1.inOut' }, b0);
          q('.build-layer').forEach((layer, index, all) => {
            const fraction = index / Math.max(1, all.length - 1);
            const lands = b0 + span * (.32 + fraction * .44);
            const spread = (all.length - 1) * 170;
            eat.fromTo(layer, { x: index % 2 ? 12 : -12, y: (.5 - fraction) * spread },
              { x: 0, y: 0, duration: lands - b0, ease: 'power1.inOut' }, b0);
            landSquash(lands);
            if (layer.dataset.label) showLabel(Number(layer.dataset.label), lands);
          });
          // Finished: the assembled stack becomes the real product photo.
          // A near-instant swap under the BUILT! burst, so the two never ghost.
          eat.fromTo(q('.food-svg'), { opacity: 0 }, { opacity: 1, duration: span * .012 }, b0 + span * .88);
          eat.fromTo(q('.food-build'), { opacity: 1 }, { opacity: 0, duration: span * .012, immediateRender: false }, b0 + span * .885);
        }

        if (kind !== 'shakes') {
          // Bites: each one moves in from outside the food and stays.
          const height = foodViewBox(kind).h;
          BITES.forEach((_, index) => {
            const start = biteStart(index, height);
            const at = biteTimes[index];
            // The bite, its shading and its crumb edge all move together.
            eat.fromTo(q(`[data-bite="${index}"]`), { x: start.x, y: start.y }, { x: 0, y: 0, duration: BITE_LENGTH, ease: 'power3.in' }, at);
            // The jaw closing: a quick squash, then the stack settles.
            eat.fromTo(food, { scaleY: 1, scaleX: 1 }, { scaleY: .96, scaleX: 1.02, duration: .12, ease: 'power1.out', immediateRender: false }, at + BITE_LENGTH - .06);
            eat.fromTo(food, { scaleY: .96, scaleX: 1.02 }, { scaleY: 1, scaleX: 1, duration: .25, ease: 'power1.inOut', immediateRender: false }, at + BITE_LENGTH + .06);
            // Crumbs pop off the new edge and fall away.
            q(`[data-crumbs="${index}"] .food-crumb`).forEach((crumb, k) => {
              const fly = { x: Number(crumb.dataset.dx), y: Number(crumb.dataset.dy), r: Number(crumb.dataset.spin) };
              eat.fromTo(crumb, { opacity: 0 }, { opacity: 1, duration: .04 }, at + BITE_LENGTH - .04);
              eat.fromTo(crumb, { x: 0, y: 0, rotation: 0 }, { x: fly.x, y: fly.y, rotation: fly.r, duration: .6 + k * .04, ease: 'power2.in', svgOrigin: `${crumb.getAttribute('cx')} ${crumb.getAttribute('cy')}` }, at + BITE_LENGTH - .04);
              eat.fromTo(crumb, { opacity: 1 }, { opacity: 0, duration: .2, immediateRender: false }, at + BITE_LENGTH + .4 + k * .04);
            });
          });
          // Only the last small piece fades.
          eat.fromTo(q('.food-body'), { opacity: 1 }, { opacity: 0, duration: .4, ease: 'power1.in' }, biteTimes[biteTimes.length - 1] + .3);
        } else {
          // Sips: cream first, then the level drops in five sips.
          const level = { f: 0 };
          const drink = q('.shake-level')[0], above = q('.shake-above')[0], surface = q('.shake-surface')[0];
          const apply = () => {
            const y = SHAKE_LEVEL.full + level.f * (SHAKE_LEVEL.empty - SHAKE_LEVEL.full);
            const top = shakeSurface(y);
            drink?.setAttribute('y', `${y}`);
            above?.setAttribute('height', `${Math.max(0, y - 300)}`);
            surface?.setAttribute('cy', `${y}`);
            surface?.setAttribute('cx', `${top.cx}`);
            surface?.setAttribute('rx', `${top.rx}`);
            surface?.setAttribute('opacity', `${gsap.utils.clamp(0, 1, (level.f - .04) / .06) * gsap.utils.clamp(0, 1, (1 - level.f) / .05)}`);
          };
          // The build: the empty cup fills, the cream crown and crumble drop on, the straw goes in.
          level.f = 1;
          apply();
          eat.fromTo(level, { f: 1 }, { f: 0, duration: span * .42, ease: 'power1.inOut', onUpdate: apply }, b0 + span * .1);
          showLabel(3, b0 + span * .5);
          eat.fromTo(q('.shake-cream-group'), { y: -420, opacity: 0 }, { y: 0, opacity: 1, duration: span * .16, ease: 'back.out(1.3)' }, b0 + span * .54);
          landSquash(b0 + span * .7);
          showLabel(1, b0 + span * .7);
          showLabel(2, b0 + span * .74);
          eat.fromTo(q('.shake-straw'), { y: -600, opacity: 0 }, { y: 0, opacity: 1, duration: span * .1, ease: 'power3.out' }, b0 + span * .74);
          eat.fromTo(q('.shake-cream-group'), { y: 0, scaleY: 1, opacity: 1 }, { y: 230, scaleY: .5, opacity: 0, duration: CREAM.dur, ease: 'power2.in', transformOrigin: '50% 100%', immediateRender: false }, sipTimes[0] - CREAM.dur / 2);
          let from = 0;
          SIPS.forEach((sip, index) => {
            eat.fromTo(level, { f: from }, { f: sip.to, duration: SIP_LENGTH, ease: 'power1.inOut', onUpdate: apply, immediateRender: false }, sipTimes[index + 1]);
            from = sip.to;
          });
          // The empty cup holds for a beat, then cup and straw leave together.
          eat.fromTo(food, { autoAlpha: 1, y: 0, scale: 1 }, { autoAlpha: 0, y: -24, scale: .9, duration: CUP_GONE.dur, ease: 'power2.in' }, sipTimes[sipTimes.length - 1]);
        }
        // Comic sound effects pop out on every bite or sip.
        const popTimes = kind === 'shakes'
          ? sipTimes.map((time, index) => time + (index === 0 ? CREAM.dur * .45 : index === sipTimes.length - 1 ? CUP_GONE.dur * .3 : SIP_LENGTH * .55))
          : biteTimes.map(time => time + BITE_LENGTH - .02);
        q('.journey-pop').forEach((pop, index) => {
          const time = popTimes[index];
          if (time === undefined) return;
          eat.fromTo(pop, { autoAlpha: 0, scale: .2, rotation: -35 }, { autoAlpha: 1, scale: 1, rotation: index % 2 ? 9 : -9, duration: .1, ease: 'back.out(3)' }, time);
          eat.fromTo(pop, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 1.3, duration: .08, ease: 'power1.in', immediateRender: false }, time + .16);
        });
        eat.set({}, {}, T.end);
        eatTimeline = eat;
      };
      context.add(buildEat);
      // A rebuild must not happen inside ScrollTrigger's own refresh: a trigger
      // created mid-refresh never gets its start/end measured, so the whole
      // journey would read as finished. Rebuild on the next frame, then refresh.
      let disposed = false, pending = 0;
      const onRefresh = () => {
        if (pending || layout() === built) return;
        pending = requestAnimationFrame(() => {
          pending = 0;
          if (disposed || layout() === built) return;
          context.add(buildEat);
          ScrollTrigger.refresh();
        });
      };
      ScrollTrigger.addEventListener('refresh', onRefresh);

      // The menu link stays; only the product (by then crumbs) steps aside for the footer.
      if (footer) ScrollTrigger.create({ trigger: footer, start: 'top 40%', end: 'max', onToggle: self => gsap.to(stage, { autoAlpha: self.isActive ? 0 : 1, duration: .35, overwrite: true }) });

      // Rebuilt triggers are created after the ones below them; keep refreshes in page order.
      if (!isFirstBuild || introPlayed.current) { ScrollTrigger.sort(); ScrollTrigger.refresh(); }

      // ── Opening (once per visit, only from the top) ──────────────────────
      if (isFirstBuild && !introPlayed.current && window.scrollY < 40) {
        introPlayed.current = true;
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .from(q('.journey-ghost'), { yPercent: 14, opacity: 0, duration: 1.3 }, 0)
          .from(q('.journey-intro'), { y: 70, scale: .9, opacity: 0, duration: 1.4 }, .12)
          .from(q('.journey-word > span'), { yPercent: 110, duration: 1, stagger: .07 }, .3)
          .from(q('.journey-copy-rest'), { y: 14, opacity: 0, duration: .9, stagger: .08 }, .55)
          .from(q('.journey-cta-inner'), { scale: .6, rotation: -25, opacity: 0, duration: 1 }, .7)
          .from(q('.journey-flavours, .journey-cue'), { y: 12, opacity: 0, duration: .8, stagger: .1 }, .8)
          .from(q('.journey-labels'), { opacity: 0, duration: .8, ease: 'power2.out' }, 1.05);
      } else if (!isFirstBuild) {
        // Flavour change: the new product arrives in place, at the same consumption progress.
        gsap.fromTo(q('.journey-swap'), { opacity: 0, y: 26, rotation: -5, scale: .95 }, { opacity: 1, y: 0, rotation: 0, scale: 1, duration: .7, ease: 'expo.out' });
        gsap.fromTo(q('.journey-word > span'), { yPercent: 105 }, { yPercent: 0, duration: .7, stagger: .05, ease: 'expo.out' });
        gsap.fromTo(q('.journey-ghost'), { opacity: 0, yPercent: 6 }, { opacity: 1, yPercent: 0, duration: .8, ease: 'expo.out' });
      }

      // ── 3D: one tilt value turns the product, shifts its depth parallax and
      //        moves its highlight together. It comes from the pointer (anywhere
      //        on the page) plus a slow idle float, so it never looks flat.
      //        Runs only where the browser can render the depth filter (every
      //        real browser; not DOM-only test environments).
      let detachDepth = () => {};
      if (typeof window.SVGFEDisplacementMapElement !== 'undefined') {
        const pointer = q('.journey-pointer')[0] as HTMLElement;
        const type = q('.journey-type')[0] as HTMLElement;
        gsap.set(pointer, { transformPerspective: 900, transformOrigin: '50% 55%' });
        gsap.set(type, { transformPerspective: 1400 });
        const depthX = q('.food-depth-x'), depthY = q('.food-depth-y'), shine = q('.food-shine');
        const depthScale = DEPTH.parallax * (kind === 'shakes' ? .57 : 1);
        const aim = { x: 0, y: 0 };
        const setRotateX = gsap.quickSetter(pointer, 'rotationX', 'deg') as (value: number) => void;
        const setRotateY = gsap.quickSetter(pointer, 'rotationY', 'deg') as (value: number) => void;
        // Rotation is a cheap, GPU-composited transform. The depth filter and
        // highlight repaint the artwork, so they only follow the pointer, in coarse
        // steps. Nothing here runs while the page is scrolling.
        let lastTurn = '', lastDepth = '';
        const render = (time: number) => {
          // While the page scrolls the product is already moving; skip all 3D
          // writes so scrolling only pays for the journey itself.
          if (ScrollTrigger.isScrolling()) return;
          const x = gsap.utils.clamp(-1, 1, aim.x + Math.sin(time * DEPTH.idleSpeed) * DEPTH.idle);
          const y = gsap.utils.clamp(-1, 1, aim.y + Math.sin(time * DEPTH.idleSpeed * .73 + 1) * DEPTH.idle * .7);
          const turn = `${x.toFixed(3)},${y.toFixed(3)}`;
          if (turn !== lastTurn) {
            lastTurn = turn;
            setRotateY(x * DEPTH.turn);
            setRotateX(-y * DEPTH.turn * .65);
          }
          const px = Math.round(gsap.utils.clamp(-1, 1, aim.x) * 8) / 8, py = Math.round(gsap.utils.clamp(-1, 1, aim.y) * 8) / 8;
          const depth = `${px},${py}`;
          if (depth === lastDepth) return;
          lastDepth = depth;
          // The near middle slides further than the rim: parallax against the turn.
          depthX.forEach(node => node.setAttribute('scale', `${(-px * depthScale).toFixed(1)}`));
          depthY.forEach(node => node.setAttribute('scale', `${(-py * depthScale * .7).toFixed(1)}`));
          // The key light stays put while the product turns under it.
          shine.forEach(node => { node.setAttribute('cx', `${(.42 - px * .22).toFixed(3)}`); node.setAttribute('cy', `${(.3 - py * .18).toFixed(3)}`); });
        };
        gsap.ticker.add(render);
        detachDepth = () => gsap.ticker.remove(render);
        if (finePointer) {
          const aimX = gsap.quickTo(aim, 'x', { duration: .9, ease: 'power3' });
          const aimY = gsap.quickTo(aim, 'y', { duration: .9, ease: 'power3' });
          const typeX = gsap.quickTo(type, 'rotationX', { duration: 1.1, ease: 'power3' });
          const typeY = gsap.quickTo(type, 'rotationY', { duration: 1.1, ease: 'power3' });
          const move = (event: PointerEvent) => {
            const nx = event.clientX / window.innerWidth - .5, ny = event.clientY / window.innerHeight - .5;
            aimX(nx * 2); aimY(ny * 2);
            // In the hero, the big lettering leans the other way so the burger floats in front.
            const weight = 1 - gsap.utils.clamp(0, 1, window.scrollY / (hero.offsetHeight * .4));
            typeY(-nx * 14 * weight); typeX(ny * 10 * weight);
          };
          const reset = () => { aimX(0); aimY(0); typeX(0); typeY(0); };
          window.addEventListener('pointermove', move, { passive: true });
          document.documentElement.addEventListener('pointerleave', reset);
          detachDepth = () => {
            gsap.ticker.remove(render);
            window.removeEventListener('pointermove', move);
            document.documentElement.removeEventListener('pointerleave', reset);
          };
        }
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(pending);
        ScrollTrigger.removeEventListener('refresh', onRefresh);
        detachDepth();
        delete element.dataset.journey;
        delete document.documentElement.dataset.burgerCompanion;
      };
    }, element);

    return () => mm.revert();
  }, { scope: root, dependencies: [active], revertOnUpdate: true });

  // Measurements depend on the display font and late layout; refresh once both settle.
  useEffect(() => {
    let disposed = false;
    const refresh = () => { if (!disposed) ScrollTrigger.refresh(); };
    document.fonts?.ready.then(refresh);
    if (document.readyState !== 'complete') window.addEventListener('load', refresh, { once: true });
    return () => { disposed = true; window.removeEventListener('load', refresh); };
  }, []);

  // Warm every flavour so a switch mid-scroll never shows a half-loaded product.
  useEffect(() => { (['beef', 'chicken', 'shakes'] as FoodKind[]).forEach(warmFlavour); }, []);

  return <div ref={root} className={`journey journey--${scene.id} journey--${scene.theme}`} data-brimmy-quiet="">
    <section ref={pin} className="journey-pin" aria-label="Discover BRIM favourites"
      onKeyDown={event => {
        if (event.target instanceof HTMLInputElement) return;
        if (event.key === 'ArrowRight') { event.preventDefault(); choose(active + 1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); choose(active - 1); }
      }}
      onTouchStart={event => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={event => {
        if (!touchStart.current) return;
        const dx = event.changedTouches[0].clientX - touchStart.current.x;
        const dy = event.changedTouches[0].clientY - touchStart.current.y;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) choose(active + (dx < 0 ? 1 : -1));
        touchStart.current = null;
      }}>

      <div className="journey-scene">
        <div className="journey-scene-inner">
          <div className="journey-grain" aria-hidden="true"/>
          <div className="journey-type" aria-hidden="true"><span className="journey-ghost">{scene.ghost}</span></div>
          <div className="journey-topline">
            <span className="journey-product-name">{scene.product}</span>
            <a className="journey-skip" href="#on-the-menu">Skip to menu</a>
          </div>
          <div className="journey-copy">
            <h1 className="journey-title">{scene.words.map(word => <span className="journey-word" key={word}><span>{word}</span></span>)}</h1>
            <p className="journey-description journey-copy-rest">{scene.description}</p>
            <Link href="/locations/" className="journey-location journey-copy-rest"><PinIcon/>Find a BRIM</Link>
          </div>
          <div className="journey-cta">
            <Link className="journey-cta-inner" href={`/menu/?category=${scene.category}`}><span>{scene.cta}</span><span aria-hidden="true">+</span></Link>
          </div>
          <div className="journey-bar">
            <div className="journey-flavours" role="group" aria-label="Choose a flavour">
              {scenes.map((entry, index) => <button type="button" key={entry.id} className={active === index ? 'selected' : ''}
                aria-pressed={active === index} aria-label={entry.label} onClick={() => choose(index)}>
                <span className="journey-thumb" aria-hidden="true"><img src={`/images/motion/${entry.thumb}-480.webp`} alt="" width="64" height="64" decoding="async"/></span>
                <span className="journey-flavour-name">{entry.short}</span>
              </button>)}
            </div>
            <div className="journey-cue" aria-hidden="true">
              <span className="journey-instruction">{scene.instruction.map(word => <b key={word}>{word}</b>)}</span>
              <span className="journey-cue-arrow">↓</span>
            </div>
          </div>
        </div>
      </div>

      <div className="journey-finish" role="group" aria-labelledby="journey-finish-title">
        <div className="journey-finish-copy">
          <p className="journey-kicker">{scene.kicker}</p>
          <h2 id="journey-finish-title" className="journey-finish-title" aria-label={scene.product}>
            {scene.landing.map(line => <span className="journey-finish-line" aria-hidden="true" key={line}><span>{line}</span></span>)}
          </h2>
          {item && <p className="journey-finish-description">{item.description}</p>}
          <div className="journey-finish-actions">
            <Link href={`/menu/?category=${scene.category}`} className="button journey-finish-button">{scene.landingCta}</Link>
            <Link href="/locations/" className="journey-finish-link"><PinIcon/>Find a BRIM</Link>
          </div>
        </div>
        <div className="journey-finish-art" aria-hidden="true">
          {item && <FoodImage className="journey-finish-photo" src={item.image} alt="" width="1200" height="675" loading="lazy" sizes="(max-width: 760px) 90vw, 50vw"/>}
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite" aria-atomic="true">{scene.label}: {scene.product}</p>
    </section>

    {/* The companion: whole in the hero, then fixed while it flips from band to band. */}
    <div className="journey-companion">
      <div className="journey-stage" role="img" aria-label={`${scene.product}: ${scene.ingredients.join(', ')}`}>
          <div className="journey-travel">
            <div className="journey-pointer">
              <div className="journey-intro">
                <div className="journey-swap">
                  <div className="journey-food">
                    <span className="journey-food-shadow" aria-hidden="true"/>
                    <ConsumableFood kind={kind} key={kind}/>
                    {kind !== 'shakes' && <BuildStack kind={kind} key={`build-${kind}`}/>}
                    <div className="journey-labels" aria-hidden="true">{scene.ingredients.map((ingredient, index) =>
                      <span key={ingredient} className={`journey-label journey-label--${index + 1}`}><span>{ingredient}</span><i/></span>
                    )}</div>
                  </div>
                  <div className="journey-pops" aria-hidden="true">{scene.pops.map((word, index) =>
                    <span key={index} className={`journey-pop journey-pop--${index}`}><b>{word}</b></span>
                  )}<span className="journey-pop--built"><b>{kind === 'shakes' ? 'READY!' : 'BUILT!'}</b></span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  </div>;
}

// Exposed for anyone retiming the sequence.
export const journeyTiming = { BUILD, DEPTH, BITES_PER_STOP, SIPS_PER_STOP, BITE_AT, BITE_LENGTH, LAND_AT, FLIGHT, EAT_FOR, TILT, LANE, CREAM, SIPS, CUP_GONE } as const;
