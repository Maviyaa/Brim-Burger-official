'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { openLocations, type Location } from '@/data/locations';
import { ordering } from '@/data/ordering';
import { ArrowIcon, PinIcon } from './icons';
import { LocationFinder, useLocationFinder } from './location-finder';
import { distanceLabel, nearestFirst } from '@/lib/branch-distance';
import styles from './order-button.module.css';

type OrderButtonProps = {
  children: ReactNode;
  className?: string;
  branchId?: string;
  itemName?: string;
  'aria-label'?: string;
};

export function OrderButton({ children, branchId, itemName, ...props }: OrderButtonProps) {
  const [open, setOpen] = useState(false);
  return <>
    <button {...props} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>{children}</button>
    {open && createPortal(<OrderDialog branchId={branchId} itemName={itemName} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

const shortName = (branch: Location) => branch.name.replace(/^Brim /, '');
const normalise = (text: string) => text.toLowerCase().replace(/\s+/g, '');

function OrderDialog({ branchId, itemName, onClose }: { branchId?: string; itemName?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState('');
  const [branch, setBranch] = useState(() => openLocations.find(item => item.id === branchId));
  const finder = useLocationFinder();
  const matches = nearestFirst(openLocations.filter(item =>
    normalise([item.name, item.city, item.neighborhood, item.address].join(' ')).includes(normalise(query))
  ), finder.distances);
  const links = branch && ordering[branch.id];

  useLayoutEffect(() => {
    const node = dialog.current!;
    if (!node.open) node.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, []);

  useLayoutEffect(() => {
    const focusSearch = !branch && window.matchMedia('(pointer: fine)').matches;
    (focusSearch ? search : title).current?.focus({ preventScroll: true });
    dialog.current!.scrollTop = 0;
  }, [branch]);

  return <dialog ref={dialog} aria-labelledby={titleId} className={styles.dialog}
    onCancel={event => event.stopPropagation()}
    onClose={event => { event.stopPropagation(); onClose(); }}
    data-lenis-prevent onKeyDown={event => event.stopPropagation()}
    onClick={event => {
      event.stopPropagation();
      if (event.target === event.currentTarget) event.currentTarget.close();
    }}>
    <div>
      <div className={styles.heading}>
        <div className={styles.kicker}><PinIcon /> Order online</div>
        <button type="button" className={styles.close} aria-label="Close ordering" onClick={() => dialog.current?.close()}>
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg>
        </button>
        <h2 ref={title} tabIndex={-1} id={titleId}>{branch ? shortName(branch) : 'Pick your BRIM'}</h2>
      </div>
      <div className={styles.body}>
        {itemName && <p className={styles.item}>Look for <strong>{itemName}</strong> on your branch’s menu. Availability varies by branch.</p>}
        {branch ? <>
          <div className={styles.address}>
            <p>{branch.address}</p>
            <button type="button" onClick={() => setBranch(undefined)}>Change branch</button>
          </div>
          {links ? <>
            <a className={styles.direct} href={links.direct} target="_blank" rel="noopener noreferrer">
              Order direct from BRIM <ArrowIcon />
            </a>
            <p className={styles.or}>Or order with</p>
            <div className={styles.partners}>
              {Object.entries(links.partners).map(([name, url]) =>
                <a key={name} href={url} target="_blank" rel="noopener noreferrer">{name} <ArrowIcon /></a>
              )}
            </div>
            <p className={styles.note}>The menu opens in a new tab. Check prices and availability there before you order.</p>
          </> : <p className={styles.note}>Online ordering isn’t listed for this branch. Contact the restaurant or choose another branch.</p>}
          <div className={styles.contact}>
            {branch.phone && <a href={`tel:${branch.phone.replace(/\s/g, '')}`}>Call {branch.phone}</a>}
            <a href={branch.directionsUrl} target="_blank" rel="noopener noreferrer">Get directions <ArrowIcon /></a>
          </div>
        </> : <>
          <label className={styles.search}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" /></svg>
            <input ref={search} aria-label="Search branches by town or postcode" type="search" placeholder="Town or branch postcode" value={query}
              onChange={event => setQuery(event.target.value)} autoComplete="off" />
          </label>
          <LocationFinder finder={finder} compact nearest={matches.length ? 'Nearest first' : undefined} />
          <p className="visually-hidden" role="status">{matches.length} {matches.length === 1 ? 'branch' : 'branches'} found</p>
          <div className={styles.branches}>
            {matches.map(item => <button key={item.id} type="button" onClick={() => {
              if (finder.pending || finder.error) finder.clear();
              setBranch(item);
            }}>
              <span><strong>{shortName(item)}{finder.distances && <span className={styles.distance}>{distanceLabel(finder.distances, item.id)}</span>}</strong><small>{item.address}</small></span><ArrowIcon />
            </button>)}
            {!matches.length && <div className={styles.empty}>
              <p>No matching branch. Try a town or the first part of a branch postcode.</p>
              <button type="button" onClick={() => { setQuery(''); search.current?.focus(); }}>Show all branches</button>
            </div>}
          </div>
        </>}
      </div>
    </div>
  </dialog>;
}
