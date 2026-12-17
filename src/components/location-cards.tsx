'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Location } from '@/data/locations';
import { distanceLabel, type BranchDistances } from '@/lib/branch-distance';
import { FoodImage } from './food-image';
import { BagIcon, PinIcon } from './icons';
import { OrderButton } from './order-button';
import styles from './location-cards.module.css';

const shortName = (location: Location) => location.name.replace(/^Brim /, '');
const motion = (): ScrollBehavior => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

function PhoneIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m7 3 3 5-2 2a15 15 0 0 0 6 6l2-2 5 3-1 4C10 22 2 14 3 4l4-1Z" /></svg>;
}

export function SelectedLocationCard({ location, distances = null }: { location: Location; distances?: BranchDistances | null }) {
  const name = shortName(location);
  const open = location.status === 'open';
  function showDetails() {
    document.getElementById(`browse-${location.id}`)?.scrollIntoView({ behavior: motion(), block: 'nearest', inline: 'center' });
    document.getElementById(`browse-${location.id}`)?.focus({ preventScroll: true });
  }
  return <article id="branch-details" className={styles.preview} aria-label={`${name} location preview`} tabIndex={-1}>
    <div key={location.id} className={styles.previewPhoto}>
      <FoodImage src={location.image} alt="BRIM restaurant" width="640" height="452" sizes="(max-width: 760px) 90vw, (max-width: 1100px) 40vw, 340px" loading="eager" />
      {!open && <span className={styles.soon}>Coming soon</span>}
      <div className={styles.previewCaption}><h2>{name}</h2><p>{location.neighborhood} · {location.city}{distances && ` · ${distanceLabel(distances, location.id)}`}</p></div>
    </div>
    {open && <OrderButton branchId={location.id} className={styles.order} aria-label={`Order from BRIM ${name}`}>
      <BagIcon /> Order now
    </OrderButton>}
    <div className={styles.previewActions}>
      <button type="button" onClick={showDetails}>See branch details</button>
      {open ? <a href={location.directionsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Get directions to ${name} on Google Maps`}>Maps<PinIcon /></a> : <span>On the way</span>}
    </div>
  </article>;
}

export function BranchCarousel({ branches, selectedId, onSelect, distances = null }: {
  branches: Location[]; selectedId: string; onSelect: (id: string) => void; distances?: BranchDistances | null;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const measure = useCallback(() => {
    const element = rail.current;
    if (!element) return;
    setEdges({ start: element.scrollLeft <= 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure, branches]);

  useEffect(() => {
    const element = rail.current;
    const card = document.getElementById(`browse-${selectedId}`);
    if (!element || !card || !element.clientWidth) return;
    const left = card.offsetLeft - element.offsetLeft;
    if (left < element.scrollLeft || left + card.offsetWidth > element.scrollLeft + element.clientWidth) {
      element.scrollTo({ left, behavior: motion() });
    }
  }, [selectedId, branches]);

  function move(direction: number) {
    const element = rail.current;
    if (!element) return;
    const card = element.firstElementChild as HTMLElement | null;
    const next = card?.nextElementSibling as HTMLElement | null;
    const step = (card && next ? next.offsetLeft - card.offsetLeft : 0) || (card?.getBoundingClientRect().width || element.clientWidth) + 20;
    element.scrollBy({ left: direction * step, behavior: motion() });
  }

  return <section className={styles.browse} aria-labelledby="browse-branches-title">
    <div className={styles.browseHeader}>
      <div><p className={styles.kicker}>Every BRIM · {branches.length} {branches.length === 1 ? 'branch' : 'branches'}</p><h2 id="browse-branches-title">BROWSE THE BRANCHES</h2></div>
      <div className={styles.railControls}>
        <button type="button" aria-label="Previous branches" onClick={() => move(-1)} disabled={edges.start}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 7-5 5 5 5" /></svg></button>
        <button type="button" aria-label="Next branches" onClick={() => move(1)} disabled={edges.end}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 7 5 5-5 5" /></svg></button>
      </div>
    </div>
    <div ref={rail} className={styles.rail} role="region" aria-label="Browse branch cards" tabIndex={0} data-lenis-prevent onScroll={measure}
      onKeyDown={event => { if (event.target === event.currentTarget && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1); } }}>
      {branches.map(location => {
        const name = shortName(location);
        const open = location.status === 'open';
        return <article key={location.id} id={`browse-${location.id}`} className={styles.branchCard} data-selected={selectedId === location.id} aria-label={`${name} branch details`} tabIndex={-1}>
          <div className={styles.cardPhoto}>
            <FoodImage src={location.image} alt="BRIM restaurant" width="640" height="452" sizes="(max-width: 600px) 85vw, 440px" loading="lazy" />
            {!open && <span className={styles.soon}>Coming soon</span>}
            <div className={styles.cardCaption}><h3>{name}</h3><p>{location.neighborhood} · {location.city}{distances && ` · ${distanceLabel(distances, location.id)}`}</p></div>
            <button type="button" className={styles.photoSelect} aria-label={`Select ${name} on globe`} aria-pressed={selectedId === location.id} onClick={() => onSelect(location.id)} />
          </div>
          <div className={styles.cardBody}>
            <address>{location.address}</address>
            {open ? <>
              <div className={styles.hours}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg><p><span className={styles.hoursLabel}>Opening hours</span>{location.hours || 'Check current opening hours on Google Maps.'}{location.id === 'uk-high-barnet' && <span className={styles.hoursNote}>Contact the restaurant for Friday hours.</span>}</p></div>
              <a className={styles.reviews} href={location.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`Read ${name} reviews on Google Maps`}>
                <span className={styles.googleMark} aria-hidden="true">G</span><span><strong>Google reviews</strong><span>Read guest reviews on Google Maps</span></span>
              </a>
              <div className={styles.cardActions}>
                {location.phone ? <a className={styles.primaryAction} href={`tel:${location.phone.replace(/\s/g, '')}`}><PhoneIcon />Call {location.phone}</a> : <a className={styles.primaryAction} href={location.mapUrl} target="_blank" rel="noopener noreferrer">View on Google Maps</a>}
                <a href={location.directionsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${name}`}><PinIcon />Directions</a>
              </div>
            </> : <>
              <div className={styles.comingMessage}><strong>A new neighbourhood. Same big flavour.</strong><p>Opening details will be announced soon.</p></div>
              <div className={styles.cardActions}><Link href="/contact/" className={styles.primaryAction}>Get in touch</Link></div>
            </>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}
