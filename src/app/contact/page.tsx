import type { Metadata } from 'next';
import Link from 'next/link';
import { EnquiryForm } from '@/components/enquiry-form';
import styles from './contact.module.css';

export const metadata: Metadata = {
  title: 'Say Hello',
  description: 'Have a question or something to share? Get in touch with the BRIM team, find your local restaurant or ask about franchising.',
};

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function ContactPage() {
  return <div className={styles.page}>
    <section className={`${styles.shell} ${styles.layout}`} aria-labelledby="contact-title">
      <div className={styles.details}>
        <header className={styles.heading}>
          <p className={styles.eyebrow}>We’re all ears</p>
          <h1 id="contact-title">LET’S TALK.</h1>
          <p className={styles.intro}>A question, a little feedback or a big idea.<br />There’s always room for a conversation.</p>
        </header>

        <div className={styles.emailRow}>
          <span className={styles.emailIcon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          <div><h2>Email the team</h2><a href="mailto:info@brimburgers.com">info@brimburgers.com</a></div>
        </div>

        <div className={styles.officeGrid}>
          <div><h2>Head office</h2><address>1c Amberside, Wood Lane<br />Hemel Hempstead, Hertfordshire<br />HP2 4TP, United Kingdom</address></div>
          <div><h2>Office hours</h2><p>Monday–Friday<br /><strong>9:00am–5:00pm</strong></p><span>Restaurant hours vary by location.</span></div>
        </div>

        <div className={styles.restaurantHelp}>
          <h2>A question about your local BRIM?</h2>
          <p>For opening hours, menu availability or help with your visit, get in touch with your restaurant.</p>
          <Link href="/locations/" className={styles.textLink}>Find your restaurant <Arrow /></Link>
        </div>

        <div className={styles.franchiseLink}><p>Thinking about your own BRIM?</p><Link href="/franchising/">Explore franchising <Arrow /></Link></div>
      </div>
      <EnquiryForm variant="contact" />
    </section>
  </div>;
}
