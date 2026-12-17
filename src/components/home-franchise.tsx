'use client';

import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { FoodImage } from './food-image';
import { ArrowIcon } from './icons';
import styles from './home-franchise.module.css';

const steps = [
  { title: 'Your details', copy: 'Tell us your name and email so we can reply. You can also leave a phone number.' },
  { title: 'Your plans', copy: 'Share your idea for a BRIM. Add a town or city and any business or hospitality experience you’d like us to know about.' },
  { title: 'Review & send', copy: 'Check your details, make any changes and send your enquiry. If you have questions about costs or requirements, include them in your message.' },
];

export function HomeFranchise() {
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = steps.length - 1;
    let next;
    switch (event.key) {
      case 'Home': next = 0; break;
      case 'End': next = last; break;
      case 'ArrowRight': next = index === last ? 0 : index + 1; break;
      case 'ArrowLeft': next = index === 0 ? last : index - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    buttons.current[next]?.focus();
  }

  return <section className={styles.section} id="open-your-own-brim" aria-labelledby="franchise-heading">
    <FoodImage className={styles.store} src="/images/locations/store-exterior.jpg" sizes="100vw"
      alt="The illuminated BRIM sign above the restaurant entrance at night" width="1400" height="989" loading="lazy" />
    <div className={styles.inner}>
      <div className={styles.intro}>
        <h2 id="franchise-heading">Open your<br />own BRIM.</h2>
        <p>Can you picture a BRIM on your high street? Tell us about your neighbourhood.</p>
        <Link className={styles.more} href="/franchising/">Explore franchising <ArrowIcon /></Link>
      </div>
      <div className={styles.guide}>
        <div className={styles.tabs} role="tablist" aria-label="Franchise enquiry steps">
          {steps.map(({ title }, index) => (
            <button key={title} type="button" id={`franchise-step-${index}`} role="tab"
              ref={node => { buttons.current[index] = node; }}
              aria-controls={`franchise-panel-${index}`} aria-selected={selected === index}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)} onKeyDown={event => navigate(event, index)}>
              <span aria-hidden="true">0{index + 1}</span>{title}
            </button>
          ))}
        </div>
        <div className={styles.detail}>
          {steps.map(({ title, copy }, index) => (
            <p key={title} id={`franchise-panel-${index}`} role="tabpanel" tabIndex={0}
              aria-labelledby={`franchise-step-${index}`} hidden={selected !== index}>{copy}</p>
          ))}
          <Link className={styles.start} href="/franchising/#contact-form">Start your enquiry <ArrowIcon /></Link>
        </div>
      </div>
    </div>
  </section>;
}
