import Link from 'next/link';
import { PinIcon, Star } from './icons';
import { FooterMotion } from './footer-motion';
import './footer.css';

const footerLinks = [
  { href: '/menu/', label: 'The menu' },
  { href: '/locations/', label: 'Our restaurants' },
  { href: '/franchising/', label: 'Franchising' },
  { href: '/contact/', label: 'Get in touch' },
];

export function Footer() {
  return (
    <FooterMotion>
      <div className="footer-inner">
        <div className="footer-invitation">
          <div className="footer-heading">
            <p className="footer-eyebrow">Good food. Good company.</p>
            <h2><span>STILL</span>{' '}<span className="footer-heading-outline">HUNGRY?</span></h2>
          </div>
          <div className="footer-invitation-aside">
            <Star className="footer-star" />
            <p>Big juicy burgers. Loaded fries.<br />Your next good bite starts here.</p>
            <div className="footer-actions">
              <Link href="/menu/" className="footer-action footer-action--primary">Explore the menu</Link>
              <Link href="/locations/" className="footer-action footer-action--secondary"><PinIcon />Find a BRIM</Link>
            </div>
          </div>
        </div>

        <div className="footer-main">
          <div className="footer-visit">
            <p className="footer-group-label">Make yourself at home</p>
            <h3>YOUR NEXT{' '}<br />BURGER STOP.</h3>
            <p>Find your local BRIM for opening<br className="footer-desktop-break" /> hours, directions and a proper feed.</p>
            <Link href="/locations/" className="footer-location-link"><PinIcon />Restaurant hours &amp; directions</Link>
          </div>

          <nav className="footer-navigation" aria-label="Footer navigation">
            <p className="footer-group-label">Explore BRIM</p>
            <ul>{footerLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>

          <div className="footer-contact">
            <p className="footer-group-label">Let’s talk</p>
            <a className="footer-contact-email" href="mailto:info@brimburgers.com">info@brimburgers.com</a>
            <p className="footer-office"><span>Head office enquiries</span>Monday–Friday, 9am–5pm</p>
            <Link href="/contact/" className="footer-contact-link">Questions, feedback or a big idea?</Link>
          </div>
        </div>

        <div className="footer-signoff">
          <p className="footer-signoff-note">SMALL TALK.{' '}<br />BIG BURGERS.</p>
          <div className="footer-signature-window">
            <Link href="/" className="footer-signature" aria-label="BRIM home">
              <img src="/images/brand/brim-logo-large.webp" alt="BRIM — Big Juicy Burgers" width="1200" height="523" loading="lazy" decoding="async" />
            </Link>
          </div>
          <span className="footer-signoff-star"><Star /></span>
        </div>

        <div className="footer-fineprint">
          <small>© {new Date().getFullYear()} BRIM. All rights reserved.</small>
          <nav className="footer-legal" aria-label="Legal">
            <a href="https://www.brimburgers.com/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a>
            <a href="https://www.brimburgers.com/terms/" target="_blank" rel="noopener noreferrer">Terms &amp; conditions</a>
          </nav>
          <a className="footer-top-link" href="#main-content">Back to top</a>
        </div>
      </div>
    </FooterMotion>
  );
}
