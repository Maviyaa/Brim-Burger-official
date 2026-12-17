'use client';

import Link from 'next/link';
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { choices, mealLink, parts, readMeal, shuffleMeal, type Part } from '@/lib/meal';
import { MealTray } from './meal-builder';
import { FoodImage } from './food-image';
import { ArrowIcon } from './icons';
import styles from './home-meal.module.css';

type Picker = { part: Part; index: number };

export function HomeMeal() {
  const [meal, setMeal] = useState(() => readMeal('?burger=oklahoma-onion-smash&side=commando-fries&drink=mango-cooler').meal);
  const [picker, setPicker] = useState<Picker | null>(null);
  const openPart = picker?.part;
  const prefix = useId();
  const controls = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef({ value: '', time: 0 });

  useEffect(() => {
    if (!openPart) return;
    function dismiss(event: MouseEvent) {
      if (!controls.current?.contains(event.target as Node)) setPicker(null);
    }
    document.addEventListener('click', dismiss, true);
    return () => document.removeEventListener('click', dismiss, true);
  }, [openPart]);

  useLayoutEffect(() => {
    if (!picker || !list.current) return;
    const box = list.current;
    const option = box.children[picker.index] as HTMLElement;
    const bottom = option.offsetTop + option.offsetHeight;
    if (option.offsetTop < box.scrollTop) box.scrollTop = option.offsetTop;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  }, [picker]);

  useEffect(() => {
    if (!openPart) search.current.value = '';
    if (openPart) list.current?.parentElement?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
  }, [openPart]);

  function choose(part: Part, index: number) {
    setMeal(current => ({ ...current, [part]: choices[part][index] }));
    setPicker(null);
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, part: Part) {
    const items = choices[part];
    const active = picker?.part === part;
    const current = active ? picker.index : items.indexOf(meal[part]);
    if (event.key === 'Tab') { setPicker(null); return; }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let index = current;
    switch (event.key) {
      case 'ArrowDown': index = active ? Math.min(items.length - 1, current + 1) : current; break;
      case 'ArrowUp': index = active ? Math.max(0, current - 1) : current; break;
      case 'Home': index = 0; break;
      case 'End': index = items.length - 1; break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (active) choose(part, index);
        else setPicker({ part, index });
        return;
      case 'Escape':
        if (active) { event.preventDefault(); setPicker(null); }
        return;
      default: {
        if (event.key.length !== 1) return;
        const now = Date.now();
        const value = (now - search.current.time < 650 ? search.current.value : '') + event.key.toLowerCase();
        search.current = { value, time: now };
        index = items.findIndex(item => item.name.toLowerCase().startsWith(value));
        if (index < 0) return;
      }
    }
    event.preventDefault();
    setPicker({ part, index });
  }

  return <section className={styles.meal} id="build-your-meal" aria-labelledby="tray-heading">
    <div className={styles.inner}>
      <h2 id="tray-heading">Build your meal.</h2>
      <div className={styles.tray}>
        <MealTray meal={meal} shuffle={() => { setPicker(null); setMeal(shuffleMeal); }} lazy />
        <p className="visually-hidden" role="status">{parts.map(part => meal[part].name).join(', ')}</p>
      </div>
      <div className={styles.options}>
        <div ref={controls}>
          {parts.map((part, i) => {
            const expanded = picker?.part === part;
            const id = `${prefix}-${part}`;
            const label = `Choose a ${part}`;
            return <div key={part} className={styles.row}>
              <button type="button" className={styles.trigger} role="combobox" aria-label={label}
                aria-expanded={expanded} aria-controls={id} aria-describedby={id + '-value'}
                aria-activedescendant={expanded ? `${id}-${picker.index}` : undefined}
                onKeyDown={event => handleKey(event, part)}
                onClick={event => {
                  event.currentTarget.focus({ preventScroll: true });
                  setPicker(expanded ? null : { part, index: choices[part].indexOf(meal[part]) });
                }}>
                <span className={styles.number}>0{i + 1}</span><strong>{part}</strong>
                <span className={styles.value} id={id + '-value'}>{meal[part].name}</span>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
              </button>
              <ul id={id} role="listbox" aria-label={label} hidden={!expanded} ref={expanded ? list : null}
                className={styles.list} data-lenis-prevent>
                {expanded && choices[part].map((item, index) => {
                  const selected = meal[part].id === item.id;
                  return <li key={item.id} id={`${id}-${index}`} role="option" aria-selected={selected}
                    data-active={picker.index === index} onMouseDown={event => event.preventDefault()}
                    onClick={() => choose(part, index)}>
                    <FoodImage src={item.image} alt="" width="76" height="46" sizes="76px" loading="lazy" />
                    <span>{item.name}</span>
                    {selected && <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="11" fill="currentColor"/>
                      <path d="m6.8 12 3.4 3.4 7-7" stroke="white" strokeWidth="2" />
                    </svg>}
                  </li>;
                })}
              </ul>
            </div>;
          })}
        </div>
        <Link href={mealLink(meal)} prefetch={false}>Review my meal <ArrowIcon /></Link>
      </div>
    </div>
  </section>;
}
