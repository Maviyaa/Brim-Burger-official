import type { Metadata } from 'next';
import { EnquiryForm } from '@/components/enquiry-form';
import { FoodImage } from '@/components/food-image';
import '@/components/interior.css';

export const metadata: Metadata = {
  title: 'Grow With BRIM',
  description: 'Interested in bringing BRIM to your community? Start a conversation with our team about franchise opportunities.',
};

export default function FranchisingPage() {
  return <>
    <section className="franchise-hero"><FoodImage src="/images/locations/store-flagship.jpg" alt="The distinctive black-and-white BRIM restaurant" width="1400" height="1000" sizes="100vw" fetchPriority="high" /><div className="franchise-hero-copy page-shell"><p className="eyebrow">Franchising</p><h1 className="interior-display">BIG BURGERS.<br />BIGGER<br />POSSIBILITIES.</h1><a className="button button--light" href="#franchise-enquiry">Let’s talk BRIM</a></div></section>
    <section className="franchise-story page-shell"><p className="eyebrow">Bring BRIM to your community</p><div><h2>A BIG APPETITE<br />FOR WHAT’S NEXT.</h2><p>A recognisable brand. A menu made for burger lovers. A place people can come together over something seriously good.</p><p>If you share our enthusiasm for food and hospitality, we’d love to hear your ideas for a BRIM restaurant. Tell us a little about yourself and where you have in mind.</p></div></section>
    <section className="enquiry-layout franchise-enquiry page-shell" id="franchise-enquiry"><div className="franchise-form-intro"><p className="eyebrow">Start the conversation</p><h2>YOUR NEXT<br />CHAPTER?</h2><p>Share your experience, your proposed location and what brings you to BRIM. Our team can discuss the opportunity with you.</p><a className="underlined-link" href="mailto:info@brimburgers.com?subject=BRIM%20franchise%20enquiry">info@brimburgers.com</a></div><EnquiryForm defaultType="Franchising" /></section>
  </>;
}
