'use client';

import Link from 'next/link';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowIcon } from './icons';
import { FoodImage } from './food-image';
import { menuItems, type MenuItem } from '@/data/menu';
import { mealLink } from '@/lib/meal';
import styles from './favourites.module.css';

const dish = (id: string) => menuItems.find(entry => entry.id === id)!;
const picks = [
  { id: 'oklahoma-onion-smash', note: 'Beef', line: 'Onions smashed right into the patty, with tangy mustard and BRIM Burger Sauce.',
    pairing: ['skin-on-fries', 'oreo-vanilla-shake'] },
  { id: 'the-chicken-run', note: 'Chicken', line: 'A golden chicken fillet with Monterey Jack, tomato and Signature Sauce.',
    pairing: ['curly-fries', 'mango-shake'] },
  { id: 'commando-fries', note: 'Loaded fries', line: 'Hot cheese sauce, Wild West Sauce and a handful of crispy roasted onions.' },
  { id: 'fiery-brimstone', note: 'Beef', line: 'Jalapeños, habañero sauce and double cheese in a seeded brioche bun.',
    pairing: ['sweet-potato-fries', 'strawberry-shake'] },
  { id: 'wings', note: 'On the side', line: 'A plate of wings to share. Your choice of sauce.' },
  { id: 'brim-brownie-special', note: 'Dessert', line: 'Warm layers of brownie, ice cream and chocolate sauce.' },
].map(({ id, pairing, ...pick }) => ({
  ...pick, item: dish(id),
  meal: pairing && { burger: dish(id), side: dish(pairing[0]), drink: dish(pairing[1]) },
}));

// Keep the full menu's saved list, including items outside this carousel.
const savedKey = 'brim.saved-menu-items.v1';
function readSaved(): string[] {
  try {
    const ids: unknown = JSON.parse(window.localStorage.getItem(savedKey) ?? '[]');
    return Array.isArray(ids) ? menuItems.filter(item => ids.includes(item.id)).map(item => item.id) : [];
  } catch { return []; }
}

type FavouriteProps = { saved: boolean; onSave: () => void };
function SaveButton({ item, saved, onSave }: FavouriteProps & { item: MenuItem }) {
  return <button type="button" className={styles.save} aria-label={`Favourite ${item.name}`} aria-pressed={saved} onClick={onSave}>
    <svg viewBox="0 0 24 24" width="21" height="21" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21 3.9 13C-2.2 6.4 6.6-.8 12 5.6 17.4-.8 26.2 6.4 20.1 13Z"/>
    </svg>
  </button>;
}

type Preview = { pick: typeof picks[number]; trigger: HTMLButtonElement };

function QuickView({ pick, trigger, saved, onSave, onClose, temporary }: Preview & FavouriteProps & {
  onClose: () => void; temporary: boolean;
}) {
  const { item, meal, note } = pick;
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const node = dialog.current!;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    node.showModal();
    node.querySelector('button')?.focus({ preventScroll: true });
    return () => {
      node.close();
      document.documentElement.style.overflow = previous;
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  return <dialog className={styles.dialog} ref={dialog} aria-labelledby={titleId} data-lenis-prevent
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onClose(); } }}
    onClose={event => { if (!event.currentTarget.open) onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={styles.detail}>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close quick view">
        <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>
      </button>
      <div className={styles.detailPhoto}>
        <FoodImage src={item.image} alt="" width="1200" height="675" sizes="(max-width: 700px) 100vw, 520px"/>
        <SaveButton item={item} saved={saved} onSave={onSave}/>
      </div>
      <div className={styles.copy}>
        <p className={styles.kicker}>{note}</p>
        <h2 id={titleId}>{item.name}</h2>
        <p>{item.description || pick.line}</p>
        {item.price && <strong>{item.price}</strong>}
        {meal && <div className={styles.pairing}>
          <p className={styles.kicker}>Try it with</p>
          <div className={styles.pair}>
            {[meal.side, meal.drink].map(part => <div key={part.id}>
              <FoodImage src={part.image} alt="" width="120" height="68" sizes="130px"/>
              <span>{part.name}</span>
            </div>)}
          </div>
        </div>}
        {temporary && <small role="status">Your favourites will only stay on this page.</small>}
        <div className={styles.detailActions}>
          {meal && <Link href={mealLink(meal)} className={styles.full} prefetch={false}>Build this meal <ArrowIcon/></Link>}
          <Link href={`/menu/?item=${item.id}`} className={meal ? styles.build : styles.full} prefetch={false}>View on menu <ArrowIcon/></Link>
        </div>
      </div>
    </div>
  </dialog>;
}

export function Favourites() {
  const list = useRef<HTMLUListElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const sync = (event?: StorageEvent) => {
      if (event?.key && event.key !== savedKey) return;
      setSaved(readSaved());
      setTemporary(false);
    };
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter(entry => entry !== id) : [...saved, id];
    setSaved(next);
    try {
      window.localStorage.setItem(savedKey, JSON.stringify(next));
      setTemporary(false);
    } catch { setTemporary(true); }
  }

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
      {picks.map(pick => <li key={pick.item.id} className={styles.card} data-dish={pick.item.id}>
        <div className={styles.photo}>
          <button type="button" className={styles.peek} aria-label={`Quick view ${pick.item.name}`} aria-haspopup="dialog"
            onClick={event => setPreview({ pick, trigger: event.currentTarget })}>
            <FoodImage src={pick.item.image} alt="" width="1200" height="675" loading="lazy" sizes="(max-width: 700px) 95vw, (max-width: 1000px) 56vw, 41vw"/>
            <span className={styles.meta}>
              <span className={styles.kicker}>{pick.note}</span>
              <span className={styles.quick}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path d="M1 12S5 4.5 12 4.5 23 12 23 12 19 19.5 12 19.5 1 12 1 12Z"/><circle cx="12" cy="12" r="3.2"/>
                </svg>Quick view
              </span>
            </span>
          </button>
          <SaveButton item={pick.item} saved={saved.includes(pick.item.id)} onSave={() => toggleSaved(pick.item.id)}/>
        </div>
        <Link className={styles.dish} href={`/menu/?item=${pick.item.id}`} prefetch={false} aria-label={`See ${pick.item.name} on the menu`}>
          <div className={styles.label}><h3>{pick.item.name}</h3><ArrowIcon/></div>
          <p>{pick.line}</p>
        </Link>
      </li>)}
    </ul>
    {temporary && <p role="status" className={styles.notice}>Your browser can only save favourites until you leave this page.</p>}
    <div className={styles.links}>
      <Link href="/menu/" className={styles.full}>See the full menu <ArrowIcon/></Link>
      <Link href="/#build-your-meal" className={styles.build}>Build your meal <ArrowIcon/></Link>
      {saved.length > 0 && !temporary && <Link href="/menu/?category=saved#menu-browse" prefetch={false} className={styles.build}>My favourites ({saved.length}) <ArrowIcon/></Link>}
    </div>
    {preview && <QuickView {...preview} onClose={() => setPreview(null)} temporary={temporary}
      saved={saved.includes(preview.pick.item.id)} onSave={() => toggleSaved(preview.pick.item.id)}/>}
  </section>;
}
