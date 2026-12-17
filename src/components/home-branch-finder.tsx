'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { openLocations, type Location } from '@/data/locations';
import { distanceLabel, nearestFirst } from '@/lib/branch-distance';
import { FoodImage } from './food-image';
import { ArrowIcon, BagIcon, PinIcon } from './icons';
import { LocationFinder, useLocationFinder } from './location-finder';
import { OrderButton } from './order-button';
import styles from './home-branch-finder.module.css';

const shortName = (branch: Location) => branch.name.replace(/^Brim /, '');
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const london = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Read the two weekly formats in the location catalogue. An unlisted day
// (e.g. Friday at High Barnet) is unknown and must never be labelled closed.
export function branchHoursAt(branch: Location, date: Date | null) {
  if (!date || !branch.hours) return null;
  const local = london.formatToParts(date);
  const get = (type: string) => local.find(part => part.type === type)?.value ?? '';
  const day = days.indexOf(get('weekday'));
  const time = get('hour') + ':' + get('minute');
  if (day < 0) return null;
  const schedule = branch.hours.replace(/^(\d\d:\d\d – \d\d:\d\d) · (\w{3}–\w{3})$/, '$2 $1');
  for (const period of schedule.split(' · ')) {
    const match = /^(\w{3})–(\w{3}) ((?:[01]\d|2[0-3]):[0-5]\d) – ((?:[01]\d|2[0-3]):[0-5]\d)$/.exec(period);
    if (!match) continue;
    const [, from, to, start, end] = match;
    const first = days.indexOf(from), last = days.indexOf(to);
    if (first < 0 || last < 0 || (day - first + 7) % 7 > (last - first + 7) % 7) continue;
    const closing = end === '00:00' ? '24:00' : end;
    if (closing <= start) return null;
    return { open: time >= start && time < closing, start, end };
  }
  return null;
}

function TradingHours({ branch }: { branch: Location }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let timeout: number;
    function tick() {
      window.clearTimeout(timeout);
      const current = new Date();
      setNow(current);
      timeout = window.setTimeout(tick, 60000 - current.getTime() % 60000);
    }
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const hours = branchHoursAt(branch, now);
  return <a className={styles.hours} href={branch.mapUrl} target="_blank" rel="noopener noreferrer"
    title="Check current hours on Google Maps">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2"/>
    </svg>
    {hours ? <><strong>{hours.open ? 'Open now' : 'Closed'}</strong> · {hours.start}–{hours.end}</> : <strong>Check opening hours</strong>}
    <ArrowIcon />
    <span className="visually-hidden">Regular UK hours. Check on Google Maps (opens in a new tab).</span>
  </a>;
}

export function HomeBranchFinder() {
  const [selected, setSelected] = useState(openLocations[0]);
  const panelId = useId();
  const finder = useLocationFinder();
  const branches = nearestFirst(openLocations, finder.distances);
  const nearest = branches[0];
  const name = shortName(selected);
  const hover = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hover.current), []);

  function select(branch: Location) {
    window.clearTimeout(hover.current);
    if (finder.pending || finder.error) finder.clear();
    setSelected(branch);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const previous = (index + branches.length - 1) % branches.length;
    const next = (index + 1) % branches.length;
    const positions: Record<string, number> = {
      ArrowUp: previous, ArrowDown: next, ArrowLeft: previous, ArrowRight: next, Home: 0, End: branches.length - 1,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    document.getElementById(`${panelId}-${branches[positions[event.key]].id}`)?.focus();
  }

  return <section id="find-your-brim" aria-labelledby="branch-heading" className={styles.finder}>
    <div className={styles.header}>
      <h2 id="branch-heading">Find a BRIM.</h2>
      <div className={styles.tools}>
        <LocationFinder finder={finder}
          nearest={`Nearest · ${shortName(nearest)} · ${distanceLabel(finder.distances, nearest.id)}`}
          onFound={miles => setSelected(nearestFirst(openLocations, miles)[0])}/>
        <Link href="/locations/" className={styles.all}>All locations <ArrowIcon/></Link>
      </div>
    </div>

    <div className={styles.layout}>
      <div className={styles.list} role="tablist" aria-label="BRIM branches" aria-orientation="vertical">
        {branches.map((branch, index) => <button type="button" role="tab" key={branch.id}
          id={`${panelId}-${branch.id}`} aria-controls={panelId} aria-selected={branch === selected}
          tabIndex={branch === selected ? 0 : -1} onFocus={() => select(branch)} onClick={() => select(branch)}
          onKeyDown={event => navigate(event, index)}
          onPointerEnter={event => {
            if (event.pointerType !== 'mouse' || finder.pending) return;
            // Ignore a brief pass over another row on the way to the order link.
            hover.current = window.setTimeout(() => setSelected(branch), 140);
          }}
          onPointerLeave={() => window.clearTimeout(hover.current)}>
          <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span className={styles.name}>{shortName(branch)}</span>
          <small>{finder.distances ? distanceLabel(finder.distances, branch.id) : branch.neighborhood}</small>
          <ArrowIcon/>
        </button>)}
      </div>

      <div role="tabpanel" id={panelId} className={styles.panel} aria-labelledby={`${panelId}-${selected.id}`}>
        <FoodImage key={selected.image} src={selected.image} alt="" width="1280" height="905" loading="lazy"
          data-framed={/store-(classic|counter|flagship)\.jpg$/.test(selected.image)}
          sizes="(max-width: 780px) 90vw, (min-width: 1760px) 800px, 46vw" />
        <TradingHours branch={selected}/>
        <div className={styles.details}>
          <h3><Link prefetch={false} href={`/locations/?branch=${selected.id}#branch-details`}
            aria-label={`${name} branch details`}>{name} <ArrowIcon/></Link></h3>
          <address>{selected.address}</address>
          <div className={styles.actions}>
            <OrderButton branchId={selected.id} aria-label={`Order online from BRIM ${name}`} className={styles.order}>
              <BagIcon/> Order online
            </OrderButton>
            <a href={selected.directionsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Directions to BRIM ${name} on Google Maps`}>
              <PinIcon/> Directions
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
