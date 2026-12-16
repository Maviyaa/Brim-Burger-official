'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowIcon, PinIcon } from './icons';
import styles from './campaign-hero.module.css';

const slides = [
  { image: 'beef', top: 'Big juicy', bottom: 'burgers.', name: 'The BRIM Burger', id: 'brim-burger',
    copy: 'Smashed beef, melted cheese and our signature sauces, stacked in a toasted brioche bun.' },
  { image: 'chicken', top: 'Crispy', bottom: 'chicken.', name: 'The Chicken Run', id: 'the-chicken-run',
    copy: 'Golden breaded chicken, Monterey Jack, crisp lettuce and a generous hit of Signature Sauce.' },
  { image: 'shake', top: 'Thick', bottom: 'shakes.', name: 'Oreo Vanilla Shake', id: 'oreo-vanilla-shake',
    copy: 'Crushed Oreo, smooth vanilla and a swirl of whipped cream. Save room for the last sip.' },
];

function HalalSeal() {
  return <Link className={styles.seal} href="/locations/#fully-halal" prefetch={false} aria-label="100% halal. Read about our halal standards">
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M60 0l8.7 6.6L79 3l6.2 9 11-0.3 3 10.6 10.4 3.3-0.3 11L118 43l-3.6 10.3L120 62l-6.8 8.5 2.8 10.6-9.4 5.6-1 10.9-10.6 2.5-4.4 10-10.9-1.1-7.3 8.1-9.9-4.4L53 119l-8.2-7.3-10.6 2.1-5.4-9.5-10.9-1.5L16 92l-9.9-4.9 1.8-10.8L0 68.6l4.8-9.8L0 49l7.7-7.7-1.8-10.8 9.9-4.9 1.9-10.8 10.9-1.4 5.4-9.6L44.7 6 52 1l8 4Z"/>
      <circle cx="60" cy="59" r="48" stroke="#000" strokeWidth="1.5"/>
      <g fill="#000" textAnchor="middle">
        <text x="60" y="55" fontSize="27">100%</text><text x="60" y="83" fontSize="29">HALAL</text>
        <path d="m60 15 1.7 4 4.3.4-3.2 3 .9 4.2-3.7-2.1-3.7 2.1.9-4.2-3.2-3 4.3-.4Z"/>
        <path d="m60 89 1.7 4 4.3.4-3.2 3 .9 4.2-3.7-2.1-3.7 2.1.9-4.2-3.2-3 4.3-.4Z"/>
      </g>
    </svg>
  </Link>;
}

export function CampaignHero() {
  const [index, setIndex] = useState(0);
  const [requested, setRequested] = useState([0]);
  const target = useRef(0);
  const ready = useRef(new Set([0]));
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<{x: number; y: number} | null>(null);
  const slide = slides[index];
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute('data-cover-visible', entry.intersectionRatio > .45);
    }, {threshold: [.45]});
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // Prepare only the requested picture, keeping the current slide intact
  // until its replacement is available, even after several rapid swipes.
  function prepare(step: number) {
    const next = (target.current + step + slides.length) % slides.length;
    setRequested(list => list.includes(next) ? list : [...list, next]);
    return next;
  }
  function advance(step: number) {
    target.current = prepare(step);
    if (ready.current.has(target.current)) setIndex(target.current);
  }

  return <section className={styles.hero} aria-label="BRIM favourites" aria-roledescription="carousel"
    onKeyDown={event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      advance(event.key === 'ArrowRight' ? 1 : -1);
    }}
    onTouchStart={event => { const point = event.touches[0]; swipe.current = {x: point.clientX, y: point.clientY}; }}
    onTouchCancel={() => { swipe.current = null; }}
    onTouchEnd={event => {
      if (!swipe.current) return;
      const point = event.changedTouches[0];
      const dx = point.clientX - swipe.current.x;
      const dy = point.clientY - swipe.current.y;
      swipe.current = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1);
    }}>
    <div ref={stage} className={styles.stage}>
      <div className={styles.visual} aria-hidden="true">
        {slides.map((entry, i) => requested.includes(i) && <img key={entry.image} className={styles.photo} data-show={index === i}
          src={`/images/campaign/${entry.image}-1536.webp`}
          srcSet={`/images/campaign/${entry.image}-768.webp 768w, /images/campaign/${entry.image}-960.webp 960w, /images/campaign/${entry.image}-1536.webp 1536w`}
          sizes="(max-width: 760px) 113vw, 70vw" alt="" width="1536" height="1024"
          fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async"
          onLoad={() => { ready.current.add(i); if (target.current === i) setIndex(i); }}
          onError={() => {
            if (i === 0) return;
            if (target.current === i) target.current = index;
            ready.current.delete(i);
            setRequested(list => list.filter(other => other !== i));
          }}/>)}
      </div>
      <div className={styles.message}>
        <div key={slide.id} className={styles.copy} aria-live="polite" aria-atomic="true">
          <h1 className={styles.headline}>
            <span>{slide.top}<svg className={styles.rays} viewBox="0 0 78 72" fill="currentColor" aria-hidden="true">
              <path d="M4 52C3 36 12 3 18 1c5-2 7 3 4 9L8 50Z M15 58C23 40 43 17 50 17c7 2 4 7-2 13L19 60Z M29 66c11-11 35-20 43-18 6 2 4 8-4 9L31 70Z"/>
            </svg></span>{' '}
            <span>{slide.bottom}</span>
          </h1>
          <p>{slide.copy}</p>
        </div>
        <div className={styles.actions}>
          <Link href="/menu/" className={styles.menu}>Explore menu <ArrowIcon/></Link>
          <Link href="/locations/" prefetch={false} className={styles.find}><PinIcon/> Find a BRIM</Link>
        </div>
      </div>
      <HalalSeal/>
      <div className={styles.controls}>
        <button type="button" onPointerEnter={() => prepare(-1)} onFocus={() => prepare(-1)} onClick={() => advance(-1)} aria-label="Previous favourite"><ArrowIcon/></button>
        <button type="button" onPointerEnter={() => prepare(1)} onFocus={() => prepare(1)} onClick={() => advance(1)} aria-label="Next favourite"><ArrowIcon/></button>
        <span aria-hidden="true" className={styles.counter}>0{index + 1}<i><b style={{width: `${100 * (index + 1) / slides.length}%`}}/></i><span>0{slides.length}</span></span>
        <a className={styles.watch} href="#on-the-grill">
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2.5 18 10 5 17.5Z"/></svg>
          Watch reels
        </a>
        <span role="status" className="visually-hidden">{slide.name}, {index + 1} of {slides.length}</span>
      </div>
      <Link key={slide.id} className={styles.caption} href={`/menu/?item=${slide.id}`} prefetch={false} aria-label={`See ${slide.name} on the menu`}>
        <span>{slide.name}</span>
        <svg viewBox="0 0 96 70" fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path pathLength="1" d="M5 59C53 70 80 43 79 8M65 22Q77 11 79 6Q83 15 91 24"/>
        </svg>
      </Link>
    </div>
  </section>;
}
