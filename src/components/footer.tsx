import Link from 'next/link';
import { PinIcon, Star } from './icons';
import styles from './footer.module.css';

const siteLinks = [
  { href: '/', label: 'Home' },
  { href: '/menu/', label: 'Menu' },
  { href: '/locations/', label: 'Locations' },
  { href: '/franchising/', label: 'Franchising' },
  { href: '/contact/', label: 'Contact' },
];
const menuLinks = [
  { category: 'burgers', label: 'Burgers' },
  { category: 'brim-fries', label: 'Fries' },
  { category: 'brim-sides', label: 'Sides' },
  { category: 'coolers-drinks', label: 'Drinks' },
];

export function Footer() {
  return (
    <footer id="site-footer" className={`site-footer ${styles.footer}`}>
      <div className={styles.ticker} aria-hidden="true">
        <div className={styles.tickerTrack}>
          {Array.from({ length: 14 }, (_, index) => <span key={index}>BIG. JUICY. BRIM. <Star /></span>)}
        </div>
      </div>
      <div className={styles.inner}>
        <div className={styles.content}>
          <div className={styles.brandPanel}>
            <div className={styles.brandTop}>
              <Link href="/" className={styles.logo} aria-label="BRIM home">
                <img src="/images/brand/brim-logo-small.webp" alt="BRIM — Big Juicy Burgers" width="240" height="105" loading="lazy" decoding="async" />
              </Link>
              <span className={styles.burgerStamp} aria-hidden="true">
                <img src="/images/menu/brim-burger.webp" alt="" width="720" height="720" loading="lazy" decoding="async" />
              </span>
            </div>
            <p className={styles.brandStatement}>SMALL TALK.<br />BIG BURGERS.</p>
            <p className={styles.brandCaption}>Made for your cravings.</p>
            <Link href="/locations/" className={styles.findLink}><PinIcon />Find your BRIM</Link>
          </div>

          <div className={styles.navigation}>
            <nav aria-labelledby="footer-site-heading">
              <h2 id="footer-site-heading" className={styles.groupHeading}>Site Links</h2>
              <ul>
                {siteLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
                <li><a href="/contact/?type=Careers#contact-form">Join us</a></li>
              </ul>
            </nav>
            <nav aria-labelledby="footer-menu-heading">
              <h2 id="footer-menu-heading" className={styles.groupHeading}>Explore Menu</h2>
              <ul>{menuLinks.map(({ category, label }) => (
                <li key={category}><a href={`/menu/?category=${category}#menu-browse`}>{label}</a></li>
              ))}<li><Link href="/build-a-meal/" prefetch={false}>Build your meal</Link></li>
                <li><Link href="/big-bite/" prefetch={false}>The Big Bite</Link></li></ul>
            </nav>
            <nav aria-labelledby="footer-useful-heading">
              <h2 id="footer-useful-heading" className={styles.groupHeading}>Useful Links</h2>
              <ul>
                <li><a href="https://www.instagram.com/brimburgers/" target="_blank" rel="noopener noreferrer">Instagram</a></li>
                <li><a href="https://www.facebook.com/BRIMBurgers" target="_blank" rel="noopener noreferrer">Facebook</a></li>
                <li><a href="https://www.brimburgers.com/terms/" target="_blank" rel="noopener noreferrer">Terms and Conditions</a></li>
                <li><a href="https://www.brimburgers.com/privacy/" target="_blank" rel="noopener noreferrer">Privacy Policy</a></li>
              </ul>
            </nav>
          </div>

          <div className={styles.contactCard}>
            <div className={styles.contactDetails}>
              <h2 className={styles.contactHeading}>Contact Us</h2>
              <a className={styles.email} href="mailto:info@brimburgers.com">info@brimburgers.com</a>
              <address>1c Amberside, Wood Lane,{' '}<br />Hemel Hempstead, Hertfordshire,{' '}<br />United Kingdom, HP2 4TP</address>
            </div>
            <div className={styles.hours}>
              <div className={styles.hoursTitle}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                <h2 className={styles.contactHeading}>Business hours</h2>
              </div>
              <p>Office: Monday–Friday <strong>9:00 AM – 5:00 PM</strong></p>
              <Link href="/locations/" className={styles.hoursLink}>Restaurant hours by location</Link>
            </div>
          </div>
        </div>

        <img className={styles.wordmark} src="/images/brand/brim-logo-large.webp" width="1200" height="523" alt="" loading="lazy" decoding="async" />

        <div className={styles.fineprint}>
          <small>© {new Date().getFullYear()} BRIM. All rights reserved.</small>
          <span className={styles.signoff}>Good food. Good company.</span>
          <a className={styles.topLink} href="#main-content">Back to top</a>
        </div>
      </div>
    </footer>
  );
}
