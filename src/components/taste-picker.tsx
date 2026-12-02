'use client';

import Link from 'next/link';
import { useCallback, useRef, useState, type CSSProperties } from 'react';
import { FoodImage } from './food-image';
import { useScrollScene, clampProgress, headerHeight } from './use-scroll-scene';
import './taste-scroll.css';

const tastes = [
  {label:'LOAD IT UP.',name:'Loaded fries',word:'FRIES.',product:'Commando Fries',category:'brim-fries',image:'/images/menu/commando-fries.webp',width:1200,height:675,art:'fries',description:'Hot cheese sauce. Wild West Sauce. Crispy roasted onions. Go all in.'},
  {label:'GET SAUCY.',name:'Wings & tenders',word:'SAUCY.',product:'BRIM Wings',category:'wings-tenders',image:'/images/motion/wings-900.webp',width:632,height:568,art:'wings',description:'Saucy wings or golden tenders. Pick your side and get stuck in.'},
  {label:'SWEET FINISH.',name:'Shakes & desserts',word:'SWEET.',product:'BRIM Brownie Special',category:'shakes-desserts',image:'/images/menu/brim-brownie-special.webp',width:1200,height:675,art:'dessert',description:'Hot layered brownies, ice cream and chocolate sauce. Save a little room.'},
];
const ease = (value:number) => value * value * (3 - 2 * value);

export function TastePicker(){
  const [active,setActive]=useState(0);
  const [manual,setManual]=useState(false);
  const section=useRef<HTMLElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const lastScrollStep=useRef(-1);
  const manualSelection=useRef(false);
  const touchStart=useRef<{x:number;y:number}|null>(null);
  const taste=tastes[active];

  const settle=useCallback((index:number)=>{
    const element=section.current;
    if(!element)return;
    tastes.forEach((_,i)=>{
      element.style.setProperty(`--side-${i}-opacity`,i===index?'1':'0');
      element.style.setProperty(`--side-${i}-x`,'0px');
      element.style.setProperty(`--side-${i}-turn`,i===1?'-5deg':'-3deg');
    });
  },[]);

  const choose=(index:number)=>{
    const next=(index+tastes.length)%tastes.length;
    manualSelection.current=true;
    setManual(true);
    setActive(next);
    settle(next);
  };

  const update=useCallback((element:HTMLElement)=>{
    const desktop=window.matchMedia('(min-width: 1000px) and (min-height: 700px)').matches;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motion=String(desktop&&!reduced);
    if(element.dataset.sidesMotion!==motion)element.dataset.sidesMotion=motion;
    if(!desktop||reduced){
      lastScrollStep.current=-1;
      const selected=Number(element.dataset.active||0);
      settle(selected);
      return;
    }
    const rect=element.getBoundingClientRect();
    if(rect.height<=0)return;
    const header=headerHeight();
    const stageHeight=stage.current?.getBoundingClientRect().height || window.innerHeight-header;
    const progress=clampProgress((header-rect.top)/Math.max(1,rect.height-stageHeight));
    element.style.setProperty('--taste-progress',`${progress}`);
    const next=Math.min(2,Math.floor(progress*3));
    const focused=element.contains(document.activeElement);
    if(lastScrollStep.current!==next){
      lastScrollStep.current=next;
      // Do not change a focused button or menu destination beneath a keyboard user.
      if(!focused){manualSelection.current=false;setManual(false);setActive(next);}
    }
    if(manualSelection.current||focused)return;
    const first=1-ease(clampProgress((progress-.28)/.1));
    const last=ease(clampProgress((progress-.61)/.1));
    const opacity=[first,1-first-last,last];
    tastes.forEach((_,i)=>{
      const phase=Math.max(-1,Math.min(1,(progress-(i+.5)/3)*3));
      element.style.setProperty(`--side-${i}-opacity`,`${opacity[i]}`);
      element.style.setProperty(`--side-${i}-x`,`${-phase*48}px`);
      element.style.setProperty(`--side-${i}-turn`,`${-4+phase*5}deg`);
    });
  },[settle]);
  useScrollScene(section,update);

  return <section ref={section} id="on-the-side" className="taste-scroll" data-active={active} data-manual={manual} aria-labelledby="taste-heading">
    <div ref={stage} className="sides-stage">
      <div className="sides-copy">
        <header className="sides-heading">
          <p>More than a plus-one.</p>
          <h2 id="taste-heading">ON THE SIDE<br/>OF EXTRA.</h2>
        </header>
        <div className="sides-choices" role="group" aria-label="Explore sides and shakes">
          {tastes.map((item,index)=><button type="button" key={item.category} aria-pressed={active===index} aria-label={`${item.label} ${item.name}`}
            onClick={()=>choose(index)} onFocus={()=>choose(index)}>
            <span><strong>{item.label}</strong><small>{item.name}</small><span className="sides-mobile-label" aria-hidden="true">{['Fries','Wings','Sweet'][index]}</span></span>
            <span className="sides-choice-mark" aria-hidden="true">{active===index?'✓':'+'}</span>
          </button>)}
        </div>
        <p className="sides-description" aria-live={manual?'polite':'off'}>{taste.description}</p>
      </div>
      <div className="taste-visual sides-visual"
        onTouchStart={e=>{touchStart.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}}
        onTouchEnd={e=>{if(!touchStart.current)return;const dx=e.changedTouches[0].clientX-touchStart.current.x;const dy=e.changedTouches[0].clientY-touchStart.current.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)choose(active+(dx<0?1:-1));touchStart.current=null;}}
        onTouchCancel={()=>{touchStart.current=null;}}>
        <div className="sides-products">
          {tastes.map((item,index)=><div className="sides-slide" key={item.category} aria-hidden={active!==index}
            style={{'--side-opacity':`var(--side-${index}-opacity, ${index===active?1:0})`,'--side-x':`var(--side-${index}-x, 0px)`,'--side-turn':`var(--side-${index}-turn, -3deg)`} as CSSProperties}>
            <span className="sides-word" aria-hidden="true">{item.word}</span>
            <div className={`sides-art sides-art--${item.art}`}>
              <FoodImage src={item.image} alt={item.product} width={item.width} height={item.height} loading="lazy"
                sizes={item.art==='wings'?'(max-width: 760px) 85vw, 48vw':'(max-width: 760px) 135vw, 75vw'}
                {...(item.art==='wings'?{srcSet:'/images/motion/wings-480.webp 480w, /images/motion/wings-900.webp 632w'}:{})}/>
            </div>
          </div>)}
        </div>
        <div className="sides-product-footer">
          <p>{taste.product}</p>
          <Link href={`/menu/?category=${taste.category}`} className="sides-menu-link">Explore {taste.name.toLowerCase()}</Link>
        </div>
      </div>
      <div className="sides-scroll-progress" aria-hidden="true"><span/></div>
    </div>
  </section>;
}
