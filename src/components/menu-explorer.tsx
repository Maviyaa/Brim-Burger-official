'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { menuCategories, menuItems, type MenuItem } from '@/data/menu';
import { FoodImage } from './food-image';
import { PinIcon, Star } from './icons';
import { OrderButton } from './order-button';
import styles from './menu-explorer.module.css';

const browseCategories = [
  { id: 'all', name: 'Everything', image: '' },
  { id: 'burgers', name: 'Burgers', image: '/images/menu/oklahoma-onion-smash.webp' },
  ...menuCategories,
];

const shortNames: Record<string, string> = {
  'wings-tenders': 'Wings & tenders',
  'brim-fries': 'Fries',
  'brim-tots': 'Tots',
  'brim-sides': 'Sides',
  'shakes-desserts': 'Shakes & desserts',
  'coolers-drinks': 'Cold drinks',
};

function matchesCategory(item: MenuItem, category: string) {
  return category === 'all' || item.categoryId === category ||
    (category === 'burgers' && ['beef-burgers', 'chicken-burgers'].includes(item.categoryId));
}

function normalise(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function Arrow({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d={back ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'} strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function AllergenGuide() {
  return <a className={styles.allergenLink} href="https://brimburgers.com/wp-content/uploads/2023/02/BRIM-Allergen-Menu.pdf" target="_blank" rel="noopener noreferrer">
    Allergen guide (PDF)<span className={styles.srOnly}> (opens in a new tab)</span>
  </a>;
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
    onClose={(event) => { if (event.target === event.currentTarget && !event.currentTarget.open) onClose(); }}
    onCancel={(event) => { if (event.target === event.currentTarget) { event.preventDefault(); onClose(); } }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <button type="button" className={styles.closeDetail} onClick={onClose} aria-label="Close item details">×</button>
    <div className={styles.detail} data-lenis-prevent>
      <div className={styles.detailImage} data-category={item.categoryId}>
        {item.badge && <span className={styles.badge}>{item.badge}</span>}
        <FoodImage src={item.image} alt={item.name} width="1200" height="675" sizes="(max-width: 700px) 100vw, 580px" />
      </div>
      <div className={styles.detailCopy}>
        <p className={styles.kicker}>{category.name}</p>
        <h2 id="menu-item-title">{item.name}</h2>
        <p className={styles.detailDescription}>{item.description || category.description}</p>
        {item.price && <p className={styles.price}>{item.price}</p>}
        <div className={styles.actions}>
          <OrderButton className={styles.orderButton}>Order now <Arrow /></OrderButton>
          <Link href="/locations/" className={styles.locationLink}><PinIcon /> Find your BRIM</Link>
        </div>
        <p className={styles.detailNote}>Check prices, availability and allergens with your local BRIM before ordering. <AllergenGuide /></p>
      </div>
    </div>
  </dialog>;
}

export function MenuExplorer() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const browseRef = useRef<HTMLElement>(null);
  const categoryRail = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [railEdges, setRailEdges] = useState({ start: true, end: false });

  useEffect(() => {
    function syncMenu() {
      const params = new URLSearchParams(window.location.search);
      const requested = params.get('category');
      const item = menuItems.find(entry => entry.id === params.get('item')) ?? null;
      const filter = browseCategories.find(entry => entry.id === requested)?.id;
      setCategory(filter && (!item || matchesCategory(item, filter)) ? filter : item?.categoryId ?? 'all');
      setSelectedItem(item);
    }
    syncMenu();
    window.addEventListener('popstate', syncMenu);
    return () => window.removeEventListener('popstate', syncMenu);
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
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateEdges);
    observer?.observe(rail);
    return () => {
      rail.removeEventListener('scroll', updateEdges);
      window.removeEventListener('resize', updateEdges);
      observer?.disconnect();
    };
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

  function revealResults() {
    const browse = browseRef.current;
    if (browse && browse.getBoundingClientRect().top < 0) {
      browse.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    }
  }

  function changeSearch(value: string) {
    setSearch(value);
    revealResults();
  }

  function chooseCategory(next: string) {
    setCategory(next);
    const url = new URL(window.location.href);
    url.searchParams.delete('item');
    if (next === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', next);
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    revealResults();
  }

  function showItem(item: MenuItem) {
    const url = new URL(window.location.href);
    url.searchParams.set('item', item.id);
    window.history.pushState({ brimMenuItem: item.id }, '', url);
    setSelectedItem(item);
  }

  function closeItem() {
    setSelectedItem(null);
    // A card opened here has a menu entry directly behind it. A shared item
    // link might have arrived from anywhere, so its close button stays here.
    if (window.history.state?.brimMenuItem === selectedItem?.id && selectedItem) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('item');
    if (category === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', category);
    window.history.replaceState(null, '', url);
  }

  function scrollCategories(direction: number) {
    categoryRail.current?.scrollBy({ left: direction * categoryRail.current.clientWidth * .65,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  const visibleItems = useMemo(() => {
    const words = normalise(search.trim()).split(/\s+/);
    return menuItems.filter((item) => {
      if (!matchesCategory(item, category)) return false;
      const categoryName = menuCategories.find((entry) => entry.id === item.categoryId)?.name ?? '';
      const phrase = normalise([item.name, item.description, categoryName].join(' '));
      return words.every((word) => phrase.includes(word));
    });
  }, [category, search]);
  const selectedCategory = browseCategories.find((item) => item.id === category)!;

  return <div className={styles.page}>
    <header className={styles.hero}>
      <FoodImage src="/images/hero/oklahoma.webp" alt="" width="1672" height="941"
        className={styles.heroImage} fetchPriority="high" sizes="(max-width: 680px) 100vw, (min-width: 1640px) 1050px, 65vw" />
      <div className={styles.shell}>
        <h1>The <span>menu.</span></h1>
      </div>
    </header>

    <section id="menu-browse" ref={browseRef} className={styles.shell} aria-label="Explore the menu">
      <div className={styles.categoryBar}>
        <button type="button" className={styles.railArrow} aria-label="Previous menu categories" disabled={railEdges.start} onClick={() => scrollCategories(-1)}><Arrow back /></button>
        <div ref={categoryRail} className={styles.categoryRail} role="group" aria-label="Menu categories">
          {browseCategories.map(item => <button type="button" key={item.id} className={styles.categoryButton}
            aria-label={item.name} aria-pressed={category === item.id} onClick={() => chooseCategory(item.id)}>
            <span className={styles.categoryImage}>
              {item.image ? <FoodImage src={item.image} alt="" width="120" height="68" sizes="105px" /> : <Star />}
            </span>
            <span>{shortNames[item.id] ?? item.name}</span>
          </button>)}
        </div>
        <button type="button" className={styles.railArrow} aria-label="More menu categories" disabled={railEdges.end} onClick={() => scrollCategories(1)}><Arrow /></button>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.resultsHeading}>
          <h2>{search.trim() ? 'Search results' : category === 'all' ? 'All food & drink' : selectedCategory.name}</h2>
          <span role="status">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span>
        </div>
        <div className={styles.search}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" strokeLinecap="round" /></svg>
          <label className={styles.srOnly} htmlFor="menu-search">Search the menu</label>
          <input ref={searchInput} id="menu-search" type="search" value={search} onChange={(event) => changeSearch(event.target.value)} placeholder="Search the menu" autoComplete="off" />
          {search && <button type="button" aria-label="Clear search" onClick={() => { changeSearch(''); searchInput.current?.focus(); }}>×</button>}
        </div>
        <div className={styles.selectWrap}>
          <label className={styles.srOnly} htmlFor="menu-category">Choose a menu category</label>
          <select id="menu-category" value={category} onChange={(event) => chooseCategory(event.target.value)}>
            {browseCategories.map((item) => <option key={item.id} value={item.id}>{shortNames[item.id] ?? item.name}</option>)}
          </select>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>

      {visibleItems.length ? <div className={styles.productGrid}>
        {visibleItems.map((item, index) => {
          const itemCategory = menuCategories.find((entry) => entry.id === item.categoryId)!;
          return <article className={styles.productCard} key={item.id}>
            <div className={styles.productImage} data-category={item.categoryId}>
              <FoodImage src={item.image} alt="" width="1200" height="675"
                sizes="(max-width: 580px) 100vw, (max-width: 970px) 56vw, (max-width: 1500px) 37vw, 550px"
                loading={index < 3 ? 'eager' : 'lazy'} />
              {item.badge && <span className={styles.badge}>{item.badge}</span>}
            </div>
            <div className={styles.productCopy}>
              <p className={styles.kicker} data-menu-category>{itemCategory.name}</p>
              <h3>{item.name}</h3>
              <p className={styles.productDescription}>{item.description || itemCategory.description}</p>
              {item.price && <p className={styles.price}>{item.price}</p>}
              <button type="button" className={styles.viewItem} aria-label={`Take a closer look at ${item.name}`} aria-haspopup="dialog" onClick={() => showItem(item)}>
                <span aria-hidden="true">+</span>
              </button>
            </div>
          </article>;
        })}
      </div> : <div className={styles.empty}>
        <Star /><h3>No bites found.</h3><p>Try another ingredient or explore the full menu.</p>
        <button type="button" className={styles.darkButton} onClick={() => { setSearch(''); chooseCategory('all'); searchInput.current?.focus(); }}>Show everything <Arrow /></button>
      </div>}

      <aside className={styles.allergenNote}>
        <strong>Food allergies</strong>
        <p>Speak to our team before ordering if you have an allergy or a dietary requirement. Ingredients and availability may vary by restaurant.</p>
        <AllergenGuide />
      </aside>
    </section>

    <section className={styles.visit} aria-labelledby="menu-visit-title">
      <div className={styles.shell}>
        <h2 id="menu-visit-title">Found your favourite?</h2>
        <div className={styles.actions}>
          <OrderButton className={styles.darkButton}>Order now <Arrow /></OrderButton>
          <Link href="/locations/" className={styles.locationLink}><PinIcon /> Find your BRIM</Link>
        </div>
      </div>
    </section>
    {selectedItem && <ProductDetail item={selectedItem} onClose={closeItem} />}
  </div>;
}
