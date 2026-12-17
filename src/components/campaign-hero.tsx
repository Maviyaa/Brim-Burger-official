'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowIcon, PinIcon } from './icons';
import { FoodImage } from './food-image';
import { useHeroParallax } from './use-hero-parallax';
import styles from './campaign-hero.module.css';

const slides = [
  {
    label: 'Beef', top: 'Big juicy', bottom: 'burgers.', thumbnail: 'beef', stack: 'oklahoma',
    image: '/images/menu/oklahoma-onion-smash.webp', width: 1200, height: 675,
    srcSet: '/images/menu/oklahoma-onion-smash-480.webp 480w, /images/menu/oklahoma-onion-smash-800.webp 800w, /images/menu/oklahoma-onion-smash.webp 1200w',
    sizes: '(max-width: 760px) min(110vw, 600px), min(59vw, 1120px)',
    ingredients: ['onion', 'pickle', 'cheese'],
    name: 'Oklahoma Onion Smash', id: 'oklahoma-onion-smash',
    copy: 'Onions smashed into beef on the grill, melted cheese and a hit of mustard in a brioche bun.',
    alt: 'Oklahoma Onion Smash with melted cheese, gherkins and caramelised onions',
  },
  {
    label: 'Chicken', top: 'Crispy', bottom: 'chicken.', thumbnail: 'chicken', stack: 'chicken',
    image: '/images/motion/chicken-900.webp', width: 828, height: 614,
    srcSet: '/images/motion/chicken-480.webp 480w, /images/motion/chicken-900.webp 828w',
    sizes: '(max-width: 760px) min(72vw, 390px), min(39vw, 750px)',
    ingredients: ['tomato', 'cheese', 'lettuce'],
    name: 'The Chicken Run', id: 'the-chicken-run',
    copy: 'Golden breaded chicken, Monterey Jack, crisp lettuce and a generous hit of Signature Sauce.',
    alt: 'The Chicken Run with breaded chicken, tomato and crisp lettuce',
  },
  {
    label: 'Shakes', top: 'Thick', bottom: 'shakes.', thumbnail: 'shake', stack: null,
    image: '/images/motion/shake-900.webp', width: 580, height: 900,
    srcSet: '/images/motion/shake-480.webp 309w, /images/motion/shake-900.webp 580w',
    sizes: '(max-width: 760px) min(44vw, 240px), min(24vw, 465px)',
    ingredients: ['cookie', 'cream', 'crumbs'],
    name: 'Oreo Vanilla Shake', id: 'oreo-vanilla-shake',
    copy: 'Crushed Oreo, smooth vanilla and a swirl of whipped cream. Save room for the last sip.',
    alt: 'Oreo Vanilla Shake topped with whipped cream and cookie pieces',
  },
] as const;

const stacks = {
  oklahoma: {
    parts: ['crown', 'upper-patty', 'lower-patty', 'base'],
    description: 'Brioche with mustard and gherkins, beef with cheese and caramelised onions, lettuce and BRIM Burger Sauce.',
  },
  chicken: {
    parts: ['crown', 'cheese', 'fillet', 'base'],
    description: 'Seeded brioche, Monterey Jack cheese, breaded chicken, tomato, lettuce and Signature Sauce.',
  },
};

function BurgerLayers({ kind, name }: { kind: keyof typeof stacks; name: string }) {
  const { parts, description } = stacks[kind];
  const [mode, setMode] = useState<'idle' | 'open' | 'closed' | 'error'>('idle');
  const [loaded, setLoaded] = useState<string[]>([]);
  const expanded = mode === 'open' && loaded.length === parts.length;
  const loading = mode === 'open' && !expanded;
  const close = () => setMode(current => current === 'open' ? 'closed' : current);

  // Hover previews can be dismissed without moving focus onto the burger.
  useEffect(() => {
    if (mode !== 'open') return;
    const dismiss = (event: KeyboardEvent) => { if (event.key === 'Escape') setMode('closed'); };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [mode]);

  // Preserve the original photograph until every layer is ready. Retain the
  // loaded pieces on pointer leave so subsequent hovers can start immediately.
  return <button type="button" className={styles.layerToggle} data-layer-toggle={kind}
    aria-label={`${name} layers`} aria-expanded={expanded} aria-busy={loading}
    aria-describedby={expanded ? `layers-${kind}` : undefined}
    onPointerEnter={event => {
      if (event.pointerType === 'mouse' &&
          window.matchMedia?.('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
        setMode('open');
      }
    }}
    onPointerLeave={event => { if (event.pointerType === 'mouse') close(); }}
    onPointerCancel={close} onBlur={close}
    onClick={() => expanded ? close() : setMode('open')}>
    {(mode === 'open' || mode === 'closed') && <span className={styles.stack} aria-hidden="true">
      {parts.map(part => {
        const src = `/images/assembly/${kind}-${part}`;
        return <img key={part} data-layer={part} alt="" draggable={false}
          src={`${src}-900.webp`} srcSet={`${src}-480.webp 480w, ${src}-900.webp 900w`}
          sizes="(max-width: 760px) min(51vw, 280px), min(28vw, 540px)"
          onLoad={() => setLoaded(current => current.includes(part) ? current : [...current, part])}
          onError={() => { setMode('error'); setLoaded([]); }}/>;
      })}
    </span>}
    <span className={styles.layerBadge} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path d={expanded ? 'm6 6 12 12M6 18 18 6' : 'm12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5'}/>
      </svg>
      {loading ? 'Loading' : expanded ? 'Close' : mode === 'error' ? 'Retry' : 'Layers'}
    </span>
    {expanded && <span id={`layers-${kind}`} className="visually-hidden">{description}</span>}
  </button>;
}

function HalalSeal() {
  return <Link className={styles.seal} href="/locations/#fully-halal" prefetch={false} aria-label="100% halal. Read about our halal standards">
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M60 0l8.7 6.6L79 3l6.2 9 11-0.3 3 10.6 10.4 3.3-0.3 11L118 43l-3.6 10.3L120 62l-6.8 8.5 2.8 10.6-9.4 5.6-1 10.9-10.6 2.5-4.4 10-10.9-1.1-7.3 8.1-9.9-4.4L53 119l-8.2-7.3-10.6 2.1-5.4-9.5-10.9-1.5L16 92l-9.9-4.9 1.8-10.8L0 68.6l4.8-9.8L0 49l7.7-7.7-1.8-10.8 9.9-4.9 1.9-10.8 10.9-1.4 5.4-9.6L44.7 6 52 1l8 4Z"/>
      <circle cx="60" cy="59" r="48" stroke="#000" strokeWidth="1.5"/>
      <g fill="#000" textAnchor="middle">
        <text x="60" y="55" fontSize="28">100%</text><text x="60" y="79" fontSize="21">HALAL</text>
        <path d="m60 15 1.7 4 4.3.4-3.2 3 .9 4.2-3.7-2.1-3.7 2.1.9-4.2-3.2-3 4.3-.4Z"/>
        <path d="m60 89 1.7 4 4.3.4-3.2 3 .9 4.2-3.7-2.1-3.7 2.1.9-4.2-3.2-3 4.3-.4Z"/>
      </g>
    </svg>
  </Link>;
}

export function CampaignHero() {
  const [index, setIndex] = useState(0);
  const [requested, setRequested] = useState([0]);
  const [failed, setFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const target = useRef(0);
  const ready = useRef(new Set([0]));
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const slide = slides[index];
  useHeroParallax(stage);

  // Keep the floating chat button clear of the product link and mobile actions.
  useEffect(() => {
    const cover = stage.current;
    if (!cover || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      cover.toggleAttribute('data-cover-visible', entry.intersectionRatio >= .45);
    }, { threshold: .45 });
    observer.observe(cover);
    return () => observer.disconnect();
  }, []);

  function prepare(next: number) {
    setRequested(current => current.includes(next) ? current : [...current, next]);
  }

  // Keep the current photo, title and destination together until the next
  // photo has loaded. Slow downloads cannot override a newer selection.
  function choose(next: number) {
    target.current = next;
    setFailed(false);
    prepare(next);
    if (ready.current.has(next)) setIndex(next);
  }

  function advance(direction: number) {
    choose((target.current + direction + slides.length) % slides.length);
  }

  return <section className={styles.hero} aria-label="BRIM favourites" aria-roledescription="carousel"
    onKeyDown={event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      advance(event.key === 'ArrowRight' ? 1 : -1);
      if ((event.target as Element).closest('button[data-choice]')) {
        event.currentTarget.querySelector<HTMLButtonElement>(`[data-choice="${target.current}"]`)?.focus({ preventScroll: true });
      }
    }}
    onTouchStart={event => {
      const point = event.touches[0];
      swipe.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
    }}
    onTouchCancel={() => { swipe.current = null; }}
    onTouchEnd={event => {
      if (!swipe.current) return;
      const point = event.changedTouches[0];
      const dx = point.clientX - swipe.current.x;
      const dy = point.clientY - swipe.current.y;
      swipe.current = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1);
    }}>
    <div className={styles.stage} ref={stage}>
      <div className={styles.visual}>
        <div className={styles.product}>
          {slides.map((entry, i) => requested.includes(i) && <FoodImage key={entry.id} className={styles.photo}
          data-show={index === i} data-product={entry.id} aria-hidden={index !== i} alt={entry.alt}
          src={entry.image} width={entry.width} height={entry.height}
          srcSet={entry.srcSet} sizes={entry.sizes}
          fetchPriority={i === 0 ? 'high' : 'auto'}
          onLoad={() => {
            ready.current.add(i);
            if (target.current === i) setIndex(i);
          }}
          onError={event => {
            const image = event.currentTarget;
            if (i === 0 && !image.dataset.fallback) {
              image.dataset.fallback = 'true';
              image.removeAttribute('srcset');
              image.src = '/images/menu/oklahoma-onion-smash-800.webp';
              return;
            }
            if (target.current === i) { target.current = index; setFailed(true); }
            ready.current.delete(i);
            if (i !== index) setRequested(current => current.filter(other => other !== i));
          }}/>)}
          {slide.stack && <BurgerLayers key={slide.id} kind={slide.stack} name={slide.name}/>}
        </div>
        <div key={slide.id} className={styles.garnish} aria-hidden="true">
          {slide.ingredients.map(name => <span key={name} className={styles.ingredient}>
            <img src={`/images/hero/ingredients/${name}.webp`} alt="" width="256" height="256" decoding="async"/>
          </span>)}
        </div>
        <HalalSeal/>
      </div>
      <div className={styles.message}>
        <div key={slide.id} className={styles.copy} aria-live="polite" aria-atomic="true">
          <h1 className={styles.headline}>
            <span>{slide.top}</span>{' '}
            <span>{slide.bottom}</span>
          </h1>
          <p>{slide.copy}</p>
        </div>
        <div className={styles.actions}>
          <Link href="/menu/" className={styles.menu}>Explore menu <ArrowIcon/></Link>
          <Link href="/locations/" prefetch={false} className={styles.find}><PinIcon/> Find a BRIM</Link>
        </div>
      </div>
      <div className={styles.controls} role="group" aria-label="Choose a favourite">
        {slides.map((entry, i) => <button type="button" key={entry.id} data-choice={i} aria-pressed={index === i}
          onPointerEnter={event => { if (event.pointerType === 'mouse') prepare(i); }}
          onFocus={() => prepare(i)} onClick={() => choose(i)}>
          <img alt="" src={`/images/hero/thumbs/${entry.thumbnail}.webp`} width="144" height="112" draggable={false}/>
          {entry.label}
        </button>)}
      </div>
      <Link className={styles.caption} href={`/menu/?item=${slide.id}`} prefetch={false} aria-label={`See ${slide.name} on the menu`}>
        {slide.name} <ArrowIcon/>
      </Link>
      {failed && <span role="status" className={styles.error}>Photo unavailable. Try another favourite.</span>}
    </div>
  </section>;
}
