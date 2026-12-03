import type { Metadata } from 'next';
import Link from 'next/link';
import { EnquiryForm } from '@/components/enquiry-form';
import { FoodImage } from '@/components/food-image';
import styles from './franchising.module.css';

export const metadata: Metadata = {
  title: 'Grow With BRIM',
  description: 'Interested in bringing BRIM to your community? Start a conversation with our team about franchise opportunities.',
};

export default function FranchisingPage() {
  return <div className={styles.page}>
    <section className={`${styles.shell} ${styles.hero}`} aria-labelledby="franchise-title">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>Franchising at BRIM</p>
        <h1 id="franchise-title">GROW WITH<br />BRIM.</h1>
        <p className={styles.heroIntro}>Good food. Local communities. A shared ambition. Let’s talk about bringing BRIM to your neighbourhood.</p>
        <a href="#franchise-enquiry" className={styles.primaryButton}>Let’s talk BRIM</a>
      </div>
      <figure className={styles.heroPhoto}>
        <FoodImage src="/images/locations/store-exterior.jpg" alt="The illuminated BRIM sign and entrance at our Hemel Hempstead restaurant" width="1400" height="989" sizes="(max-width: 760px) 100vw, (max-width: 1536px) 46vw, 680px" fetchPriority="high" />
        <figcaption>BRIM, Hemel Hempstead</figcaption>
      </figure>
    </section>

    <section className={`${styles.shell} ${styles.story}`} id="the-brim-way" aria-labelledby="brand-title">
      <div><p className={styles.eyebrow}>A place for something good</p><h2 id="brand-title">Big on flavour.<br />Built around people.</h2></div>
      <div className={styles.storyCopy}>
        <p>A recognisable brand, a menu made for burger lovers and a place for people to come together. If you share our enthusiasm for food and hospitality, we’d love to hear your plans.</p>
        <Link href="/locations/" className={styles.textLink}>Get to know our restaurants</Link>
      </div>
    </section>

    <section className={styles.enquirySection} id="franchise-enquiry" aria-labelledby="enquiry-title">
      <div className={`${styles.shell} ${styles.enquiryGrid}`}>
        <div className={styles.enquiryIntro}>
          <p className={styles.eyebrow}>Start a conversation</p>
          <h2 id="enquiry-title">Let’s talk about<br />what’s next.</h2>
          <p className={styles.enquiryLead}>Tell us about yourself, your experience and where you’d like to open. Our team can discuss the opportunity with you.</p>
          <a className={styles.emailLink} href="mailto:info@brimburgers.com?subject=BRIM%20franchise%20enquiry">info@brimburgers.com</a>
          <div className={styles.questions} aria-label="Franchising questions">
            <h3>A few things to know</h3>
            <details><summary>What should I include?<span aria-hidden="true">+</span></summary><p>Your contact details, a little about your business or hospitality experience, and a town or city if you have one in mind.</p></details>
            <details><summary>What about costs and requirements?<span aria-hidden="true">+</span></summary><p>Ask the BRIM team about franchise fees, restaurant fit-out and the requirements for your proposed location as part of your enquiry.</p></details>
            <details><summary>How does the form work?<span aria-hidden="true">+</span></summary><p>It prepares a draft in your email app. Review your details, then send it to the BRIM team. Nothing is sent automatically.</p></details>
          </div>
        </div>
        <EnquiryForm defaultType="Franchising" variant="franchise" />
      </div>
    </section>
  </div>;
}
