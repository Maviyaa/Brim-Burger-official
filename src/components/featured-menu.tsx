import Link from 'next/link';
import { menuItems } from '@/data/menu';
import { FoodImage } from './food-image';
import { MenuCardMotion } from './menu-card-motion';
import styles from './featured-menu.module.css';

const highlights = [
  { id: 'oklahoma-onion-smash', category: 'Smashed beef', description: 'Smashed onions, melted cheese and BRIM Burger Sauce.' },
  { id: 'the-chicken-run', category: 'Crispy chicken', description: 'Golden breaded chicken, Monterey Jack and Signature Sauce.' },
  { id: 'brim-maniac', category: 'The big stack', description: '20oz of patties. Five cheese layers. One big appetite.' },
];

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export function FeaturedMenu() {
  return <section id="on-the-menu" className={styles.section} aria-labelledby="menu-highlights-title">
    <div className={styles.inner}>
      <header className={styles.header} data-reveal>
        <div>
          <p className={styles.eyebrow}>Meet your next craving</p>
          <h2 id="menu-highlights-title" className={styles.title}>THE HEAVY<br/>HITTERS.</h2>
        </div>
        <div className={styles.intro}>
          <p>Smashed beef. Golden chicken.<br/>Find your kind of big bite.</p>
          <Link href="/menu/" className={styles.menuLink}>Explore the full menu <Arrow/></Link>
        </div>
      </header>

      <div className={styles.grid}>
        {highlights.map((highlight, index) => {
          const item = menuItems.find(product => product.id === highlight.id)!;
          return <MenuCardMotion key={item.id} className={styles.item} index={index}>
            <Link href={`/menu/?category=${item.categoryId}`} className={styles.card} aria-label={`Explore ${item.name}`}>
              <p className={styles.category}>{highlight.category}</p>
              <div className={styles.photo}>
                <FoodImage src={item.image} alt="" width="1200" height="675" loading="lazy"
                  sizes="(max-width: 600px) 120vw, (max-width: 760px) 620px, (max-width: 1536px) 40vw, 590px"/>
              </div>
              <div className={styles.caption}>
                <div className={styles.nameRow}>
                  <h3>{item.name}</h3>
                  <span className={styles.arrow}><Arrow/></span>
                </div>
                <p className={styles.description}>{highlight.description}</p>
              </div>
            </Link>
          </MenuCardMotion>;
        })}
      </div>
    </div>
  </section>;
}
