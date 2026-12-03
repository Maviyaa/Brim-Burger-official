'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { menuCategories, menuItems, type MenuItem } from '@/data/menu';
import { FoodImage } from '@/components/food-image';
import { PinIcon, Star } from '@/components/icons';
import styles from './menu-explorer.module.css';

const browseCategories = [
  { id: 'all', name: 'Everything', description: 'From the first bite to the last sip.', image: '/images/menu/brim-burger.webp' },
  { id: 'burgers', name: 'Burgers', description: 'Smashed beef or crispy chicken. Find your favourite.', image: '/images/menu/oklahoma-onion-smash.webp' },
  ...menuCategories,
];

function matchesCategory(item: MenuItem, category: string) {
  return category === 'all' || item.categoryId === category ||
    (category === 'burgers' && ['beef-burgers', 'chicken-burgers'].includes(item.categoryId));
}

function Arrow({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={back ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ProductDetail({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const category = menuCategories.find((entry) => entry.id === item.categoryId)!;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="menu-item-title"
    onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={styles.detail} data-lenis-prevent>
      <button type="button" className={styles.closeDetail} onClick={onClose} aria-label="Close item details"><span aria-hidden="true">×</span></button>
      <div className={styles.detailImage} data-category={item.categoryId}>
        {item.badge && <span className={styles.badge}>{item.badge}</span>}
        <FoodImage src={item.image} alt={item.name} width="1200" height="675" sizes="(max-width: 700px) 100vw, 580px" />
      </div>
      <div className={styles.detailCopy}>
        <p className={styles.kicker}>{category.name}</p>
        <h2 id="menu-item-title">{item.name}</h2>
        <p className={styles.detailDescription}>{item.description || category.description}</p>
        {item.price && <p className={styles.detailPrice}>{item.price}</p>}
        <Link href="/locations/" className={styles.darkButton}><PinIcon /> Find your BRIM</Link>
        <p className={styles.detailNote}>For prices, availability and allergen information, speak to your local BRIM before ordering.</p>
      </div>
    </div>
  </dialog>;
}

export function MenuExplorer() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const categoryRail = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [railEdges, setRailEdges] = useState({ start: true, end: false });

  useEffect(() => {
    function syncCategory() {
      const requested = new URLSearchParams(window.location.search).get('category');
      setCategory(browseCategories.some((item) => item.id === requested) ? requested! : 'all');
    }
    syncCategory();
    window.addEventListener('popstate', syncCategory);
    return () => window.removeEventListener('popstate', syncCategory);
  }, []);

  useEffect(() => {
    const rail = categoryRail.current;
    if (!rail) return;
    function updateEdges() {
      if (rail) setRailEdges({ start: rail.scrollLeft <= 2, end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2 });
    }
    updateEdges();
    rail.addEventListener('scroll', updateEdges, { passive: true });
    window.addEventListener('resize', updateEdges);
    return () => { rail.removeEventListener('scroll', updateEdges); window.removeEventListener('resize', updateEdges); };
  }, []);

  useEffect(() => {
    const rail = categoryRail.current;
    const active = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !active) return;
    const left = active.offsetLeft;
    if (left < rail.scrollLeft || left + active.offsetWidth > rail.scrollLeft + rail.clientWidth) {
      rail.scrollTo?.({ left: left - (rail.clientWidth - active.offsetWidth) / 2, behavior: 'instant' });
    }
  }, [category]);

  function chooseCategory(next: string) {
    setCategory(next);
    const url = new URL(window.location.href);
    if (next === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', next);
    if (url.href !== window.location.href) window.history.pushState(window.history.state, '', url);
  }

  function scrollCategories(direction: number) {
    categoryRail.current?.scrollBy({ left: direction * categoryRail.current.clientWidth * .65,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  const visibleItems = useMemo(() => menuItems.filter((item) => {
    const categoryName = menuCategories.find((entry) => entry.id === item.categoryId)?.name || '';
    const phrase = `${item.name} ${item.description} ${categoryName}`.toLowerCase();
    return matchesCategory(item, category) && search.trim().toLowerCase().split(/\s+/).every((word) => phrase.includes(word));
  }), [category, search]);
  const selectedCategory = browseCategories.find((item) => item.id === category)!;

  return <div className={styles.page}>
    <section className={`${styles.shell} ${styles.heroWrap}`} aria-labelledby="menu-title">
      <div className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.heroEyebrow}><span /> The BRIM menu</p>
          <h1 id="menu-title">BIG ON<br /><span>FLAVOUR.</span></h1>
          <p className={styles.heroDescription}>Smashed. Stacked. Seriously satisfying.<br />Whatever you’re craving, make it a BRIM.</p>
          <a href="#menu-browse" className={styles.goldButton}>Find your flavour <Arrow /></a>
          <p className={styles.heroFootnote}>Burgers. Sides. Shakes. Good times.</p>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.heroOrbit} aria-hidden="true" />
          <span className={styles.heroBackdrop} aria-hidden="true">BRIM.</span>
          <img className={styles.heroBurger} src="/images/motion/burger-900.webp"
            srcSet="/images/motion/burger-480.webp 480w, /images/motion/burger-900.webp 900w"
            sizes="(max-width: 700px) 85vw, (max-width: 1440px) 48vw, 670px"
            width="854" height="615" alt="The BRIM Burger with double cheese, smashed beef and signature sauce" fetchPriority="high" />
          <div className={styles.heroStamp} aria-hidden="true"><Star /><span>BIG BITE.<br />BIG MOOD.</span></div>
          <div className={styles.heroCaption}><span>THE ONE THAT STARTED IT.</span><strong>The BRIM Burger</strong></div>
        </div>
      </div>
    </section>

    <section id="menu-browse" className={`${styles.shell} ${styles.browse}`} aria-label="Explore the menu">
      <div className={styles.categoryHeader}>
        <div><p className={styles.kicker}>Follow your cravings</p><h2>WHAT’S YOUR MOOD?</h2></div>
        <div className={styles.railArrows}>
          <button type="button" aria-label="Previous menu categories" disabled={railEdges.start} onClick={() => scrollCategories(-1)}><Arrow back /></button>
          <button type="button" aria-label="More menu categories" disabled={railEdges.end} onClick={() => scrollCategories(1)}><Arrow /></button>
        </div>
      </div>
      <div ref={categoryRail} className={styles.categoryRail} role="group" aria-label="Menu categories">
        {browseCategories.map((item) => <button type="button" key={item.id} className={styles.categoryButton}
          aria-label={item.name} aria-pressed={category === item.id} onClick={() => chooseCategory(item.id)}>
          <span className={styles.categoryImage}>
            <FoodImage src={item.image} alt="" width="1200" height="675" sizes="150px" loading="lazy" />
            <span className={styles.categoryNumber} aria-hidden="true">{menuItems.filter((product) => matchesCategory(product, item.id)).length}</span>
          </span>
          <span>{item.name}</span>
        </button>)}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.search}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          <label className={styles.srOnly} htmlFor="menu-search">Search the menu</label>
          <input ref={searchInput} id="menu-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search burgers, shakes, ingredients…" autoComplete="off" />
          {search && <button type="button" aria-label="Clear search" onClick={() => { setSearch(''); searchInput.current?.focus(); }}>×</button>}
        </div>
        <div className={styles.selectWrap}>
          <label className={styles.srOnly} htmlFor="menu-category">Choose a menu category</label>
          <select id="menu-category" value={category} onChange={(event) => chooseCategory(event.target.value)}>
            {browseCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>

      <div className={styles.resultsHeading}>
        <div><p className={styles.kicker}>Made for your appetite</p><h2>{category === 'all' ? 'THE WHOLE GOOD THING.' : selectedCategory.name}</h2><p>{selectedCategory.description}</p></div>
        <span className={styles.resultCount} role="status">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span>
      </div>

      {visibleItems.length ? <div className={styles.productGrid}>
        {visibleItems.map((item, index) => {
          const itemCategory = menuCategories.find((entry) => entry.id === item.categoryId)!;
          return <article className={styles.productCard} key={item.id}>
            <div className={styles.productImage} data-category={item.categoryId}>
              <FoodImage src={item.image} alt="" width="1200" height="675"
                sizes="(max-width: 560px) 110vw, (max-width: 1000px) 56vw, (max-width: 1500px) 38vw, 510px"
                loading={index < 3 ? 'eager' : 'lazy'} />
              {item.badge && <span className={styles.badge}>{item.badge}</span>}
            </div>
            <div className={styles.productCopy}>
              <p className={styles.productCategory} data-menu-category>{itemCategory.name}</p>
              <h3>{item.name}</h3>
              <p className={styles.productDescription}>{item.description || itemCategory.description}</p>
              {item.price && <p className={styles.productPrice}>{item.price}</p>}
              <button type="button" className={styles.viewItem} aria-label={`Take a closer look at ${item.name}`} onClick={() => setSelectedItem(item)}>
                Take a closer look <span aria-hidden="true">+</span>
              </button>
            </div>
          </article>;
        })}
      </div> : <div className={styles.empty}>
        <Star /><h3>No bites found.</h3><p>Try another ingredient or explore the full menu.</p>
        <button type="button" className={styles.darkButton} onClick={() => { setSearch(''); chooseCategory('all'); searchInput.current?.focus(); }}>Show everything <Arrow /></button>
      </div>}

      <aside className={styles.allergenNote}><strong>A little food for thought.</strong><p>Have an allergy or dietary requirement? Please speak to the restaurant team before ordering. Availability and ingredients may vary by location.</p></aside>
    </section>

    <section className={`${styles.shell} ${styles.visitWrap}`} aria-labelledby="menu-visit-title">
      <div className={styles.visit}>
        <div><p className={styles.kicker}>Found your favourite?</p><h2 id="menu-visit-title">NEXT STOP.<br />YOUR LOCAL BRIM.</h2></div>
        <div className={styles.visitAction}><p>Good food’s closer than you think.<br />Find your spot. Bring your appetite.</p><Link href="/locations/" className={styles.darkButton}><PinIcon /> Find your BRIM</Link></div>
        <Star className={styles.visitStar} />
      </div>
    </section>
    {selectedItem && <ProductDetail item={selectedItem} onClose={() => setSelectedItem(null)} />}
  </div>;
}
