import Link from 'next/link';
import { CampaignHero } from '@/components/campaign-hero';
import { Favourites } from '@/components/favourites';
import { KitchenReels } from '@/components/kitchen-reels';
import { MenuRibbon } from '@/components/menu-ribbon';
import { HomeMeal } from '@/components/home-meal';
import { HomeBranchFinder } from '@/components/home-branch-finder';
import { HomeFranchise } from '@/components/home-franchise';
import { HomeStory } from '@/components/home-story';
import { HomeGallery } from '@/components/home-gallery';
import { HomeReviews } from '@/components/home-reviews';
import { ArrowIcon } from '@/components/icons';
import styles from './home.module.css';

const standards = [
  {
    name: 'The smash', href: '/#on-the-grill',
    copy: 'We press the beef straight onto a hot griddle for a deep crust and crisp edges.',
    icon: 'M6 40h52M11 48h42M9 33h46l-3-8H12l-3 8Zm13-8V14a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v11M16 55h32',
  },
  {
    name: 'House sauces', href: '/menu/?item=brim-burger',
    copy: 'The BRIM Burger gets both our Burger Sauce and Signature Sauce in a seeded brioche bun.',
    icon: 'M16 26c0-8 8-7 8-12h16c0 5 8 4 8 12v26c0 4-3 6-6 6H22c-3 0-6-2-6-6V26ZM26 14l4-10h4l4 10M16 27h32M16 49h32M32 32c-2 3-5 5-5 8a5 5 0 0 0 10 0c0-3-3-5-5-8Z',
  },
  {
    name: '100% halal', href: '/locations/#fully-halal',
    copy: 'Every branch serves a fully halal menu, with hand-slaughtered meat and no alcohol on site.',
    icon: 'M32 5c7 5 15 8 23 9v14c0 14-8 24-23 31C17 52 9 42 9 28V14c8-1 16-4 23-9Zm-11 26 8 8 15-17',
  },
];

function WhyBrim() {
  return <section className={styles.why} aria-labelledby="why-heading" id="why-brim">
    <div>
      <h2 id="why-heading">Why<br/> BRIM?</h2>
      {standards.map(({ name, copy, href, icon }) => <Link key={name} href={href} prefetch={false}>
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icon}/>
        </svg>
        <h3>{name} <ArrowIcon/></h3>
        <p>{copy}</p>
      </Link>)}
    </div>
  </section>;
}

export default function Home() {
  const liveReviews = process.env.NEXT_PUBLIC_BRIM_STATIC !== '1' &&
    Boolean(process.env.GOOGLE_PLACES_API_KEY?.trim() && process.env.GOOGLE_PLACES_HEMEL_ID?.trim());

  return <div className={styles.home} data-brimmy-quiet="">
    <CampaignHero/>
    <MenuRibbon/>
    <Favourites/>
    <KitchenReels/>
    <WhyBrim/>
    <HomeMeal/>
    <HomeBranchFinder/>
    <HomeReviews live={liveReviews}/>
    <HomeGallery/>
    <HomeStory/>
    <HomeFranchise/>
  </div>;
}
