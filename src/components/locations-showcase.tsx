'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { locations, openLocations, type Location } from '@/data/locations';
import { PinIcon } from './icons';
import { globeView, projectPoint } from './globe-projection';
import { useScrollScene, clampProgress } from './use-scroll-scene';
import './locations-showcase.css';

type Camera = {lng:number;lat:number;zoom:number};
const worldCamera:Camera = {lng:-22,lat:38,zoom:1};
const closeCamera = (location:Location):Camera => ({lng:-2+(location.lng+1)*.2,lat:54.2+(location.lat-53)*.2,zoom:9.4});
const shortName = (location:Location) => location.name.replace(/^Brim /,'');

export function LocationsShowcase({fullPage=false}:{fullPage?:boolean}) {
  const branches=fullPage?locations:openLocations;
  const [selectedId,setSelectedId]=useState(openLocations[0].id);
  const [mode,setMode]=useState<'world'|'uk'>(fullPage?'uk':'world');
  const selected=branches.find(location=>location.id===selectedId)||openLocations[0];
  const name=shortName(selected);
  const section=useRef<HTMLElement>(null);
  const svg=useRef<SVGSVGElement>(null);
  const landPaths=useRef<(SVGPathElement|null)[]>([]);
  const grid=useRef<SVGPathElement>(null);
  const coast=useRef<SVGPathElement>(null);
  const detail=useRef<SVGPathElement>(null);
  const pin=useRef<SVGGElement>(null);
  const label=useRef<SVGGElement>(null);
  const leader=useRef<SVGPathElement>(null);
  const trail=useRef<SVGPathElement>(null);
  const branchDots=useRef<(SVGCircleElement|null)[]>([]);
  const selectedRef=useRef(selected);
  const modeRef=useRef(mode);
  const frame=useRef(0);
  const flying=useRef(false);
  const previousBranch=useRef<Location|null>(null);
  const initialCamera=useMemo(()=>fullPage?closeCamera(openLocations[0]):worldCamera,[fullPage]);
  const camera=useRef<Camera>(initialCamera);
  const initialView=useMemo(()=>globeView(initialCamera.lng,initialCamera.lat,initialCamera.zoom),[initialCamera]);
  const initialPoint=projectPoint(openLocations[0].lng,openLocations[0].lat,initialCamera.lng,initialCamera.lat,initialCamera.zoom);
  const gradient=useId(),rim=useId(),clip=useId(),selectId=useId();
  const Heading=fullPage?'h1':'h2';
  const DetailsHeading=fullPage?'h2':'h3';
  const labelWidth=Math.min(270,Math.max(200,name.length*12+36));

  const paint=useCallback((viewCamera:Camera,routeProgress=1)=>{
    camera.current=viewCamera;
    const view=globeView(viewCamera.lng,viewCamera.lat,viewCamera.zoom);
    const local=clampProgress((viewCamera.zoom-1.5)/2.5);
    view.paths.forEach((path,i)=>{
      landPaths.current[i]?.setAttribute('d',path);
      landPaths.current[i]?.setAttribute('stroke-opacity',`${(.28+i*.19)*(1-local)}`);
    });
    grid.current?.setAttribute('d',view.grid);
    detail.current?.setAttribute('d',view.detail);
    detail.current?.setAttribute('opacity',`${local*.8}`);
    coast.current?.setAttribute('d',view.coast);
    coast.current?.setAttribute('opacity',`${local*.65}`);
    svg.current?.setAttribute('data-zoom',viewCamera.zoom.toFixed(2));
    const target=selectedRef.current;
    const point=projectPoint(target.lng,target.lat,viewCamera.lng,viewCamera.lat,viewCamera.zoom);
    pin.current?.setAttribute('transform',`translate(${point.x} ${point.y})`);
    const visible=point.z>0&&Math.hypot(point.x-320,point.y-320)<265;
    pin.current?.setAttribute('visibility',visible?'visible':'hidden');
    const width=Math.min(270,Math.max(200,shortName(target).length*12+36));
    const left=point.x>320;
    const x=Math.max(28,Math.min(612-width,left?point.x-width-34:point.x+34));
    const y=Math.max(48,Math.min(534,point.y-70));
    label.current?.setAttribute('transform',`translate(${x} ${y})`);
    label.current?.setAttribute('visibility',visible?'visible':'hidden');
    leader.current?.setAttribute('d',visible?`M${point.x} ${point.y}L${left?x+width:x} ${y+26}`:'');
    openLocations.forEach((branch,i)=>{
      const p=projectPoint(branch.lng,branch.lat,viewCamera.lng,viewCamera.lat,viewCamera.zoom);
      branchDots.current[i]?.setAttribute('cx',`${p.x}`);
      branchDots.current[i]?.setAttribute('cy',`${p.y}`);
      branchDots.current[i]?.setAttribute('opacity',p.z>0&&viewCamera.zoom>4&&branch.id!==target.id?'.5':'0');
    });
    const from=previousBranch.current;
    if(from&&from.id!==target.id&&viewCamera.zoom>3){
      const origin=projectPoint(from.lng,from.lat,viewCamera.lng,viewCamera.lat,viewCamera.zoom);
      const lift=Math.min(95,Math.hypot(origin.x-point.x,origin.y-point.y)*.3+30);
      trail.current?.setAttribute('d',`M${origin.x} ${origin.y}Q${(origin.x+point.x)/2} ${Math.min(origin.y,point.y)-lift} ${point.x} ${point.y}`);
      trail.current?.setAttribute('stroke-dashoffset',`${100*(1-routeProgress)}`);
    }else trail.current?.setAttribute('d','');
  },[]);

  const fly=useCallback((target:Camera,animate=true)=>{
    cancelAnimationFrame(frame.current);
    frame.current=0;
    flying.current=false;
    if(!animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){paint(target);return;}
    const from={...camera.current};
    paint(from,0);
    flying.current=true;
    let started:number|undefined;
    const tick=(time:number)=>{
      if(started===undefined)started=time;
      const progress=clampProgress((time-started)/820);
      const ease=progress*progress*(3-2*progress);
      paint({lng:from.lng+(target.lng-from.lng)*ease,lat:from.lat+(target.lat-from.lat)*ease,zoom:Math.exp(Math.log(from.zoom)+(Math.log(target.zoom)-Math.log(from.zoom))*ease)},progress);
      if(progress<1)frame.current=requestAnimationFrame(tick);
      else{frame.current=0;flying.current=false;}
    };
    frame.current=requestAnimationFrame(tick);
  },[paint]);

  const choose=useCallback((id:string,writeUrl=true,animate=true)=>{
    const branch=(fullPage?locations:openLocations).find(item=>item.id===id);
    if(!branch)return;
    previousBranch.current=selectedRef.current;
    selectedRef.current=branch;
    modeRef.current='uk';
    setSelectedId(branch.id);setMode('uk');
    if(fullPage&&writeUrl){const url=new URL(window.location.href);url.searchParams.set('branch',branch.id);window.history.replaceState(window.history.state,'',url);}
    fly(closeCamera(branch),animate);
  },[fullPage,fly]);

  const update=useCallback((element:HTMLElement)=>{
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduced&&flying.current){fly(modeRef.current==='uk'?closeCamera(selectedRef.current):worldCamera,false);return;}
    if(flying.current||modeRef.current==='uk')return;
    const rect=element.getBoundingClientRect();
    const progress=clampProgress((window.innerHeight-rect.top)/Math.max(1,window.innerHeight+rect.height));
    const lng=reduced?-22:Math.round((-43+progress*42)*10)/10;
    if(camera.current.lng!==lng||camera.current.zoom!==1)paint({lng,lat:38,zoom:1});
  },[paint,fly]);
  useScrollScene(section,update);

  useEffect(()=>()=>{cancelAnimationFrame(frame.current);flying.current=false;},[]);
  useEffect(()=>{
    if(!fullPage)return;
    const sync=()=>{const id=new URLSearchParams(window.location.search).get('branch');if(id)choose(id,false,false);};
    sync();window.addEventListener('popstate',sync);
    return()=>window.removeEventListener('popstate',sync);
  },[fullPage,choose]);

  const world=()=>{modeRef.current='world';setMode('world');previousBranch.current=null;fly(worldCamera);};
  const closeUp=()=>{modeRef.current='uk';setMode('uk');fly(closeCamera(selectedRef.current));};
  const initialLabelX=Math.max(28,Math.min(612-labelWidth,initialPoint.x>320?initialPoint.x-labelWidth-34:initialPoint.x+34));
  const initialLabelY=Math.max(48,Math.min(534,initialPoint.y-70));

  return <section ref={section} id="find-your-brim" className={`locations-showcase${fullPage?' locations-showcase--page':''}`} data-globe-mode={mode} aria-labelledby="locations-showcase-title">
    <div className="locations-showcase-inner">
      <header className="locations-showcase-heading">
        <div><p className="locations-kicker">Good food. Closer to home.</p><Heading id="locations-showcase-title" className="locations-showcase-title">{fullPage?<>FIND YOUR<br/>BRIM.</>:<>YOUR WORLD.<br/>YOUR BRIM.</>}</Heading></div>
        <div className="locations-heading-note"><p>Pick your place.<br/>We&apos;ll meet you there.</p><Link href={fullPage?'/menu/':'/locations/'}>{fullPage?'Explore the menu':'Explore all locations'}</Link></div>
      </header>
      <div className="locations-atlas">
        <div className="locations-globe-panel">
          <div className="locations-globe-country"><span>United Kingdom</span><div className="globe-view-controls" role="group" aria-label="Globe view"><button type="button" aria-pressed={mode==='world'} onClick={world}>World</button><button type="button" aria-pressed={mode==='uk'} onClick={closeUp}>UK close-up</button></div></div>
          <div className="locations-mobile-select"><label htmlFor={selectId}>Choose your BRIM</label><select id={selectId} value={selected.id} onChange={event=>choose(event.target.value)}>{branches.map(branch=><option value={branch.id} key={branch.id}>{shortName(branch)}{branch.status==='coming-soon'?' — Coming soon':''}</option>)}</select><span aria-hidden="true"/></div>
          <svg ref={svg} className="locations-globe" viewBox="0 0 640 640" role="img" aria-label={`Globe highlighting ${name}, United Kingdom`} data-zoom={initialCamera.zoom.toFixed(2)}>
            <defs>
              <radialGradient id={gradient} cx="35%" cy="28%" r="78%"><stop stopColor="#343a35"/><stop offset=".62" stopColor="#171b18"/><stop offset="1" stopColor="#050806"/></radialGradient>
              <radialGradient id={rim}><stop offset=".88" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#c6d0bf" stopOpacity=".13"/></radialGradient>
              <clipPath id={clip}><circle cx="320" cy="320" r="265"/></clipPath>
            </defs>
            <circle cx="320" cy="320" r="265" fill={`url(#${gradient})`}/>
            <g clipPath={`url(#${clip})`}>
              <path ref={grid} d={initialView.grid} fill="none" stroke="#cdd2c5" strokeOpacity=".13" strokeWidth=".7"/>
              {initialView.paths.map((path,i)=><path ref={element=>{landPaths.current[i]=element;}} key={i} d={path} fill="none" stroke="#eeeee2" strokeOpacity={.28+i*.19} strokeWidth={1.5+i*.35} strokeLinecap="round"/>)}
              <path ref={detail} d={initialView.detail} fill="none" stroke="#eeeee2" opacity={fullPage ? .8 : 0} strokeWidth="2.2" strokeLinecap="round"/>
              <path ref={coast} d={initialView.coast} fill="none" stroke="#eeeee2" opacity={fullPage ? .65 : 0} strokeWidth="1.2"/>
              <path ref={trail} className="globe-branch-trail" fill="none" stroke="#eee8d7" strokeOpacity=".6" strokeWidth="1.5" pathLength="100" strokeDasharray="100"/>
              {openLocations.map((branch,i)=>{const p=projectPoint(branch.lng,branch.lat,initialCamera.lng,initialCamera.lat,initialCamera.zoom);return <circle ref={element=>{branchDots.current[i]=element;}} key={branch.id} cx={p.x} cy={p.y} r="3" fill="#fff" opacity={fullPage&&branch.id!==selected.id ? .5 : 0}/>;})}
            </g>
            <circle cx="320" cy="320" r="265" fill={`url(#${rim})`} stroke="#ffffff24" strokeWidth="1"/>
            <path ref={leader} d={`M${initialPoint.x} ${initialPoint.y}L${initialLabelX+labelWidth} ${initialLabelY+26}`} fill="none" stroke="#f8f8f4" strokeWidth="1.3"/>
            <g ref={pin} className="globe-marker" data-location-id={selected.id} transform={`translate(${initialPoint.x} ${initialPoint.y})`}>
              <circle className="globe-marker-halo" r="17" fill="#f8f8f4" fillOpacity=".13" stroke="#f8f8f4" strokeOpacity=".6"/>
              <circle r="7" fill="#f8f8f4" stroke="#111" strokeWidth="2"/>
            </g>
            <g ref={label} className="globe-city-label" transform={`translate(${initialLabelX} ${initialLabelY})`}>
              <rect width={labelWidth} height="48" rx="2" fill="#f8f8f4"/>
              <text x="16" y="31" fill="#171717" fontFamily="Arial, sans-serif" fontSize="22" fontWeight="700">{name}</text>
            </g>
          </svg>
          <div className="locations-globe-caption"><PinIcon/><div><strong>{name}</strong><span>{selected.status==='coming-soon'?'Coming soon':selected.neighborhood}</span></div></div>
        </div>
        <div className="locations-directory">
          <div className="locations-branch-list" role="group" aria-label="Choose your BRIM location">
            {branches.map(location=><button type="button" key={location.id} aria-pressed={selected.id===location.id} onClick={()=>choose(location.id)}><span>{shortName(location)}<small>{location.status==='coming-soon'?'Coming soon':location.neighborhood}</small></span><span className="locations-selection-mark" aria-hidden="true">{selected.id===location.id?'✓':'+'}</span></button>)}
          </div>
          <article id="branch-details" className="locations-selected-details" aria-live="polite" aria-atomic="true">
            <p className="locations-kicker">{selected.status==='coming-soon'?'On the way':'Meet you here'}</p><DetailsHeading>{name}</DetailsHeading><address>{selected.address}</address>
            {selected.status==='coming-soon'?<p className="locations-hours">A new BRIM is on its way. Opening details will be announced soon.</p>:<>
              {fullPage&&<div className="locations-hours"><p>{selected.hours||'Check current opening hours with the restaurant before visiting.'}</p>{selected.id==='uk-high-barnet'&&<p>Please contact the restaurant for Friday opening hours.</p>}{selected.phone&&<a href={`tel:${selected.phone.replace(/\s/g,'')}`}>{selected.phone}</a>}</div>}
              <div className="locations-selected-actions"><a className="locations-directions" href={selected.directionsUrl} target="_blank" rel="noopener noreferrer"><PinIcon/>Get directions<span className="locations-sr-only"> (opens Google Maps in a new tab)</span></a>{fullPage?<a className="locations-details-link" href={selected.mapUrl} target="_blank" rel="noopener noreferrer">View on Google Maps<span className="locations-sr-only"> (opens in a new tab)</span></a>:<Link href={`/locations/?branch=${selected.id}#branch-details`} className="locations-details-link">Branch details</Link>}</div>
            </>}
          </article>
        </div>
      </div>
    </div>
  </section>;
}
