import type { Metadata } from 'next';
import Link from 'next/link';
import { EnquiryForm } from '@/components/enquiry-form';
import { FoodImage } from '@/components/food-image';
import { ArrowIcon as Arrow } from '@/components/icons';
import styles from './contact.module.css';

export const metadata: Metadata = {
  title: 'Say Hello',
  description: 'Have a question or something to share? Get in touch with the BRIM team, find your local restaurant or ask about franchising.',
};

export default function ContactPage() {
  return <div className={styles.page}>
    <section className={`page-shell ${styles.layout}`} aria-labelledby="contact-title">
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Contact BRIM</p>
        <h1 id="contact-title">Let’s talk.</h1>
        <p className={styles.intro}>Got a question or feedback on your last visit? Drop the team a line.</p>
        <a className={styles.email} href="mailto:info@brimburgers.com">info@brimburgers.com <Arrow /></a>
      </header>
      <div className={styles.photo}>
        <FoodImage src="/images/campaign/team.webp" width="1024" height="683" alt="A BRIM team member holding a towering cheeseburger" fetchPriority="high" />
      </div>
      <div className={styles.enquiry}><EnquiryForm variant="contact" /></div>
    </section>

    <section className={styles.directory} aria-label="More ways to reach BRIM">
      <div className={`page-shell ${styles.links}`}>
        <div>
          <h2>Your local BRIM</h2>
          <p>For opening hours, menu availability or help with an order, contact the restaurant directly.</p>
          <Link href="/locations/">Find your restaurant <Arrow /></Link>
        </div>
        <div>
          <h2>Head office</h2>
          <address>1c Amberside, Wood Lane<br />Hemel Hempstead, Hertfordshire<br />HP2 4TP, United Kingdom</address>
          <p className={styles.hours}>Monday–Friday, 9am–5pm</p>
        </div>
        <div>
          <h2>Franchising</h2>
          <p>Thinking about opening a BRIM in your town? Tell us where you have in mind.</p>
          <Link href="/franchising/">Explore franchising <Arrow /></Link>
        </div>
      </div>
    </section>
  </div>;
}
