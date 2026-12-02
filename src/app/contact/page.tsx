import type { Metadata } from 'next';
import Link from 'next/link';
import { EnquiryForm } from '@/components/enquiry-form';
import '@/components/interior.css';

export const metadata: Metadata = {
  title: 'Say Hello',
  description: 'Have a question or something to share? Get in touch with the BRIM team, find your local restaurant or ask about franchising.',
};

export default function ContactPage() {
  return <>
    <section className="interior-heading page-shell"><div><p className="eyebrow">We’re all ears</p><h1 className="interior-display">LET’S<br />TALK.</h1></div><p className="interior-lead">A question, a big idea, or a little feedback. There’s always room for a conversation.</p></section>
    <section className="enquiry-layout page-shell">
      <aside className="contact-details"><div className="contact-detail-group"><p className="eyebrow">Drop us a line</p><a className="contact-email" href="mailto:info@brimburgers.com">info@brimburgers.com</a></div><div className="contact-detail-group"><p className="eyebrow">Head office</p><address>1c Amberside, Wood Lane<br />Hemel Hempstead, Hertfordshire<br />HP2 4TP, United Kingdom</address><p>Monday–Friday<br />9:00am–5:00pm</p></div><div className="contact-detail-group"><p className="eyebrow">A question about a restaurant?</p><p>Your local team can help with opening times, your visit and menu availability.</p><Link className="underlined-link" href="/locations/">Find your restaurant</Link></div><div className="contact-detail-group"><p className="eyebrow">Think bigger</p><Link className="underlined-link" href="/franchising/">Explore franchising</Link></div></aside>
      <EnquiryForm />
    </section>
  </>;
}
