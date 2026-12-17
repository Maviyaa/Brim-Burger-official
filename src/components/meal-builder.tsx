'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { choices, mealLink, parts, readMeal, shuffleMeal, type Meal, type Part } from '@/lib/meal';
import { ArrowIcon, BagIcon } from './icons';
import { FoodImage } from './food-image';
import { OrderButton } from './order-button';
import styles from './meal-builder.module.css';

type Step = Part | 'review';
const labels = { burger: 'Burger', side: 'Side', drink: 'Drink', review: 'Review' };
const steps: Step[] = [...parts, 'review'];
const perPage = 6;
const pageFor = (meal: Meal, part: Step) => part === 'review' ? 0 : Math.floor(choices[part].indexOf(meal[part]) / perPage);

export function MealTray({ meal, shuffle, lazy }: { meal: Meal; shuffle: () => void; lazy?: boolean }) {
  const bowl = meal.side.categoryId === 'brim-tots' || ['cheesy-fries', 'commando-fries', 'dynamite-fries', 'loaded'].includes(meal.side.id);
  return <div className={styles.tray} data-bowl={bowl}>
    <div className={styles.art} role="img" aria-label={parts.map(key => meal[key].name).join(', ')}>
      <svg className={styles.spark} viewBox="0 0 76 62" fill="none" aria-hidden="true">
        <path d="M38 40 13 21M52 32 43 6M29 53 5 51" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/>
      </svg>
      {parts.map(part => <div className={styles[part]} key={meal[part].id}>
        <FoodImage src={meal[part].image} alt="" width="1200" height="675" sizes="(max-width: 880px) 100vw, 660px" loading={lazy ? 'lazy' : 'eager'} />
      </div>)}
    </div>
    <button type="button" className={styles.shuffle} onClick={shuffle}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-3M14 9q2-3 5-3h2m-3-3 3 3-3 3"/>
      </svg>Surprise me
    </button>
  </div>;
}

function Review({ meal, edit }: { meal: Meal; edit: (part: Part) => void }) {
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState('');
  const summary = parts.map(part => meal[part].name).join(' + ');

  async function copy(link: boolean) {
    const text = link ? new URL(mealLink(meal), window.location.origin).href : summary;
    setManual('');
    try {
      await navigator.clipboard.writeText(text);
      setStatus(link ? 'Meal link copied.' : 'Meal list copied.');
    } catch {
      setManual(text);
      setStatus('Select the text below to copy it.');
    }
  }

  return <div className={styles.review}>
    <h2>Your meal.</h2>
    {parts.map(part => <button type="button" className={styles.line} key={part} onClick={() => edit(part)} aria-label={`Change ${labels[part].toLowerCase()}, ${meal[part].name}`}>
      <span>{labels[part]}</span><strong>{meal[part].name}</strong><u>Edit</u>
    </button>)}
    <div className={styles.share}>
      <button type="button" onClick={() => copy(false)}>Copy meal list</button>
      <button type="button" onClick={() => copy(true)}>Copy share link</button>
    </div>
    <p role="status" className={styles.status}>{status}</p>
    {manual && <input className={styles.copyBox} value={manual} readOnly onFocus={e => e.currentTarget.select()} aria-label="Copy your meal" />}
    <p className={styles.note}>Keep this list handy. You’ll select the items again on your branch’s ordering site, where you can check prices and availability.</p>
    <OrderButton className={styles.primary}><BagIcon /> Choose a branch <ArrowIcon /></OrderButton>
  </div>;
}

export function MealBuilder() {
  const [meal, setMeal] = useState<Meal>(() => readMeal().meal);
  const [step, setStep] = useState<Step>('burger');
  const [page, setPage] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function restore() {
      const { meal, start } = readMeal(window.location.search);
      setMeal(meal);
      setStep(start);
      setPage(pageFor(meal, start));
    }
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  function go(next: Step) {
    setStep(next);
    setPage(pageFor(meal, next));
    if (next === 'review') window.history.replaceState(window.history.state, '', mealLink(meal));
    tabs.current?.querySelector<HTMLButtonElement>(`[data-step="${next}"]`)?.focus({ preventScroll: true });
    if (tabs.current && tabs.current.getBoundingClientRect().top < 84) {
      tabs.current.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    }
  }

  function change(next: Meal) {
    setMeal(next);
    // Keep a shareable tray across reloads without adding a history entry for every pick.
    window.history.replaceState(window.history.state, '', mealLink(next));
  }

  function shuffle() {
    const next = shuffleMeal(meal);
    change(next);
    setPage(pageFor(next, step));
  }

  const options = step === 'review' ? [] : choices[step];
  const offset = page * perPage;
  const next = steps[steps.indexOf(step) + 1];
  return <section className={styles.builder} aria-labelledby="meal-title">
    <div className={styles.preview}>
      <h1 id="meal-title">Build your meal.</h1>
      <MealTray meal={meal} shuffle={shuffle} />
      <p className={styles.picks} aria-live="polite" aria-atomic="true">
        {parts.map(part => <span key={part}>{meal[part].name}</span>)}
      </p>
    </div>
    <div className={styles.panel}>
      <div ref={tabs} className={styles.steps} role="group" aria-label="Meal steps">
        {steps.map((key, i) => <button type="button" key={key} data-step={key} onClick={() => go(key)} aria-current={step === key ? 'step' : undefined}>
          <span aria-hidden="true">0{i + 1}</span>{labels[key]}
        </button>)}
      </div>
      {step === 'review' ? <Review meal={meal} key={mealLink(meal)} edit={go} /> : <>
        <div className={styles.toolbar}>
          <h2 id="meal-choice">Pick a {step}.</h2>
          <div className={styles.pages}>
            <span aria-live="polite">{offset + 1}–{Math.min(offset + perPage, options.length)} of {options.length}</span>
            <button type="button" onClick={() => setPage(page - 1)} disabled={page === 0} aria-label={`Previous ${step} choices`}><ArrowIcon /></button>
            <button type="button" onClick={() => setPage(page + 1)} disabled={offset + perPage >= options.length} aria-label={`More ${step} choices`}><ArrowIcon /></button>
          </div>
        </div>
        <div className={styles.options} role="group" aria-labelledby="meal-choice">
          {options.slice(offset, offset + perPage).map(item => <button type="button" key={item.id} className={styles.option}
            aria-pressed={meal[step] === item} onClick={() => change({ ...meal, [step]: item })}>
            <FoodImage src={item.image} alt="" width="480" height="270" sizes="210px" />
            <span>{item.name}</span>
            {meal[step] === item && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10" stroke="white" strokeWidth="2.5" fill="none"/></svg>}
          </button>)}
        </div>
        <p className={styles.chosen}>Selected <strong>{meal[step].name}</strong></p>
        <button type="button" className={styles.primary} onClick={() => go(next)}>
          {next === 'review' ? 'Review my meal' : `Choose a ${next}`} <ArrowIcon />
        </button>
      </>}
      <p className={styles.help}><Link href="/menu/">Full menu</Link><span>Check allergens with your branch before ordering.</span></p>
    </div>
  </section>;
}
