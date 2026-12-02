import Link from 'next/link';
import { PinIcon } from './icons';
import { FooterMotion } from './footer-motion';
import './footer.css';

export function Footer() {
  return <FooterMotion>
    <div className="footer-inner">
      <div className="footer-invitation">
        <div className="footer-heading"><p className="footer-eyebrow">Good food. Good company.</p><h2><span>STILL</span>{' '}<span>HUNGRY?</span></h2></div>
        <div className="footer-actions"><Link href="/menu/" className="footer-action footer-action--primary">Explore the menu</Link><Link href="/locations/" className="footer-action footer-action--secondary"><PinIcon/>Find a BRIM</Link></div>
      </div>
      <div className="footer-main">
        <div className="footer-signature-window"><Link href="/" className="footer-signature" aria-label="BRIM home"><img src="/images/brand/brim-logo-large.webp" alt="BRIM — Big Juicy Burgers" width="1200" height="523" loading="lazy" decoding="async"/></Link></div>
        <nav className="footer-navigation" aria-label="Footer navigation"><span className="footer-group-label">Explore</span><Link href="/menu/">The menu</Link><Link href="/locations/">Our locations</Link><Link href="/franchising/">Franchising</Link><Link href="/contact/">Get in touch</Link></nav>
        <div className="footer-contact"><p className="footer-group-label">Say hello</p><a className="footer-contact-email" href="mailto:info@brimburgers.com">info@brimburgers.com</a><p className="footer-office"><span>Office enquiries</span>Monday–Friday<br/>9am–5pm</p></div>
      </div>
      <div className="footer-fineprint"><small>© {new Date().getFullYear()} BRIM. All rights reserved.</small><nav className="footer-legal" aria-label="Legal"><a href="https://www.brimburgers.com/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a><a href="https://www.brimburgers.com/terms/" target="_blank" rel="noopener noreferrer">Terms &amp; conditions</a></nav><a className="footer-top-link" href="#main-content">Back to top</a></div>
    </div>
  </FooterMotion>;
}
