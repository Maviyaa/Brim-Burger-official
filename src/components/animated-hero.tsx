'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { PinIcon, Star } from './icons';
import './animated-hero.css';

const scenes = [
  { id: 'beef', label: 'Beef burgers', eyebrow: 'Smashed. Stacked. Unapologetically BRIM.', words: ['BIG.', 'JUICY.', 'BURGERS.'], description: 'Double cheese. Signature sauce. A proper handful.', cta: 'Meet the burgers', category: 'beef-burgers', product: 'The BRIM Burger', note: 'Made for a two-handed kind of appetite.', main: 'burger', side: 'fries', accent: 'shake', stamp: ['BIG', '& JUICY'], ghost: 'SMASH', theme: 'dark' },
  { id: 'chicken', label: 'Crispy chicken', eyebrow: 'Turn the crunch all the way up.', words: ['HOT.', 'CRISPY.', 'CHICKEN.'], description: 'Golden chicken. Monterey Jack. Big bite energy.', cta: 'Find your crunch', category: 'chicken-burgers', product: 'The Chicken Run', note: 'Crispy outside. Your favourite inside.', main: 'chicken', side: 'wings', accent: 'fries', stamp: ['CRUNCH', 'TIME'], ghost: 'CRUNCH', theme: 'paper' },
  { id: 'shakes', label: 'Shakes', eyebrow: 'Save a little room for the good stuff.', words: ['SIP.', 'SMILE.', 'REPEAT.'], description: 'Cookies, cream and the sweetest way to finish.', cta: 'Shake things up', category: 'shakes-desserts', product: 'Oreo Vanilla Shake', note: 'The final sip deserves its own moment.', main: 'shake', side: 'burger', accent: 'fries', stamp: ['SWEET', 'FINISH'], ghost: 'SHAKE', theme: 'dark' },
] as const;

const imageSizes: Record<string, {width:number;height:number;smallWidth:number}> = {
  burger: {width:854,height:615,smallWidth:480}, fries:{width:357,height:631,smallWidth:357},
  chicken:{width:828,height:614,smallWidth:480}, wings:{width:632,height:568,smallWidth:480},
  shake:{width:580,height:900,smallWidth:309},
};

function SceneImage({ name, priority = false }: {name:string;priority?:boolean}) {
  const size=imageSizes[name];
  return <img src={`/images/motion/${name}-900.webp`} srcSet={size.smallWidth<size.width ? `/images/motion/${name}-480.webp ${size.smallWidth}w, /images/motion/${name}-900.webp ${size.width}w` : undefined} sizes={priority ? '(max-width: 820px) 72vw, 44vw' : '(max-width: 820px) 30vw, 22vw'} width={size.width} height={size.height} alt="" decoding="async" fetchPriority={priority?'high':'auto'} draggable={false}/>;
}

export function AnimatedHero() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoStopped, setAutoStopped] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageHidden, setPageHidden] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pointerFrame = useRef<number>(0);
  const touchStart = useRef<{x:number;y:number}|null>(null);
  const scene=scenes[active];
  const moving = !paused && !reduced && visible && !pageHidden;
  const playing = moving && !hovered && !autoStopped;
  const choose=useCallback((index:number)=>{setActive((index+scenes.length)%scenes.length);setAutoStopped(true);},[]);

  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setReduced(media.matches);
    sync();media.addEventListener('change',sync);
    const hide=()=>setPageHidden(document.hidden);
    document.addEventListener('visibilitychange',hide);
    const observer=typeof IntersectionObserver!=='undefined' ? new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.15}) : null;
    if(container.current)observer?.observe(container.current);
    return()=>{media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',hide);observer?.disconnect();cancelAnimationFrame(pointerFrame.current);};
  },[]);

  useEffect(()=>{
    if(!playing)return;
    const timer=window.setTimeout(()=>setActive(i=>(i+1)%scenes.length),8000);
    return()=>window.clearTimeout(timer);
  },[active,playing]);

  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      const next=scenes[(active+1)%scenes.length];
      [next.main,next.side,next.accent].forEach(name=>{const img=new window.Image();img.src=`/images/motion/${name}-900.webp`;});
    },1600);
    return()=>window.clearTimeout(timer);
  },[active]);

  function movePointer(event:PointerEvent<HTMLElement>){
    if(reduced||paused||event.pointerType!=='mouse'||!window.matchMedia('(pointer:fine)').matches)return;
    const rect=event.currentTarget.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width-.5;
    const y=(event.clientY-rect.top)/rect.height-.5;
    cancelAnimationFrame(pointerFrame.current);
    pointerFrame.current=requestAnimationFrame(()=>{
      stage.current?.style.setProperty('--pointer-x',`${x*24}px`);
      stage.current?.style.setProperty('--pointer-y',`${y*18}px`);
    });
  }
  function resetPointer(){setHovered(false);stage.current?.style.setProperty('--pointer-x','0px');stage.current?.style.setProperty('--pointer-y','0px');}

  return <div ref={container} className="motion-experience" data-playing={playing} data-moving={moving} data-reduced={reduced}>
    <section className={`motion-hero motion-hero--${scene.theme}`} aria-roledescription="carousel" aria-label="Discover BRIM favourites" onPointerMove={movePointer} onPointerEnter={e=>{if(e.pointerType==='mouse')setHovered(true);}} onPointerLeave={resetPointer} onFocusCapture={()=>setAutoStopped(true)} onKeyDown={e=>{if(e.target instanceof HTMLInputElement)return;if(e.key==='ArrowRight'){e.preventDefault();choose(active+1);}if(e.key==='ArrowLeft'){e.preventDefault();choose(active-1);}}}>
      <div className="motion-grain" aria-hidden="true"/>
      <span key={`ghost-${active}`} className="motion-ghost" aria-hidden="true">{scene.ghost}</span>
      <div className="motion-topline"><span>Big juicy burgers</span><span>Smashed with attitude.</span></div>
      <div key={`copy-${active}`} className="motion-copy">
        <p className="motion-eyebrow">{scene.eyebrow}</p>
        <h1 className="motion-title" id="motion-title">{scene.words.map((word,i)=><span key={word} style={{'--word-index':i} as CSSProperties}><span>{word}</span></span>)}</h1>
        <p className="motion-description">{scene.description}</p>
        <div className="motion-actions"><Link className={`button ${scene.theme==='dark'?'button--light':''}`} href={`/menu/?category=${scene.category}`}>{scene.cta}</Link><Link href="/locations/" className="motion-location"><PinIcon/>Find a BRIM</Link></div>
      </div>
      <div ref={stage} className={`motion-stage motion-stage--${scene.id}`} role="img" aria-label={`${scene.product} with BRIM sides`} onTouchStart={e=>{touchStart.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={e=>{if(!touchStart.current)return;const dx=e.changedTouches[0].clientX-touchStart.current.x;const dy=e.changedTouches[0].clientY-touchStart.current.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)choose(active+(dx<0?1:-1));touchStart.current=null;}}>
        <div className="motion-orbit" aria-hidden="true"/><div className="motion-floor" aria-hidden="true"/>
        <div className="motion-parallax" key={`food-${active}`}>
          <div className="food-actor food-actor--side"><div className="food-float"><SceneImage name={scene.side}/></div></div>
          <div className="food-actor food-actor--accent"><div className="food-float"><SceneImage name={scene.accent}/></div></div>
          <div className="food-actor food-actor--main"><div className="food-float"><SceneImage name={scene.main} priority/></div></div>
          <div className="motion-stamp" aria-hidden="true"><Star/><span>{scene.stamp[0]}<br/>{scene.stamp[1]}</span></div>
        </div>
        <div className="motion-product-caption" key={`caption-${active}`}><span>In the spotlight</span><strong>{scene.product}</strong></div>
      </div>
      <div className="motion-bottom">
        <div className="motion-flavours" role="group" aria-label="Choose a flavour">{scenes.map((item,index)=><button type="button" key={item.id} className={active===index?'selected':''} aria-pressed={active===index} aria-label={item.label} onClick={()=>choose(index)}><span>{['Burgers','Chicken','Shakes'][index]}</span><i aria-hidden="true" key={`${active}-${playing}`}/></button>)}</div>
        <div className="motion-transport"><button type="button" className="motion-next" onClick={()=>choose(active+1)}>Next flavour <span aria-hidden="true">+</span></button><button type="button" className="motion-pause" onClick={()=>{setPaused(p=>!p);setAutoStopped(false);}} disabled={reduced} aria-label={reduced?'Animations disabled by your motion preference':paused?'Play animations':'Pause animations'} aria-pressed={paused||reduced}>{paused||reduced?<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 9 6-9 6Z" fill="currentColor"/></svg>:<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12M13 4v12" stroke="currentColor" strokeWidth="2"/></svg>}</button></div>
      </div>
      <p className="visually-hidden" aria-live={playing?'off':'polite'} aria-atomic="true">{scene.label}: {scene.product}</p>
    </section>
    <div className="kinetic-strip" aria-hidden="true"><div className="kinetic-track">{[0,1,2,3].map(i=><div key={i}><span>GET SMASHED</span><Star/><span>BIG JUICY BURGERS</span><Star/></div>)}</div></div>
  </div>;
}
