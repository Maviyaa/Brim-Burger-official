'use client';

import Link from 'next/link';
import { useState } from 'react';
import { choices, mealLink, parts, readMeal, shuffleMeal } from '@/lib/meal';
import { MealTray } from './meal-builder';
import { ArrowIcon } from './icons';
import styles from './home-meal.module.css';

export function HomeMeal() {
  const [meal, setMeal] = useState(() => readMeal('?burger=oklahoma-onion-smash&side=commando-fries&drink=mango-cooler').meal);
  return <section className={styles.meal} id="build-your-meal" aria-labelledby="tray-heading">
    <div className={styles.inner}>
      <h2 id="tray-heading">Build your meal.</h2>
      <div className={styles.tray}>
        <MealTray meal={meal} shuffle={() => setMeal(shuffleMeal)} lazy />
        <p className="visually-hidden" role="status">{parts.map(part => meal[part].name).join(', ')}</p>
      </div>
      <div className={styles.options}>
        {parts.map((part, i) => <label key={part}>
          <span>0{i + 1}</span><strong>{part}</strong>
          <select value={meal[part].id} aria-label={`Choose a ${part}`} onChange={event => {
            const item = choices[part].find(option => option.id === event.target.value);
            if (item) setMeal(current => ({ ...current, [part]: item }));
          }}>
            {choices[part].map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
          <svg viewBox="0 0 16 10" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m1 1 7 7 7-7"/></svg>
        </label>)}
        <Link href={mealLink(meal)} prefetch={false}>Review my meal <ArrowIcon /></Link>
      </div>
    </div>
  </section>;
}
