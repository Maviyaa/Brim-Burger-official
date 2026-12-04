import Link from 'next/link';
import { menuItems } from '@/data/menu';
import { FoodImage } from './food-image';
import { MenuCardMotion } from './menu-card-motion';
import { Star } from './icons';
import styles from './featured-menu.module.css';

const highlights = [
  { id: 'oklahoma-onion-smash', theme: 'smash', word: 'SMASH.', category: 'Smashed beef', description: 'Smashed onions, melted cheese and BRIM Burger Sauce.' },
  { id: 'the-chicken-run', theme: 'crunch', word: 'CRUNCH.', category: 'Crispy chicken', description: 'Golden breaded chicken, Monterey Jack and Signature Sauce.' },
  { id: 'brim-maniac', theme: 'stack', word: 'STACK.', category: 'The big stack', description: '20oz of patties. Five cheese layers. One big appetite.' },
];

function MenuIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5" strokeLinecap="round"/></svg>;
}

export function FeaturedMenu() {
  return <section id="on-the-menu" className={styles.section} aria-labelledby="menu-highlights-title">
    <div className={styles.inner}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}><Star/> Meet your next craving</p>
          <h2 id="menu-highlights-title" className={styles.title}>THE HEAVY<br/><span>HITTERS.</span></h2>
        </div>
        <div className={styles.intro}>
          <p>Big on flavour.<br/>Bigger on the first bite.</p>
          <Link href="/menu/" className={styles.menuLink}><MenuIcon/> Explore the full menu</Link>
        </div>
      </header>

      <div className={styles.grid}>
        {highlights.map((highlight, index) => {
          const item = menuItems.find(product => product.id === highlight.id)!;
          return <MenuCardMotion key={item.id} className={`${styles.item} ${styles[highlight.theme]}`} index={index}>
            <Link href={`/menu/?category=${item.categoryId}`} className={styles.card} aria-label={`Explore ${item.name}`} data-tilt="">
              <p className={styles.category}><Star/>{highlight.category}</p>
              <div className={styles.photo}>
                <span className={styles.posterWord} aria-hidden="true">{highlight.word}</span>
                <FoodImage src={item.image} alt="" width="1200" height="675" loading="lazy"
                  sizes={index === 0 ? '(max-width: 700px) 110vw, (max-width: 1100px) 65vw, 65vw' : '(max-width: 700px) 110vw, (max-width: 1100px) 60vw, 40vw'}/>
                {index === 0 && <span className={styles.sticker} aria-hidden="true"><Star/><span>BIG ON<br/>FLAVOUR.</span></span>}
              </div>
              <div className={styles.caption}>
                <h3>{item.name}</h3>
                <p className={styles.description}>{highlight.description}</p>
                <span className={styles.cardCta}>Explore this burger<span aria-hidden="true">+</span></span>
              </div>
            </Link>
          </MenuCardMotion>;
        })}
      </div>
      <div className={styles.sectionNote}><Star/><p>Find your flavour. Make it a BRIM.</p><span>Burgers, sides &amp; good times.</span></div>
    </div>
  </section>;
}
