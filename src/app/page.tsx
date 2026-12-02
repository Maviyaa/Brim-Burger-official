import Link from 'next/link';
import { FoodImage } from '@/components/food-image';
import { Star, PinIcon } from '@/components/icons';
import { menuItems, menuCategories } from '@/data/menu';
import { openLocations } from '@/data/locations';
import { AnimatedHero } from '@/components/animated-hero';

const picks = ['oklahoma-onion-smash','the-chicken-run','brim-maniac'];
export default function Home() {
  return <>
    <AnimatedHero/>

    <section id="on-the-menu" className="menu-preview section-space page-shell">
      <div className="section-heading"><div><p className="eyebrow">Meet your next craving</p><h2 className="display">LOVE AT<br/>FIRST BITE.</h2></div><div className="section-intro"><p>Smashed beef. Golden chicken. All the good stuff, stacked between two buns.</p><Link href="/menu/" className="text-link">Discover the full menu <span>+</span></Link></div></div>
      <div className="featured-grid">{picks.map((id, index) => {const item=menuItems.find(i=>i.id===id)!; return <Link href={`/menu/?category=${item.categoryId}`} className="featured-card" key={id}><div className="featured-photo"><span className="food-label">{['The onion obsession','For the crunch lovers','Go all in'][index]}</span><FoodImage src={item.image} alt={item.name} width="1200" height="675" loading="lazy" sizes="(max-width: 640px) 90vw, (max-width: 1000px) 45vw, 30vw"/><span className="food-plus" aria-hidden="true">+</span></div><div className="featured-caption"><h3>{item.name}</h3><p>{['Onions smashed into beef. Cheese. Our signature finish.','Golden breaded chicken, Monterey Jack and Signature Sauce.','20oz of patties. Five cheese layers. One big appetite.'][index]}</p></div></Link>})}</div>
      <div className="menu-footnote"><span>A little indecisive? That’s what the full menu is for.</span><Link href="/menu/" className="button button--outline">Find your favourite</Link></div>
    </section>

    <section className="manifesto" id="brim-way" aria-labelledby="manifesto-title">
      <div className="manifesto-copy"><p className="eyebrow">Big burgers. Bigger personality.</p><h2 id="manifesto-title" className="display">LESS TALK.<br/>MORE<br/><span>SMASH.</span></h2><div className="manifesto-bottom"><Star/><p>We’re here for the first bite, the extra dip and the “one more fry”. Proper burgers and the people you share them with. That’s the BRIM way.</p></div></div>
      <div className="manifesto-photo"><FoodImage src="/images/hero/meal.webp" alt="BRIM burger, fries and a cold drink, served together" width="1672" height="941" loading="lazy" sizes="(max-width: 760px) 100vw, 55vw"/><span className="photo-tag">BRING YOUR APPETITE.</span></div>
    </section>

    <section className="category-section section-space page-shell"><div className="section-heading"><div><p className="eyebrow">Make a meal of it</p><h2 className="display">GOOD COMPANY<br/>FOR YOUR BURGER.</h2></div><Link className="button button--outline" href="/menu/">Explore everything</Link></div><div className="category-grid">{[
      {id:'brim-fries',label:'Loaded with flavour',name:'BRIM FRIES'},
      {id:'wings-tenders',label:'A little on the side',name:'WINGS & TENDERS'},
      {id:'shakes-desserts',label:'Finish on a sweet note',name:'SHAKES & DESSERTS'},
    ].map(({id,label,name})=>{const category=menuCategories.find(c=>c.id===id)!;return <Link href={`/menu/?category=${category.id}`} className="category-card" key={id}><div className="category-photo"><FoodImage src={category.image} alt={category.name} width="1200" height="675" loading="lazy" sizes="(max-width:640px) 90vw, 30vw"/></div><div className="category-copy"><p>{label}</p><h3 className="display">{name}</h3><span aria-hidden="true">+</span></div></Link>})}</div></section>

    <section className="locations-teaser"><div className="page-shell locations-teaser-inner"><div className="locations-intro"><p className="eyebrow">Your next good food decision</p><h2 className="display">SAME BRIM.<br/>YOUR LOCAL.</h2><p>From London to Edinburgh. Find your nearest BRIM and make yourself at home.</p><Link href="/locations/" className="button"><PinIcon/>Find a BRIM</Link><div className="locations-image"><FoodImage src="/images/locations/store-dining.jpg" alt="Inside a BRIM restaurant" width="1200" height="800" loading="lazy" sizes="(max-width:760px) 90vw, 35vw"/></div></div><div className="city-list">{openLocations.map(l=><Link href={`/locations/?branch=${l.id}`} className="city-row" key={l.id}><div><h3>{l.name.replace('Brim ','')}</h3><p>{l.neighborhood}</p></div><span className="city-pin"><PinIcon/></span></Link>)}<p className="city-note">A familiar name. A new favourite spot.</p></div></div></section>

    <section className="franchise-teaser page-shell"><Star/><div><p className="eyebrow">Think big. Think BRIM.</p><h2 className="display">LET’S GROW<br/>SOMETHING GOOD.</h2></div><div className="franchise-teaser-copy"><p>Got an appetite for something bigger? Let’s talk about bringing BRIM to your neighbourhood.</p><Link href="/franchising/" className="button button--outline">Explore franchising</Link></div></section>
  </>;
}
