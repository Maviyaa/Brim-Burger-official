'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { locations, openLocations, type Location } from '@/data/locations';
import { PinIcon } from './icons';
import { globeView, projectPoint } from './globe-projection';
import { useScrollScene, clampProgress } from './use-scroll-scene';
import { BranchCarousel, SelectedLocationCard } from './location-cards';
import { LocationFinder, useLocationFinder } from './location-finder';
import { distanceLabel, nearestFirst } from '@/lib/branch-distance';
import './locations-showcase.css';
import './locations-studio.css';

type Camera = {lng:number;lat:number;zoom:number};
const worldCamera:Camera = {lng:-22,lat:38,zoom:1};
const closeCamera = (location:Location):Camera => ({lng:-2+(location.lng+1)*.2,lat:54.2+(location.lat-53)*.2,zoom:9.4});
const focusCamera = (location:Location):Camera => ({lng:location.lng-18,lat:40,zoom:1});
const shortName = (location:Location) => location.name.replace(/^Brim /,'');
type LocationFilter = 'all' | 'open' | 'coming-soon';

export function LocationsShowcase({fullPage=false}:{fullPage?:boolean}) {
  const branches=fullPage?locations:openLocations;
  const [selectedId,setSelectedId]=useState(openLocations[0].id);
  const [filter,setFilter]=useState<LocationFilter>('all');
  const [mode,setMode]=useState<'world'|'uk'>('world');
  const finder=useLocationFinder();
  const { distances, clear: clearLocation }=finder;
  const orderedBranches=useMemo(()=>nearestFirst(branches,distances),[branches,distances]);
  const visibleBranches=useMemo(()=>orderedBranches.filter(branch=>filter==='all'||branch.status===filter),[orderedBranches,filter]);
  const nearby=visibleBranches[0];
  const nearest=distances&&nearby ? `${nearby.status==='coming-soon'?'Nearest upcoming':'Nearest'} · ${shortName(nearby)} · ${distanceLabel(distances,nearby.id)}` : undefined;
  const selected=branches.find(location=>location.id===selectedId)||openLocations[0];
  const name=shortName(selected);
  const section=useRef<HTMLElement>(null);
  const svg=useRef<SVGSVGElement>(null);
  const manual=useRef(false);
  const drag=useRef<{id:number;x:number;y:number;camera:Camera;active:boolean}|null>(null);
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
  const initialCamera=worldCamera;
  const camera=useRef<Camera>(initialCamera);
  const initialView=useMemo(()=>globeView(initialCamera.lng,initialCamera.lat,initialCamera.zoom),[initialCamera]);
  const initialPoint=projectPoint(openLocations[0].lng,openLocations[0].lat,initialCamera.lng,initialCamera.lat,initialCamera.zoom);
  const gradient=useId(),rim=useId(),clip=useId(),selectId=useId(),helpId=useId();
  const sheen=useId(),shade=useId(),dotLight=useId(),dotMask=useId(),groundBlur=useId();
  const Heading=fullPage?'h1':'h2';
  const DetailsHeading=fullPage?'h2':'h3';
  const labelWidth=Math.min(270,Math.max(200,name.length*12+36));

  const paint=useCallback((viewCamera:Camera,routeProgress=1)=>{
    camera.current=viewCamera;
    const view=globeView(viewCamera.lng,viewCamera.lat,viewCamera.zoom);
    const local=clampProgress((viewCamera.zoom-1.5)/2.5);
    view.paths.forEach((path,i)=>{
      landPaths.current[i]?.setAttribute('d',path);
      landPaths.current[i]?.setAttribute('stroke-opacity',`${(.24+i*.22)*(1-local)}`);
    });
    grid.current?.setAttribute('d',view.grid);
    detail.current?.setAttribute('d',view.detail);
    detail.current?.setAttribute('opacity',`${local*.88}`);
    coast.current?.setAttribute('d',view.coast);
    coast.current?.setAttribute('opacity',`${local*.5}`);
    svg.current?.setAttribute('data-zoom',viewCamera.zoom.toFixed(2));
    svg.current?.setAttribute('data-longitude',viewCamera.lng.toFixed(2));
    svg.current?.setAttribute('data-latitude',viewCamera.lat.toFixed(2));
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
    const longitudeDelta=((target.lng-from.lng+540)%360)-180;
    paint(from,0);
    flying.current=true;
    let started:number|undefined;
    const tick=(time:number)=>{
      if(started===undefined)started=time;
      const progress=clampProgress((time-started)/820);
      const ease=progress*progress*(3-2*progress);
      paint({lng:from.lng+longitudeDelta*ease,lat:from.lat+(target.lat-from.lat)*ease,zoom:Math.exp(Math.log(from.zoom)+(Math.log(target.zoom)-Math.log(from.zoom))*ease)},progress);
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
    const nextMode=fullPage?modeRef.current:'uk';
    modeRef.current=nextMode;
    manual.current=false;
    setSelectedId(branch.id);setMode(nextMode);
    if(fullPage&&writeUrl){const url=new URL(window.location.href);url.searchParams.set('branch',branch.id);window.history.replaceState(window.history.state,'',url);}
    fly(nextMode==='uk'?closeCamera(branch):focusCamera(branch),animate);
  },[fullPage,fly]);

  const update=useCallback((element:HTMLElement)=>{
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduced&&flying.current){fly(modeRef.current==='uk'?closeCamera(selectedRef.current):fullPage?focusCamera(selectedRef.current):worldCamera,false);return;}
    if(fullPage)return;
    if(flying.current||manual.current||modeRef.current==='uk')return;
    const rect=element.getBoundingClientRect();
    const progress=clampProgress((window.innerHeight-rect.top)/Math.max(1,window.innerHeight+rect.height));
    const lng=reduced?-22:Math.round((-43+progress*42)*10)/10;
    if(camera.current.lng!==lng||camera.current.zoom!==1)paint({lng,lat:38,zoom:1});
  },[paint,fly,fullPage]);
  useScrollScene(section,update);

  useEffect(()=>()=>{cancelAnimationFrame(frame.current);flying.current=false;},[]);
  useEffect(()=>{
    if(!fullPage)return;
    const sync=()=>{
      const id=new URLSearchParams(window.location.search).get('branch');
      clearLocation();
      setFilter('all');
      if(id&&locations.some(branch=>branch.id===id))choose(id,false,false);
      else { modeRef.current='world';setMode('world');choose(openLocations[0].id,false,false); }
    };
    sync();window.addEventListener('popstate',sync);
    return()=>window.removeEventListener('popstate',sync);
  },[fullPage,choose,clearLocation]);

  function selectBranch(id:string) {
    if(finder.pending||finder.error)clearLocation();
    choose(id);
  }

  function changeFilter(value:LocationFilter) {
    if(finder.pending||finder.error)clearLocation();
    setFilter(value);
    const matching=orderedBranches.filter(branch=>value==='all'||branch.status===value);
    if(!matching.some(branch=>branch.id===selectedId)&&matching[0])choose(matching[0].id);
  }

  const world=()=>{manual.current=false;modeRef.current='world';setMode('world');previousBranch.current=null;fly(worldCamera);};
  const closeUp=()=>{manual.current=false;modeRef.current='uk';setMode('uk');fly(closeCamera(selectedRef.current));};
  const turn=(lng:number,lat:number)=>{
    cancelAnimationFrame(frame.current);frame.current=0;flying.current=false;manual.current=true;
    previousBranch.current=null;
    paint({...camera.current,lng:((lng+180)%360+360)%360-180,lat:Math.max(-75,Math.min(75,lat))});
  };
  const initialLabelX=Math.max(28,Math.min(612-labelWidth,initialPoint.x>320?initialPoint.x-labelWidth-34:initialPoint.x+34));
  const initialLabelY=Math.max(48,Math.min(534,initialPoint.y-70));

  return <section ref={section} id="find-your-brim" className={`locations-showcase${fullPage?' locations-showcase--page location-studio':''}`} data-globe-mode={mode} aria-labelledby="locations-showcase-title">
    <div className="locations-showcase-inner">
      <header className="locations-showcase-heading">
        <div><p className="locations-kicker">{fullPage?`Locations · ${openLocations.length} open · ${locations.length-openLocations.length} coming soon`:'Good food. Closer to home.'}</p><Heading id="locations-showcase-title" className="locations-showcase-title">{fullPage?'BRIM NEAR YOU':<>YOUR WORLD.<br/>YOUR BRIM.</>}</Heading></div>
        {!fullPage&&<div className="locations-heading-note"><p>Pick your place.<br/>We&apos;ll meet you there.</p><Link href="/locations/">Explore all locations</Link></div>}
        {fullPage&&<div className="locations-finder-tools">
          <div className="locations-status-filter" role="group" aria-label="Filter locations">
            {([['all','All'],['open','Open'],['coming-soon','Coming soon']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>changeFilter(value)}>{label}</button>)}
          </div>
          <LocationFinder finder={finder} nearest={nearest} onFound={miles=>{
            const closest=nearestFirst(visibleBranches,miles)[0];
            if(closest)choose(closest.id);
          }}/>
        </div>}
      </header>
      <div className="locations-atlas">
        {fullPage&&<aside className="locations-sidebar" aria-label="BRIM branches">
          <p className="locations-sidebar-label">Branches<span>{visibleBranches.length} places</span></p>
          <div className="locations-studio-branches" role="group" aria-label="Choose your BRIM location" data-lenis-prevent>
            {visibleBranches.map(location=><button type="button" key={location.id} aria-pressed={selected.id===location.id} onClick={()=>selectBranch(location.id)}>
              <span className="locations-branch-number" aria-hidden="true">{String(orderedBranches.indexOf(location)+1).padStart(2,'0')}</span>
              <span className="locations-branch-name"><strong>{shortName(location)}</strong><small>{location.city}{location.status==='coming-soon'?' · Coming soon':''}{distances&&` · ${distanceLabel(distances,location.id)}`}</small></span>
              <span className="locations-branch-pointer" aria-hidden="true">↗</span>
            </button>)}
          </div>
        </aside>}
        <div className="locations-globe-panel">
          <div className="locations-globe-country"><span>United Kingdom</span><div className="globe-view-controls" role="group" aria-label="Globe view"><button type="button" aria-pressed={mode==='world'} onClick={world}>World</button><button type="button" aria-pressed={mode==='uk'} onClick={closeUp}>UK close-up</button></div></div>
          <div className="locations-mobile-select"><label htmlFor={selectId}>Choose your BRIM</label><select id={selectId} value={selected.id} onChange={event=>selectBranch(event.target.value)}>{visibleBranches.map(branch=><option value={branch.id} key={branch.id}>{shortName(branch)}{distances&&` · ${distanceLabel(distances,branch.id)}`}{branch.status==='coming-soon'?' — Coming soon':''}</option>)}</select><span aria-hidden="true"/></div>
          <div className="earth-viewport" role="group" tabIndex={0} aria-label="Interactive Earth globe" aria-describedby={helpId}
            onPointerDown={event=>{
              if(event.button!==0||event.isPrimary===false)return;
              drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,camera:{...camera.current},active:false};
              if(event.pointerType!=='touch')event.currentTarget.setPointerCapture?.(event.pointerId);
            }}
            onPointerMove={event=>{
              const start=drag.current;if(!start||start.id!==event.pointerId)return;
              const dx=event.clientX-start.x,dy=event.clientY-start.y;
              if(!start.active){
                if(Math.hypot(dx,dy)<6)return;
                if(event.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)){drag.current=null;return;}
                start.active=true;event.currentTarget.setPointerCapture?.(event.pointerId);
                event.currentTarget.dataset.dragging='true';
              }
              const size=event.currentTarget.getBoundingClientRect().width||640;
              const sensitivity=140/(size*start.camera.zoom);
              turn(start.camera.lng-dx*sensitivity,start.camera.lat+dy*sensitivity);
            }}
            onPointerUp={event=>{drag.current=null;delete event.currentTarget.dataset.dragging;}}
            onPointerCancel={event=>{drag.current=null;delete event.currentTarget.dataset.dragging;}}
            onLostPointerCapture={event=>{drag.current=null;delete event.currentTarget.dataset.dragging;}}
            onKeyDown={event=>{
              const step=8/camera.current.zoom;
              if(event.key==='Home'){event.preventDefault();world();return;}
              if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
              event.preventDefault();
              turn(camera.current.lng+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),camera.current.lat+(event.key==='ArrowUp'?step:event.key==='ArrowDown'?-step:0));
            }}>
          <svg ref={svg} className="locations-globe" viewBox="0 0 640 640" role="img" aria-label={`Globe highlighting ${name}, United Kingdom`} data-zoom={initialCamera.zoom.toFixed(2)} data-longitude={initialCamera.lng.toFixed(2)} data-latitude={initialCamera.lat.toFixed(2)}>
            <defs>
              <radialGradient id={gradient} cx="31%" cy="24%" r="78%">
                <stop stopColor={fullPage?'#444':'#555'}/><stop offset=".24" stopColor={fullPage?'#292929':'#393939'}/><stop offset=".54" stopColor={fullPage?'#111':'#1a1a1a'}/><stop offset=".82" stopColor="#090909"/><stop offset="1" stopColor="#000"/>
              </radialGradient>
              <radialGradient id={sheen} cx="30%" cy="23%" r="54%">
                <stop stopColor="#fff" stopOpacity=".2"/><stop offset=".28" stopColor="#fff" stopOpacity=".06"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
              </radialGradient>
              <linearGradient id={shade} x1="18%" y1="13%" x2="84%" y2="83%">
                <stop offset=".35" stopColor="#000" stopOpacity="0"/><stop offset=".75" stopColor="#000" stopOpacity=".12"/><stop offset="1" stopColor="#000" stopOpacity=".56"/>
              </linearGradient>
              <radialGradient id={rim}>
                <stop offset=".78" stopColor="#000" stopOpacity="0"/><stop offset=".94" stopColor="#000" stopOpacity=".12"/><stop offset="1" stopColor="#000" stopOpacity=".63"/>
              </radialGradient>
              <radialGradient id={dotLight} cx="42%" cy="36%" r="65%">
                <stop offset=".25" stopColor="#fff"/><stop offset=".7" stopColor="#fff" stopOpacity=".9"/><stop offset=".94" stopColor="#fff" stopOpacity=".3"/><stop offset="1" stopColor="#fff" stopOpacity=".08"/>
              </radialGradient>
              <mask id={dotMask} maskUnits="userSpaceOnUse" x="55" y="55" width="530" height="530"><circle cx="320" cy="320" r="265" fill={`url(#${dotLight})`}/></mask>
              <filter id={groundBlur} x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>
              <clipPath id={clip}><circle cx="320" cy="320" r="265"/></clipPath>
            </defs>
            <g className="globe-ground-shadow" filter={`url(#${groundBlur})`} aria-hidden="true">
              <ellipse cx="328" cy="613" rx="170" ry="12" fill="#000" opacity=".19"/>
              <ellipse cx="325" cy="611" rx="98" ry="6" fill="#000" opacity=".2"/>
            </g>
            <circle className="globe-surface" cx="320" cy="320" r="265" fill={`url(#${gradient})`}/>
            <g clipPath={`url(#${clip})`}>
              <g className="globe-geography" mask={`url(#${dotMask})`}>
              <path ref={grid} d={initialView.grid} fill="none" stroke="#ddd" strokeOpacity=".09" strokeWidth=".7"/>
              {initialView.paths.map((path,i)=><path ref={element=>{landPaths.current[i]=element;}} key={i} d={path} fill="none" stroke="#f1f1f1" strokeOpacity={.24+i*.22} strokeWidth={1.3+i*.3} strokeLinecap="round"/>)}
              <path ref={detail} d={initialView.detail} fill="none" stroke="#f1f1f1" opacity="0" strokeWidth="2.15" strokeLinecap="round"/>
              <path ref={coast} d={initialView.coast} fill="none" stroke="#eee" opacity="0" strokeWidth=".9"/>
              </g>
              <circle cx="320" cy="320" r="265" fill={`url(#${sheen})`}/>
              <circle cx="320" cy="320" r="265" fill={`url(#${shade})`}/>
              <circle cx="320" cy="320" r="265" fill={`url(#${rim})`}/>
              <path ref={trail} className="globe-branch-trail" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.6" pathLength="100" strokeDasharray="100"/>
              {openLocations.map((branch,i)=>{const p=projectPoint(branch.lng,branch.lat,initialCamera.lng,initialCamera.lat,initialCamera.zoom);return <circle ref={element=>{branchDots.current[i]=element;}} key={branch.id} cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke="#000" strokeWidth="1" opacity={fullPage&&branch.id!==selected.id ? .5 : 0}/>;})}
            </g>
            <circle cx="320" cy="320" r="264.5" fill="none" stroke="#bbb" strokeOpacity=".15" strokeWidth="1"/>
            <path d="M78 212A265 265 0 0 1 412 71" fill="none" stroke="#eee" strokeOpacity=".32" strokeWidth="1.2"/>
            <path ref={leader} className="globe-city-leader" d={`M${initialPoint.x} ${initialPoint.y}L${initialLabelX+labelWidth} ${initialLabelY+26}`} fill="none" stroke="#fff" strokeWidth="1.3"/>
            <g ref={pin} className="globe-marker" data-location-id={selected.id} transform={`translate(${initialPoint.x} ${initialPoint.y})`}>
              <circle key={selected.id} className="globe-marker-halo" r="20" fill="#fff" fillOpacity=".12" stroke="#fff" strokeOpacity=".6"/>
              <circle r="11" fill="#fff" fillOpacity=".2"/>
              <path d="M0 0C-3-5-10-12-10-19a10 10 0 0 1 20 0C10-12 3-5 0 0Z" fill="#fff" stroke="#000" strokeWidth="1.5"/>
              <circle cy="-19" r="3.5" fill="#000"/>
            </g>
            <g ref={label} className="globe-city-label" transform={`translate(${initialLabelX} ${initialLabelY})`}>
              <rect width={labelWidth} height="48" rx="3" fill="#fff" stroke="#00000018"/>
              <text x="16" y="31" fill="#000" fontFamily="var(--font-body)" fontSize="22" fontWeight="700">{name}</text>
            </g>
          </svg>
          </div>
          <p id={helpId} className="earth-interaction-hint"><span aria-hidden="true">↔</span> Drag to explore <span>·</span> Arrow keys to rotate</p>
          <div className="locations-globe-caption">{fullPage?<p>Pointing at <strong>{selected.name}</strong><span> · {selected.city}</span></p>:<><PinIcon/><div><strong>{name}</strong><span>{selected.status==='coming-soon'?'Coming soon':selected.neighborhood}</span></div></>}</div>
        </div>
        {fullPage?<SelectedLocationCard location={selected} distances={distances}/>:<div className="locations-directory">
          <div className="locations-branch-list" role="group" aria-label="Choose your BRIM location">
            {branches.map(location=><button type="button" key={location.id} aria-pressed={selected.id===location.id} onClick={()=>choose(location.id)}><span>{shortName(location)}<small>{location.status==='coming-soon'?'Coming soon':location.neighborhood}</small></span><span className="locations-selection-mark" aria-hidden="true">{selected.id===location.id?'✓':'+'}</span></button>)}
          </div>
          <article id="branch-details" className="locations-selected-details" aria-live="polite" aria-atomic="true">
            <p className="locations-kicker">{selected.status==='coming-soon'?'On the way':'Meet you here'}</p><DetailsHeading>{name}</DetailsHeading><address>{selected.address}</address>
            {selected.status==='coming-soon'?<p className="locations-hours">A new BRIM is on its way. Opening details will be announced soon.</p>:<>
              <div className="locations-hours"><p>{selected.hours||'Check current opening hours with the restaurant before visiting.'}</p>{selected.id==='uk-high-barnet'&&<p>Please contact the restaurant for Friday opening hours.</p>}{fullPage&&selected.phone&&<a href={`tel:${selected.phone.replace(/\s/g,'')}`}>{selected.phone}</a>}</div>
              <div className="locations-selected-actions"><a className="locations-directions" href={selected.directionsUrl} target="_blank" rel="noopener noreferrer"><PinIcon/>Get directions<span className="locations-sr-only"> (opens Google Maps in a new tab)</span></a>{fullPage?<a className="locations-details-link" href={selected.mapUrl} target="_blank" rel="noopener noreferrer">View on Google Maps<span className="locations-sr-only"> (opens in a new tab)</span></a>:<Link href={`/locations/?branch=${selected.id}#branch-details`} className="locations-details-link">Branch details</Link>}</div>
            </>}
          </article>
        </div>}
      </div>
      {fullPage&&<BranchCarousel branches={visibleBranches} selectedId={selected.id} onSelect={selectBranch} distances={distances}/>}
      {fullPage&&<p className="locations-sr-only" role="status">{name} selected. {selected.status==='coming-soon'?'Coming soon.':''}</p>}
    </div>
  </section>;
}
