import type { Metadata } from 'next';
import Link from 'next/link';
import { EnquiryForm } from '@/components/enquiry-form';
import { FoodImage } from '@/components/food-image';
import { ArrowIcon as Arrow } from '@/components/icons';
import styles from './franchising.module.css';

export const metadata: Metadata = {
  title: 'Grow With BRIM',
  description: 'Interested in bringing BRIM to your community? Start a conversation with our team about franchise opportunities.',
};

export default function FranchisingPage() {
  return <div className={styles.page}>
    <section className={styles.hero} aria-labelledby="franchise-title">
      <div className={styles.heroPhoto}>
        <FoodImage src="/images/locations/store-exterior.jpg" alt="The illuminated BRIM sign above the restaurant entrance" width="1400" height="989" sizes="(max-width: 720px) 100vw, 60vw" fetchPriority="high" />
      </div>
      <div className="page-shell">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Franchising</p>
          <h1 id="franchise-title">Grow with<br /><span>BRIM.</span></h1>
          <p className={styles.heroIntro}>Know a neighbourhood that needs a BRIM? Let’s talk about opening one together.</p>
          <a href="#contact-form" className={styles.primaryButton}>Make an enquiry <Arrow /></a>
        </div>
      </div>
    </section>

    <section className={`page-shell ${styles.story}`} id="the-brim-way" aria-labelledby="brand-title">
      <h2 id="brand-title">From our grill<br />to your high&nbsp;street.</h2>
      <div className={styles.storyCopy}>
        <p>Step inside a BRIM and you’ll see the stripes, hear the sizzle and smell the onions on the grill. Visit a restaurant to get a feel for the place you could run.</p>
        <Link href="/locations/" className={styles.textLink}>Explore our restaurants <Arrow /></Link>
      </div>
    </section>

    <section className={styles.enquirySection} id="franchise-enquiry" aria-labelledby="enquiry-title">
      <div className={`page-shell ${styles.enquiryGrid}`}>
        <div className={styles.enquiryIntro}>
          <p className={styles.eyebrow}>Franchise enquiries</p>
          <h2 id="enquiry-title">Where’s next?</h2>
          <p className={styles.enquiryLead}>Tell us about your experience, the area you know best and where you’d like to open.</p>
          <a className={styles.emailLink} href="mailto:info@brimburgers.com?subject=BRIM%20franchise%20enquiry">info@brimburgers.com</a>
        </div>
        <div className={styles.form}><EnquiryForm defaultType="Franchising" variant="franchise" guided /></div>
        <div className={styles.questions}>
          <h3>Before you apply</h3>
          <details><summary>What should I include?<span aria-hidden="true">+</span></summary><p>Include your contact details, a little about your business or hospitality experience, and a town or city if you have one in mind.</p></details>
          <details><summary>What about costs and requirements?<span aria-hidden="true">+</span></summary><p>Ask the team about franchise fees, fit-out costs and what you’ll need for your proposed location.</p></details>
          <details><summary>How does the form work?<span aria-hidden="true">+</span></summary><p>Enter your contact details, tell us about your plans and review your enquiry. You can go back to make changes. If your email app opens, review the draft and press send there.</p></details>
        </div>
      </div>
    </section>
  </div>;
}
