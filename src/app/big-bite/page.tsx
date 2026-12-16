import Link from 'next/link';
import { SmoothScroll } from '@/components/smooth-scroll';
import { ScrollChoreography } from '@/components/scroll-choreography';
import { Star } from '@/components/icons';
import { FeaturedMenu } from '@/components/featured-menu';
import { HomeLocations } from '@/components/home-locations';
import { AnimatedHero } from '@/components/animated-hero';
import { BiteBreak, FinishActions } from '@/components/bite-break';
import { BurgerLayer } from '@/components/burger-layer';
import { Home3D } from '@/components/home-3d';
import { TastePicker } from '@/components/taste-picker';
import '../home-editorial.css';

export const metadata = {
  title: 'The Big Bite',
  description: 'Pick a burger or a shake, then scroll to build it and finish every bite.',
};

export default function BigBite() {
  return <div className="editorial-home">
    <SmoothScroll/>
    <ScrollChoreography/>
    <Home3D/>
    {/* Built like a burger, top bun to bottom bun. The hero burger travels the whole
        stack: it lands in each bite break and rides in the side lane of each section. */}
    <BurgerLayer name="bun"><AnimatedHero/></BurgerLayer>

    <BurgerLayer name="cheese">
      <BiteBreak side="right" tone="paper"
        burger={{ title: ['FIRST', 'BITE.'], line: 'Bun, sauce, cheese. It all goes at once.', sticker: 'BITE 1 / 7' }}
        shake={{ title: ['CREAM', 'FIRST.'], line: 'The whipped top goes before the straw does.', sticker: 'SIP 1 / 7' }}/>
    </BurgerLayer>

    <BurgerLayer name="patty" lane="left"><FeaturedMenu/></BurgerLayer>

    <BurgerLayer name="pickle">
      <BiteBreak side="right" tone="paper"
        burger={{ title: ['KEEP', 'GOING.'], line: 'Four smashed patties, quad cheese, no slowing down.', sticker: 'BITE 3 / 7' }}
        shake={{ title: ['KEEP', 'SIPPING.'], line: 'Three quarters, then half. Steady now.', sticker: 'SIP 3 / 7' }}/>
    </BurgerLayer>

    <BurgerLayer name="lettuce" lane="left"><TastePicker/></BurgerLayer>

    <BurgerLayer name="tomato">
      <BiteBreak side="center" tone="paper"
        burger={{ title: ['HALF', 'GONE.'], line: 'Don’t stop now. The best bite is the next one.', sticker: 'BITE 5 / 7' }}
        shake={{ title: ['HALF A', 'SHAKE.'], line: 'The level’s dropping and the cookie bits are winning.', sticker: 'SIP 5 / 7' }}/>
    </BurgerLayer>

    <BurgerLayer name="sauce" lane="right"><HomeLocations/></BurgerLayer>

    <BurgerLayer name="cheese">
      <BiteBreak side="left" tone="paper"
        burger={{ title: ['LAST', 'LAP.'], line: 'One more bite and it’s crumbs.', sticker: 'BITE 6 / 7' }}
        shake={{ title: ['LAST', 'DROPS.'], line: 'Tip it back. Nearly empty.', sticker: 'SIP 6 / 7' }}/>
    </BurgerLayer>

    <BurgerLayer name="mayo" lane="right">
      <div className="franchise-wrap">
        <section className="franchise-band page-shell" aria-labelledby="franchise-teaser-title" data-reveal data-tilt="">
          <div className="franchise-band-photo">
            <img src="/images/locations/store-exterior-1280.webp" srcSet="/images/locations/store-exterior-640.webp 640w, /images/locations/store-exterior-1280.webp 1280w"
              sizes="(max-width: 820px) 100vw, 46vw" alt="A BRIM restaurant from the street" width="1280" height="905" loading="lazy" decoding="async"/>
          </div>
          <div className="franchise-band-copy">
            <p className="franchise-band-kicker"><Star/>Think big. Think BRIM.</p>
            <h2 id="franchise-teaser-title" className="display">LET’S GROW<br/>SOMETHING GOOD.</h2>
            <p>Got an appetite for something bigger? Let’s talk about bringing BRIM to your neighbourhood.</p>
            <div className="franchise-band-actions">
              <Link href="/franchising/" className="button button--light">Explore franchising</Link>
              <Link href="/franchising/#franchise-enquiry" className="franchise-band-link">Make an enquiry</Link>
            </div>
          </div>
        </section>
      </div>
    </BurgerLayer>

    <BurgerLayer name="bun-base" height={72}>
      <BiteBreak side="center" tone="paper"
        burger={{ title: ['ALL', 'GONE.'], line: 'Still hungry? Round two starts on the menu.', sticker: 'BITE 7 / 7' }}
        shake={{ title: ['EVERY LAST', 'DROP.'], line: 'Still thirsty? Round two starts on the menu.', sticker: 'EMPTY' }}>
        <FinishActions/>
      </BiteBreak>
    </BurgerLayer>
  </div>;
}
