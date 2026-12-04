import Link from 'next/link';
import type { CSSProperties } from 'react';
import { openLocations } from '@/data/locations';
import { PinIcon } from './icons';
import styles from './home-locations.module.css';

export function HomeLocations() {
  return (
    <section id="find-your-brim" className={styles.section} aria-labelledby="home-locations-title">
      <div className={styles.inner}>
        <header className={styles.heading} data-reveal>
          <p className={styles.eyebrow}>Find your nearest BRIM</p>
          <h2 id="home-locations-title">UK LOCATIONS<span>.</span></h2>
          <p className={styles.intro}>Your neighbourhood. Your next favourite bite.</p>
        </header>

        <ul className={styles.grid}>
          {openLocations.map((location, index) => {
            const name = location.name.replace(/^Brim /, '');
            const titleId = `home-${location.id}`;
            const actionId = `${titleId}-action`;
            return (
              <li key={location.id} data-reveal style={{ '--reveal-delay': `${(index % 2) * 70}ms` } as CSSProperties}>
                <Link href={`/locations/?branch=${location.id}#branch-details`} className={styles.card} aria-labelledby={`${actionId} ${titleId}`} data-tilt="">
                  <span className={styles.mapMark} aria-hidden="true"><PinIcon /></span>
                  <div className={styles.cardBody}>
                    <p className={styles.neighbourhood}><PinIcon />{location.neighborhood}</p>
                    <h3 id={titleId}>{name}</h3>
                    <address>{location.address}</address>
                  </div>
                  <div className={styles.cardBottom}>
                    <span className={styles.detailsNote}>Hours, directions &amp; more</span>
                    <span id={actionId} className={styles.action}>View location<PinIcon /></span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={styles.sectionFoot}>
          <p>A good burger is never too far away.</p>
          <Link href="/locations/" className={styles.exploreLink}>Explore all locations</Link>
        </div>
      </div>
    </section>
  );
}
