'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { menuCategories, menuItems } from '@/data/menu';
import { FoodImage } from '@/components/food-image';
import './interior.css';

export function MenuExplorer() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('category');
    if (requested && menuCategories.some((item) => item.id === requested)) setCategory(requested);
  }, []);

  const visibleItems = useMemo(() => menuItems.filter((item) => {
    const matchesCategory = category === 'all' || item.categoryId === category;
    const phrase = `${item.name} ${item.description}`.toLowerCase();
    return matchesCategory && phrase.includes(search.trim().toLowerCase());
  }), [category, search]);
  const selectedCategory = menuCategories.find((item) => item.id === category);

  return (
    <>
      <section className="menu-intro page-shell">
        <div className="menu-intro-copy">
          <p className="eyebrow">The BRIM menu</p>
          <h1 className="interior-display">BIG ON<br />FLAVOUR.</h1>
          <p className="interior-lead">Smashed. Stacked. Seriously satisfying.<br />Find your next favourite.</p>
        </div>
        <div className="menu-intro-image">
          <FoodImage src="/images/hero/meal.webp" alt="A BRIM burger, seasoned fries and a cold drink" width="1672" height="941" sizes="(max-width: 560px) calc(100vw - 40px), (max-width: 1500px) 44vw, 620px" fetchPriority="high" />
          <span className="menu-image-caption">COME HUNGRY.</span>
        </div>
      </section>

      <section className="menu-browse" aria-label="Explore the menu">
        <div className="menu-controls">
          <div className="page-shell menu-controls-inner">
            <div className="menu-category-list" role="group" aria-label="Menu categories">
              <button type="button" className={`category-tab${category === 'all' ? ' active' : ''}`} aria-pressed={category === 'all'} onClick={() => setCategory('all')}>Everything <span>{menuItems.length}</span></button>
              {menuCategories.map((item) => (
                <button key={item.id} type="button" className={`category-tab${category === item.id ? ' active' : ''}`} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.name}</button>
              ))}
            </div>
            <div className="menu-search">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
              <label className="visually-hidden" htmlFor="menu-search">Search the menu</label>
              <input id="menu-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find your favourite" autoComplete="off" />
            </div>
          </div>
        </div>

        <div className="page-shell menu-results">
          <div className="menu-results-heading">
            <div><h2>{selectedCategory?.name || 'The whole good thing.'}</h2><p>{selectedCategory?.description || 'From the first bite to the last sip.'}</p></div>
            <span className="result-count" aria-live="polite">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span>
          </div>
          {visibleItems.length ? <div className="product-grid">
            {visibleItems.map((item, index) => (
              <article className="product-card" key={item.id}>
                <div className="product-image-wrap">
                  <FoodImage src={item.image} alt={item.name} width="720" height="720" sizes="(max-width: 420px) calc(100vw - 40px), (max-width: 800px) 45vw, (max-width: 1500px) 30vw, 430px" loading={index < 3 ? 'eager' : 'lazy'} />
                  {item.badge && <span className="product-badge">{item.badge}</span>}
                </div>
                <div className="product-copy">
                  <p className="product-category">{menuCategories.find((entry) => entry.id === item.categoryId)?.name}</p>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  {item.price && <p className="product-price">{item.price}</p>}
                </div>
              </article>
            ))}
          </div> : <div className="menu-empty">
            <h3>No bites found.</h3>
            <p>Try a different search or explore the full menu.</p>
            <button type="button" className="button" onClick={() => { setSearch(''); setCategory('all'); }}>Show everything</button>
          </div>}
          <aside className="menu-allergen-note"><strong>A little food for thought.</strong><p>Have an allergy or dietary requirement? Please speak to the restaurant team before ordering. Availability and ingredients may vary by location.</p></aside>
        </div>
      </section>
      <section className="interior-bottom-cta page-shell"><div><p className="eyebrow">Made your mind up?</p><h2>YOUR TABLE<br />IS WAITING.</h2></div><Link href="/locations/" className="button">Find your BRIM</Link></section>
    </>
  );
}
