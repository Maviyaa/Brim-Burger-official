'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { locations } from '@/data/locations';
import { FoodImage } from '@/components/food-image';
import './interior.css';

export function LocationExplorer() {
  const [selectedId, setSelectedId] = useState(locations[0].id);
  const selected = locations.find((location) => location.id === selectedId) || locations[0];

  useEffect(() => {
    function syncSelectedBranch() {
      const requested = new URLSearchParams(window.location.search).get('branch');
      if (requested && locations.some((location) => location.id === requested)) setSelectedId(requested);
    }
    syncSelectedBranch();
    window.addEventListener('popstate', syncSelectedBranch);
    return () => window.removeEventListener('popstate', syncSelectedBranch);
  }, []);

  function selectBranch(id: string) {
    setSelectedId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('branch', id);
    window.history.replaceState(window.history.state, '', url);
  }

  return (
    <>
      <section className="interior-heading page-shell locations-heading"><div><p className="eyebrow">Good food. Somewhere near you.</p><h1 className="interior-display">FIND YOUR<br />BRIM.</h1></div><p className="interior-lead">Your next great burger is closer than you think. Find a spot, bring your people, make yourself at home.</p></section>
      <section className="locations-browser page-shell" aria-label="Our restaurants">
        <div className="location-selector">
          <p className="location-selector-label">Our locations</p>
          <div className="location-options" role="group" aria-label="Choose a restaurant">
            {locations.map((location) => <button type="button" key={location.id} onClick={() => selectBranch(location.id)} aria-pressed={selected.id === location.id} className={`location-option${selected.id === location.id ? ' selected' : ''}`}><span>{location.name.replace(/^Brim /, '')}<small>{location.neighborhood}</small></span>{location.status === 'coming-soon' ? <span className="coming-soon-label">Coming soon</span> : <span className="location-option-symbol" aria-hidden="true">{selected.id === location.id ? '−' : '+'}</span>}</button>)}
          </div>
        </div>
        <article className="location-feature" aria-live="polite" aria-atomic="true">
          <div className="location-feature-image"><FoodImage src={selected.image} alt="BRIM restaurant atmosphere" width="1200" height="850" sizes="(max-width: 800px) calc(100vw - 40px), (max-width: 1500px) 60vw, 940px" /><div className="location-image-label"><span>{selected.status === 'coming-soon' ? 'Coming soon' : 'Come on in'}</span><h2>{selected.name.replace(/^Brim /, '')}</h2></div></div>
          <div className="location-feature-info">
            <div><p className="eyebrow">Find us</p><address>{selected.address}</address>{selected.phone && <a className="location-phone" href={`tel:${selected.phone.replace(/\s/g, '')}`}>{selected.phone}</a>}</div>
            <div><p className="eyebrow">{selected.status === 'coming-soon' ? 'On the way' : 'Plan your visit'}</p><p>{selected.status === 'coming-soon' ? 'A new BRIM is on its way. Opening details will be announced soon.' : selected.hours || 'Check current opening hours with the restaurant before visiting.'}</p>{selected.id === 'uk-high-barnet' && <p className="location-hours-note">Please contact the restaurant for Friday opening hours.</p>}</div>
          </div>
          {selected.status === 'open' && <div className="location-actions"><a className="button" href={selected.directionsUrl} target="_blank" rel="noopener noreferrer">Get directions<span className="visually-hidden"> (opens Google Maps in a new tab)</span></a><a className="location-map-link" href={selected.mapUrl} target="_blank" rel="noopener noreferrer">View on Google Maps<span className="visually-hidden"> (opens in a new tab)</span></a></div>}
        </article>
      </section>
      <section className="locations-bottom page-shell"><p className="eyebrow">Make it a proper visit</p><h2>FIRST, PICK<br />YOUR FAVOURITE.</h2><Link className="button" href="/menu/">Explore the menu</Link></section>
    </>
  );
}
