'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { ArrowIcon } from './icons';
import { FoodImage } from './food-image';
import { menuItems } from '@/data/menu';
import styles from './favourites.module.css';

const picks = [
  { id: 'oklahoma-onion-smash', note: 'Beef', line: 'Onions smashed right into the patty, with tangy mustard and BRIM Burger Sauce.' },
  { id: 'the-chicken-run', note: 'Chicken', line: 'A golden chicken fillet with Monterey Jack, tomato and Signature Sauce.' },
  { id: 'commando-fries', note: 'Loaded fries', line: 'Hot cheese sauce, Wild West Sauce and a handful of crispy roasted onions.' },
  { id: 'fiery-brimstone', note: 'Beef', line: 'Jalapeños, habañero sauce and double cheese in a seeded brioche bun.' },
  { id: 'wings', note: 'On the side', line: 'A plate of wings to share. Your choice of sauce.' },
  { id: 'brim-brownie-special', note: 'Dessert', line: 'Warm layers of brownie, ice cream and chocolate sauce.' },
].map(pick => ({...pick, item: menuItems.find(entry => entry.id === pick.id)!}));

export function Favourites() {
  const list = useRef<HTMLUListElement>(null);
  function move(direction: number) {
    const rail = list.current!;
    const cards = rail.children;
    const distance = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    const last = rail.scrollWidth - rail.clientWidth;
    const edge = direction > 0 ? rail.scrollLeft >= last - 2 : rail.scrollLeft <= 2;
    const left = edge ? (direction > 0 ? 0 : last) : rail.scrollLeft + direction * distance;
    rail.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  return <section className={styles.favourites} aria-labelledby="picks-heading" id="on-the-menu">
    <div className={styles.heading}>
      <h2 id="picks-heading">BRIM favourites.</h2>
      <div className={styles.controls}>
        <button type="button" onClick={() => move(-1)} aria-label="Show previous dishes"><ArrowIcon/></button>
        <button type="button" onClick={() => move(1)} aria-label="Show more dishes"><ArrowIcon/></button>
      </div>
    </div>
    <ul className={styles.rail} ref={list}>
      {picks.map(({item, note, line}) => <li key={item.id}>
        <Link className={styles.dish} href={`/menu/?item=${item.id}`} prefetch={false} aria-label={`See ${item.name} on the menu`}>
          <div className={styles.photo}>
            <span>{note}</span>
            <FoodImage src={item.image} alt="" width="1200" height="675" loading="lazy" sizes="(max-width: 700px) 95vw, (max-width: 1000px) 56vw, 41vw"/>
          </div>
          <div className={styles.label}><h3>{item.name}</h3><ArrowIcon/></div>
          <p>{line}</p>
        </Link>
      </li>)}
    </ul>
    <Link href="/menu/" className={styles.full}>See the full menu <ArrowIcon/></Link>
  </section>;
}
