import Link from 'next/link';
import { ScrollChoreography } from '@/components/scroll-choreography';
import { Star } from '@/components/icons';
import { FeaturedMenu } from '@/components/featured-menu';
import { LocationsShowcase } from '@/components/locations-showcase';
import { AnimatedHero } from '@/components/animated-hero';
import { ScrollFeast } from '@/components/scroll-feast';
import { TastePicker } from '@/components/taste-picker';
import './home-editorial.css';

export default function Home() {
  return <div className="editorial-home">
    <ScrollChoreography/>
    <AnimatedHero/>

    <FeaturedMenu/>

    <ScrollFeast/>

    <TastePicker/>

    <LocationsShowcase/>

    <section className="franchise-teaser page-shell" data-reveal><Star/><div><p className="eyebrow">Think big. Think BRIM.</p><h2 className="display">LET’S GROW<br/>SOMETHING GOOD.</h2></div><div className="franchise-teaser-copy"><p>Got an appetite for something bigger? Let’s talk about bringing BRIM to your neighbourhood.</p><Link href="/franchising/" className="button button--outline">Explore franchising</Link></div></section>
  </div>;
}
