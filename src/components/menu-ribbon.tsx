import Link from 'next/link';
import styles from './menu-ribbon.module.css';

const categories = [
  ['Smash burgers', 'beef-burgers', 'M4 16C4 2 36 2 36 16H4ZM3 22l7-2 8 3 7-4 11 3M5 27h30c0 8-5 8-15 8S5 35 5 27ZM12 11h1m6-2h1m6 2h1'],
  ['Crispy chicken', 'chicken-burgers', 'M14 23C4 12 17 3 26 4c12 1 15 15 4 22-5 3-11 2-14 0l-6 6Q12 39 6 37q-3 0-3-4-4-5 5-6Z M22 10l-2 2m10 2-1 2m-6 4h1'],
  ['Loaded fries', 'brim-fries', 'M6 15q14 6 28 0l-4 21H10ZM11 16 7 6l5-2 4 12M17 16V2h6v14m2 1 4-12 5 2-4 10M17 25l3-3 3 3-3 5Z'],
  ['Thick shakes', 'shakes-desserts', 'M9 15h22l-3 22H12ZM7 12h26v3H7Zm3 0c1-12 19-12 20 0M23 6l3-5h7M17 23l5 5m0-5-5 5'],
  ['Hot dogs', 'hot-dogs', 'M5 24 24 5c7-7 18 4 11 11L16 35C9 42-2 31 5 24Zm1 9L32 7M7 27Q5 22 12 22T17 16 23 11 28 5M12 34 34 12'],
];
export function MenuRibbon() {
  return <nav className={styles.ribbon} aria-label="Jump to a menu category">
    <div className={styles.track}>
      {[0, 1, 2].map(copy => <div className={styles.group} key={copy} aria-hidden={copy !== 0}>
        {categories.map(([title, id, path]) => <Link href={`/menu/?category=${id}#menu-browse`} prefetch={false} key={id} tabIndex={copy ? -1 : 0}>
          <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
          {title}
        </Link>)}
      </div>)}
    </div>
  </nav>;
}
