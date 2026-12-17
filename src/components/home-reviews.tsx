'use client';

import { useEffect, useRef, useState } from 'react';
import { openLocations } from '@/data/locations';
import { ArrowIcon } from './icons';
import styles from './home-reviews.module.css';

const branch = openLocations.find(item => item.id === 'uk-hemel-hempstead')!;
const source = 'https://hertspulse.co.uk/hertfordshire/hemel-hempstead/brim-hemel-hempstead';
const excerpts = [
  'Really good burgers. They always impress. I can’t fault them.',
  'All their Loaded Fries are tasty.',
  'The food was absolutely delicious! 🍔🔥',
];

type Review = {
  author: string; authorUrl: string; photoUrl?: string; rating: number;
  text: string; published: string; url: string;
};
type Feed = { reviews: Review[]; mapsUrl: string };

export function HomeReviews({ live }: { live: boolean }) {
  const section = useRef<HTMLElement>(null);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [index, setIndex] = useState(0);
  const count = feed?.reviews.length ?? excerpts.length;
  const review = feed?.reviews[index];

  useEffect(() => {
    if (!live || !section.current) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/google-reviews/', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) return;
        const data: Feed = await response.json();
        if (controller.signal.aborted || !data.reviews?.length) return;
        setIndex(0);
        setFeed(data);
      } catch { /* Keep the attributed excerpts available when offline. */ }
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer?.disconnect();
        void load();
      }
    });
    if (observer) observer.observe(section.current);
    else void load();
    return () => { observer?.disconnect(); controller.abort(); };
  }, [live]);

  return <section className={styles.reviews} id="customer-reviews" ref={section} aria-labelledby="review-title">
    <div className={styles.info}>
      <h2 id="review-title">Customer reviews.</h2>
      <p>BRIM Hemel Hempstead</p>
      <a href={feed?.mapsUrl ?? branch.mapUrl} target="_blank" rel="noopener noreferrer">Read reviews on Google Maps <ArrowIcon/></a>
    </div>
    <div className={styles.feature}>
      <div className={styles.review} key={index} aria-live="polite" aria-atomic="true">
        {review && <div className={styles.byline}>
          <a href={review.authorUrl} target="_blank" rel="noopener noreferrer">
            {review.photoUrl && <img src={review.photoUrl} alt="" width="34" height="34" referrerPolicy="no-referrer"/>}
            {review.author}
          </a>
          <span role="img" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
          <span>{review.published}</span>
        </div>}
        <blockquote dir="auto" data-live={!!review} cite={review?.url ?? source}>{review?.text ?? excerpts[index]}</blockquote>
        {review ? <a href={review.url} className={styles.credit} target="_blank" rel="noopener noreferrer">View original on <span translate="no">Google Maps</span></a>
          : <a className={styles.credit} href={source} target="_blank" rel="noopener noreferrer">Google review excerpt via Herts Pulse</a>}
      </div>
      {count > 1 && <div className={styles.controls}>
        <button type="button" aria-label="Previous review" onClick={() => setIndex((index + count - 1) % count)}><ArrowIcon/></button>
        <span>{index + 1} / {count}</span>
        <button type="button" aria-label="Next review" onClick={() => setIndex((index + 1) % count)}><ArrowIcon/></button>
      </div>}
      {feed && <p className={styles.note}>Up to five Google Maps reviews in relevance order. Only reviews with text and attribution are shown.</p>}
    </div>
  </section>;
}
