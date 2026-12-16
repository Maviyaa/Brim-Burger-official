import Link from 'next/link';
import { CampaignHero } from '@/components/campaign-hero';
import { Favourites } from '@/components/favourites';
import { KitchenReels } from '@/components/kitchen-reels';
import { MenuRibbon } from '@/components/menu-ribbon';
import { ArrowIcon, PinIcon } from '@/components/icons';
import { OrderButton } from '@/components/order-button';
import { openLocations } from '@/data/locations';
import styles from './home.module.css';

const social = [
  ['stripes', 'A BRIM cheeseburger held up against our stripes'],
  ['fries', 'Two cups of golden seasoned fries'],
  ['feast', 'Burgers, loaded fries, onion rings and hot dogs to share'],
  ['caramel', 'A shake with whipped cream and biscuit crumbs'],
  ['sundae', 'Chocolate brownie and ice cream'],
];
const instagram = 'https://www.instagram.com/brimburgers/';

export default function Home() {
  return <div className={styles.home} data-brimmy-quiet="">
    <CampaignHero/>
    <MenuRibbon/>
    <Favourites/>

    <KitchenReels/>

    <section className={styles.find} id="find-your-brim" aria-labelledby="branch-heading">
      <div>
        <p className={styles.script}>Your local spot</p>
        <h2 id="branch-heading">Find a BRIM.</h2>
        <p>From Hemel Hempstead to Edinburgh. Pick your branch for directions, restaurant details and online orders.</p>
        <OrderButton className={styles.action}><PinIcon/> Order from a branch</OrderButton>
      </div>
      <div className={styles.branchList}>
        {openLocations.map(location => <Link key={location.id} prefetch={false} href={`/locations/?branch=${location.id}#branch-details`}>
          <span>{location.name.replace(/^Brim /, '')}</span>
          <small>{location.neighborhood}</small><ArrowIcon/>
        </Link>)}
      </div>
    </section>

    <section className={styles.social} aria-labelledby="social-heading">
      <div className={styles.socialTop}>
        <h2 id="social-heading">Caught at BRIM.</h2>
        <a href={instagram} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="23" height="23" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.5" cy="6.6" r=".45"/>
          </svg>@brimburgers <ArrowIcon/>
        </a>
      </div>
      <div className={styles.gallery}>
        {social.map(([photo, alt]) => <div key={photo}>
          <img src={`/images/campaign/${photo}.webp`} alt={alt} width="1024" height="683" loading="lazy" decoding="async"/>
        </div>)}
      </div>
    </section>

    <section className={styles.franchise} aria-labelledby="franchise-heading">
      <img src="/images/locations/store-exterior-1280.webp" alt="Illuminated BRIM storefront" width="1280" height="905" loading="lazy"/>
      <div>
        <h2 id="franchise-heading">Open your own BRIM.</h2>
        <p>Bring our burgers to your neighbourhood.</p>
        <Link href="/franchising/" className={styles.action}>Explore franchising <ArrowIcon/></Link>
      </div>
    </section>
  </div>;
}
