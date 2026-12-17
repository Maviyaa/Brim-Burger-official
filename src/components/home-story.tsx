'use client';

import Link from 'next/link';
import { useState, type KeyboardEvent } from 'react';
import { FoodImage } from './food-image';
import { ArrowIcon } from './icons';
import styles from './home-story.module.css';

// Opening dates and sources are recorded in docs/homepage-sources.md.
const moments = [
  {
    year: '2021', title: 'The first smash.', branch: 'Hemel Hempstead', id: 'uk-hemel-hempstead',
    copy: 'Two brothers turned their old restaurant on Lawn Lane into a burger shop. In May, they fired up the griddle and opened the first BRIM.',
    image: '/images/campaign/griddle.webp', alt: 'Smashed patties, onions and buns cooking on the griddle',
  },
  {
    year: '2024', title: 'Hello, High Barnet.', branch: 'High Barnet', id: 'uk-high-barnet',
    copy: 'In May we opened on High Street in Barnet. Our north London neighbours could now pick up a Fiery Brimstone or build a burger of their own.',
    image: '/images/campaign/team.webp', alt: 'A member of the BRIM team holding a stacked burger',
  },
  {
    year: '2025', title: 'West London calls.', branch: 'Hammersmith', id: 'uk-hammersmith',
    copy: 'By June the smell of onions hitting the griddle had reached King Street. Hammersmith had a BRIM of its own at number 130.',
    image: '/images/hero/meal.webp', alt: 'A double cheeseburger with fries and a cold drink',
  },
  {
    year: '2026', title: 'Our Scottish debut.', branch: 'Edinburgh', id: 'uk-edinburgh',
    copy: 'In August we took the smash north of the border. Our first Scottish restaurant opened at 99 Nicolson Street in Edinburgh.',
    image: '/images/hero/loaded.webp', alt: 'Two bowls of loaded fries at BRIM',
  },
];

export function HomeStory() {
  const [selected, setSelected] = useState(0);
  const moment = moments[selected];
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const last = moments.length - 1;
    const positions: Record<string, number> = {
      Home: 0, End: last, ArrowRight: (selected + 1) % moments.length,
      ArrowLeft: (selected + last) % moments.length,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    const next = positions[event.key];
    event.preventDefault();
    setSelected(next);
    event.currentTarget.parentElement?.querySelectorAll('button')[next].focus();
  }

  return <section id="our-story" aria-labelledby="story-title" className={styles.story}>
    <h2 id="story-title">Our story.</h2>
    <div className={styles.timeline} role="tablist" aria-label="BRIM milestones">
      <span className={styles.line} aria-hidden="true" style={{ transform: `scaleX(${selected / (moments.length - 1)})` }}/>
      {moments.map(({year,branch}, i) => <button id={`year-${year}`} key={year} type="button" role="tab"
        aria-label={`${year}, ${branch}`} aria-selected={i === selected} tabIndex={i === selected ? 0 : -1}
        data-past={i <= selected} aria-controls={`moment-${year}`} onClick={() => setSelected(i)} onKeyDown={navigate}>
        {year}
      </button>)}
    </div>
    <div className={styles.notes}>
      {moments.map(({year, id, title, copy, branch}, i) => <div key={year} hidden={i !== selected} role="tabpanel"
        id={`moment-${year}`} aria-labelledby={`year-${year}`} tabIndex={0}>
        <h3>{title}</h3>
        <p>{copy}</p>
        <Link href={`/locations/?branch=${id}#branch-details`} prefetch={false}>Visit {branch} <ArrowIcon/></Link>
      </div>)}
    </div>
    <div className={styles.photo}>
      <FoodImage key={moment.year} src={moment.image} alt={moment.alt} width={1200} height={800}
        sizes="(max-width: 800px) 94vw, 46vw" loading="lazy"/>
      <span aria-hidden="true" key={selected}>{moment.year}</span>
    </div>
  </section>;
}
