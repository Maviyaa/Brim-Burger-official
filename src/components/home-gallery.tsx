'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { menuItems } from '@/data/menu';
import { ArrowIcon } from './icons';
import styles from './home-gallery.module.css';

const frames = [
  { file: 'feast', title: 'For the table', alt: 'Burgers, loaded fries, onion rings and hot dogs laid out on a striped table', dishes: ['brim-burger', 'onion-rings', 'loaded-dog'] },
  { file: 'stripes', title: 'The smash', alt: 'A cheeseburger held up against BRIM stripes', dishes: ['oklahoma-onion-smash'] },
  { file: 'caramel', title: 'Extra thick', alt: 'Caramel running down the side of a shake topped with biscuit crumbs', dishes: ['galaxy-caramel-shake'] },
  { file: 'fries', title: 'On the side', alt: 'Two cups of golden seasoned fries', dishes: ['skin-on-fries', 'commando-fries'] },
  { file: 'sundae', title: 'One last spoonful', alt: 'Chocolate brownie and ice cream with a chocolate drizzle', dishes: ['brim-brownie-special'] },
];

function PhotoViewer({ start, close }: { start: number; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(start);
  const frame = frames[index];
  const move = (amount: number) => setIndex(current => (current + amount + frames.length) % frames.length);

  useEffect(() => {
    const node = dialog.current!;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    if (!node.open) node.showModal();
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = overflow; };
  }, []);

  return <dialog className={styles.viewer} ref={dialog} aria-label="Caught at BRIM photo gallery"
    data-lenis-prevent onClose={close} onClick={event => {
      if (event.target === event.currentTarget) dialog.current?.close();
    }} onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    <div className={styles.view}>
      <div className={styles.tools}>
        <span aria-live="polite">{index + 1} / {frames.length} &nbsp; {frame.title}</span>
        <button type="button" aria-label="Close gallery" onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5"/></svg>
        </button>
      </div>
      <div className={styles.screen}
        onTouchStart={event => {
          const first = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null;
        }}
        onTouchMove={event => { if (event.touches.length > 1) touch.current = null; }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={event => {
          const first = touch.current;
          touch.current = null;
          if (!first) return;
          const last = event.changedTouches[0], dx = last.clientX - first.x;
          if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(last.clientY - first.y))) move(dx < 0 ? 1 : -1);
        }}>
        <img key={frame.file} src={`/images/campaign/${frame.file}.webp`} alt={frame.alt}/>
        <button type="button" aria-label="Previous photo" onClick={() => move(-1)}><ArrowIcon/></button>
        <button type="button" aria-label="Next photo" onClick={() => move(1)}><ArrowIcon/></button>
      </div>
      <nav aria-label="Related menu items">
        <span>On the menu</span>
        {frame.dishes.map(id => <Link key={id} prefetch={false} href={`/menu/?item=${id}`} onClick={() => dialog.current?.close()}>
          {menuItems.find(item => item.id === id)?.name} <ArrowIcon/>
        </Link>)}
      </nav>
    </div>
  </dialog>;
}

export function HomeGallery() {
  const [start, setStart] = useState<number | null>(null);
  return <section className={styles.social} id="caught-at-brim" aria-labelledby="social-heading">
    <div className={styles.inner}>
      <div className={styles.top}>
        <h2 id="social-heading">Caught at BRIM.</h2>
        <a href="https://www.instagram.com/brimburgers/" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="23" height="23" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.5" cy="6.6" r=".45"/>
          </svg>@brimburgers <ArrowIcon/>
        </a>
      </div>
      <div className={styles.gallery}>
        {frames.map(({file, alt, title}, i) => <button key={file} type="button"
          aria-label={`View photo ${i + 1}, ${title}`} aria-haspopup="dialog" onClick={() => setStart(i)}>
          <img src={`/images/campaign/${file}.webp`} alt={alt} width="1024" height="683" loading="lazy" decoding="async"/>
          <span>{title}<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" aria-hidden="true">
            <path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"/>
          </svg></span>
        </button>)}
      </div>
    </div>
    {start !== null && <PhotoViewer start={start} close={() => setStart(null)}/>}
  </section>;
}
