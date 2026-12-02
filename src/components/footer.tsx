import Link from 'next/link';
export function Footer() {
  return <footer className="site-footer">
    <div className="page-shell">
      <div className="footer-top"><div><p className="eyebrow">Good food. Good company.</p><h2 className="display">See you<br/>at BRIM.</h2></div><div className="footer-links"><nav aria-label="Footer navigation"><Link href="/menu/">The menu</Link><Link href="/locations/">Our locations</Link><Link href="/franchising/">Franchising</Link><Link href="/contact/">Get in touch</Link></nav><div><span className="footer-label">Say hello</span><a href="mailto:info@brimburgers.com">info@brimburgers.com</a><p>Office enquiries<br/>Monday–Friday, 9am–5pm</p></div></div></div>
      <div className="footer-brand"><img src="/images/brand/brim-logo-large.webp" alt="BRIM — Big Juicy Burgers" width="1200" height="523" loading="lazy" /></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} BRIM. All rights reserved.</span><div><a href="https://www.brimburgers.com/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a><a href="https://www.brimburgers.com/terms/" target="_blank" rel="noopener noreferrer">Terms & conditions</a></div><span>Made for big appetites.</span></div>
    </div>
  </footer>;
}
