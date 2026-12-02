#!/usr/bin/env node
/* Component behaviour tests in jsdom. No browser, network or email submission. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'tmp', 'test-components.cjs');
fs.mkdirSync(path.dirname(output), { recursive: true });
buildSync({
  stdin: {
    contents: [
      "export { MenuExplorer } from './src/components/menu-explorer';",
      "export { LocationExplorer } from './src/components/location-explorer';",
      "export { LocationsShowcase } from './src/components/locations-showcase';",
      "export { projectPoint } from './src/components/globe-projection';",
      "export { ScrollFeast } from './src/components/scroll-feast';",
      "export { TastePicker } from './src/components/taste-picker';",
      "export { ScrollChoreography } from './src/components/scroll-choreography';",
      "export { SmoothScroll } from './src/components/smooth-scroll';",
      "export { AnimatedHero } from './src/components/animated-hero';",
      "export { EnquiryForm } from './src/components/enquiry-form';",
    ].join('\n'),
    resolveDir: root,
    loader: 'tsx',
  },
  outfile: output,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  tsconfig: path.join(root, 'tsconfig.json'),
  external: ['react', 'react-dom', 'react-dom/*', 'react/*', 'next/link'],
  loader: { '.css': 'empty' },
  logLevel: 'error',
});

const navigationWarnings = [];
const unexpectedDomErrors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', (error) => {
  if (/navigation/i.test(error.message) && /not implemented/i.test(error.message)) {
    navigationWarnings.push(error.message);
    return;
  }
  unexpectedDomErrors.push(error);
});
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://brim.test/menu/',
  pretendToBeVisual: true,
  virtualConsole,
});
for (const key of [
  'window', 'document', 'navigator', 'Window', 'Element', 'HTMLElement', 'HTMLInputElement', 'HTMLAnchorElement',
  'HTMLTextAreaElement', 'HTMLFormElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent',
  'PopStateEvent', 'FormData', 'MutationObserver', 'getComputedStyle',
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: key === 'window' ? dom.window : dom.window[key],
  });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.self = dom.window;
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
globalThis.fetch = () => { throw new Error('Network access is forbidden in component tests.'); };
dom.window.fetch = globalThis.fetch;

// Import only after the DOM is established: ReactDOM detects it at module load.
const React = require('react');
const { render, fireEvent, cleanup, act } = require('@testing-library/react');
const { MenuExplorer, LocationExplorer, LocationsShowcase, projectPoint, EnquiryForm, AnimatedHero, ScrollFeast, TastePicker, ScrollChoreography, SmoothScroll } = require(output);
let reducedPreference = false;
let desktopMotionScene = true;
dom.window.matchMedia = (query) => ({ matches: query.includes('reduced-motion') ? reducedPreference : query.includes('min-width') ? desktopMotionScene : true, media: query, addEventListener() {}, removeEventListener() {} });

let passed = 0;
function test(name, run) {
  cleanup();
  try {
    run();
    assert.equal(unexpectedDomErrors.length, 0, 'Unexpected jsdom errors');
    passed += 1;
    console.log(`PASS ${name}`);
  } finally {
    cleanup();
  }
}
function setUrl(url) {
  dom.reconfigure({ url: `https://brim.test${url}` });
}
function renderComponent(component, props) {
  return render(React.createElement(component, props));
}
function immediateFrames(run) {
  const original = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = callback => { callback(0); return 0; };
  try { run(); } finally { cleanup(); globalThis.requestAnimationFrame = original; }
}
function measuredSection(element, height = 2000) {
  let top = 88;
  element.getBoundingClientRect = () => ({top,height,left:0,right:1400,bottom:top+height,width:1400,x:0,y:top,toJSON(){}});
  return progress => { top = 88 - progress * (height - dom.window.innerHeight + 88); };
}

function measuredHero(view, heroHeight=680, trackHeight=2000) {
  const hero=view.getByRole('region',{name:'Discover BRIM favourites'});
  const track=view.container.querySelector('.hero-scroll-track');
  let top=88;
  hero.getBoundingClientRect=()=>({top:88,height:heroHeight,bottom:88+heroHeight,left:0,right:1400,width:1400,x:0,y:88,toJSON(){}});
  track.getBoundingClientRect=()=>({top,height:trackHeight,bottom:top+trackHeight,left:0,right:1400,width:1400,x:0,y:top,toJSON(){}});
  return {hero,scroll:progress=>{top=88-progress*(trackHeight-heroHeight);fireEvent.scroll(dom.window);}};
}

try {

  test('Globe branch choices update the pin, address, directions and branch destination together', () => {
    const view=renderComponent(LocationsShowcase);
    assert.equal(view.getByRole('group',{name:'Choose your BRIM location'}).querySelectorAll('button').length,6);
    assert.ok(view.getByRole('img',{name:/Hemel Hempstead/}));
    const svg=view.container.querySelector('.locations-globe');
    const firstPin=svg.querySelector('.globe-marker').getAttribute('transform');
    fireEvent.click(view.getByRole('button',{name:/Edinburgh/}));
    assert.ok(view.getByRole('img',{name:/Edinburgh/}));
    assert.ok(view.getByText('99 Nicolson Street, Edinburgh, EH8 9BY'));
    assert.notEqual(svg.querySelector('.globe-marker').getAttribute('transform'),firstPin);
    assert.equal(svg.querySelector('.globe-city-label text').textContent,'Edinburgh');
    assert.equal(view.getByRole('button',{name:'UK close-up'}).getAttribute('aria-pressed'),'true');
    assert.match(view.getByRole('link',{name:/Get directions/}).href,/destination=55.94473,-3.18407/);
    assert.match(view.getByRole('link',{name:'Branch details'}).href,/branch=uk-edinburgh/);
    assert.equal(view.queryByRole('button',{name:/Leicester/}),null);
    assert.equal(view.getByRole('button',{name:/Edinburgh/}).getAttribute('aria-pressed'),'true');
  });

  test('City flights zoom into the UK, cancel stale selections and keep the chosen view on scroll', () => {
    const originalRAF=globalThis.requestAnimationFrame,originalCancel=globalThis.cancelAnimationFrame;
    const frames=new Map();let id=0;
    globalThis.requestAnimationFrame=callback=>{frames.set(++id,callback);return id;};
    globalThis.cancelAnimationFrame=key=>frames.delete(key);
    const tick=time=>act(()=>{const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback(time));});
    try {
      const view=renderComponent(LocationsShowcase);
      const svg=view.container.querySelector('.locations-globe');
      fireEvent.click(view.getByRole('button',{name:/Edinburgh/}));
      tick(0);tick(410);
      assert.ok(Number(svg.dataset.zoom)>1&&Number(svg.dataset.zoom)<9.4);
      fireEvent.click(view.getByRole('button',{name:/Luton/}));
      assert.equal(frames.size,1,'An earlier flight must be cancelled');
      tick(500);tick(1400);
      assert.equal(svg.dataset.zoom,'9.40');
      assert.equal(svg.querySelector('.globe-city-label text').textContent,'Luton');
      const pin=svg.querySelector('.globe-marker').getAttribute('transform');
      fireEvent.scroll(dom.window);tick(1500);
      assert.equal(svg.dataset.zoom,'9.40');
      assert.equal(svg.querySelector('.globe-marker').getAttribute('transform'),pin);
      fireEvent.click(view.getByRole('button',{name:'World'}));
      tick(1600);tick(2500);
      assert.equal(svg.dataset.zoom,'1.00');
      reducedPreference=true;
      fireEvent.change(view.getByRole('combobox',{name:'Choose your BRIM'}),{target:{value:'uk-high-barnet'}});
      assert.equal(svg.dataset.zoom,'9.40');
      assert.equal(frames.size,0,'Reduced motion must settle without an animation loop');
      assert.equal(svg.querySelector('.globe-city-label text').textContent,'High Barnet');
    } finally {cleanup();reducedPreference=false;globalThis.requestAnimationFrame=originalRAF;globalThis.cancelAnimationFrame=originalCancel;}
  });

  test('Globe follows scroll, reverses exactly, and respects reduced motion', () => immediateFrames(() => {
    const view=renderComponent(LocationsShowcase);
    const section=view.getByRole('region',{name:/YOUR WORLD/});
    let top=500;
    section.getBoundingClientRect=()=>({top,height:1200,bottom:top+1200});
    fireEvent.scroll(dom.window);
    const svg=view.container.querySelector('.locations-globe');
    const land=()=>[...svg.querySelectorAll('path')].map(p=>p.getAttribute('d')).join('|');
    const initial=land();
    top=-200;fireEvent.scroll(dom.window);
    assert.notEqual(land(),initial);
    top=500;fireEvent.scroll(dom.window);
    assert.equal(land(),initial);
    reducedPreference=true;
    try {
      fireEvent.scroll(dom.window);const reduced=land();
      top=-500;fireEvent.scroll(dom.window);
      assert.equal(land(),reduced);
    } finally {reducedPreference=false;}
  }));

  test('Globe projection puts UK branches on the visible hemisphere and hides the opposite side', () => {
    for(const longitude of [-43,-22,-1])for(const [lng,lat] of [[-.47157,51.74494],[-3.18407,55.94473]]) {
      const p=projectPoint(lng,lat,longitude,38);
      assert.ok(p.z>0);
      assert.ok(Math.hypot(p.x-320,p.y-320)<=265.001);
    }
    assert.ok(projectPoint(158,-38,-22,38).z<0);
  });

  test('Animated hero starts on beef and routes each flavour correctly', () => {
    setUrl('/');
    const view=renderComponent(AnimatedHero);
    assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
    assert.match(view.getByRole('link',{name:'Meet the burgers'}).href,/category=beef-burgers/);
    fireEvent.click(view.getByRole('button',{name:'Crispy chicken'}));
    assert.equal(view.getByRole('button',{name:'Crispy chicken'}).getAttribute('aria-pressed'),'true');
    assert.match(view.getByRole('link',{name:'Find your crunch'}).href,/category=chicken-burgers/);
    assert.equal(view.container.querySelector('.motion-experience').dataset.playing,'false');
    assert.equal(view.container.querySelector('.motion-experience').dataset.moving,'true');
    fireEvent.click(view.getByRole('button',{name:'Shakes'}));
    assert.match(view.getByRole('link',{name:'Shake things up'}).href,/category=shakes-desserts/);
  });

  test('Hero stays on the selected flavour without autoplay or playback controls', () => {
    const { mock } = require('node:test');
    mock.timers.enable({apis:['setTimeout']});
    try {
      const view=renderComponent(AnimatedHero);
      act(()=>mock.timers.tick(30000));
      assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
      fireEvent.click(view.getByRole('button',{name:'Crispy chicken'}));
      act(()=>mock.timers.tick(30000));
      assert.equal(view.getByRole('button',{name:'Crispy chicken'}).getAttribute('aria-pressed'),'true');
      assert.equal(view.queryByRole('button',{name:/Replay|Pause|Play animations|Next flavour|Explore layers/}),null);
      assert.equal(view.container.querySelector('.floating-ingredients,.motion-stamp,.hero-stage-ring,.motion-type-scroll--outline,.kinetic-strip'),null);
      assert.equal(view.getByRole('link',{name:'Skip to menu'}).getAttribute('href'),'#on-the-menu');
    } finally { cleanup(); mock.timers.reset(); }
  });

  test('Horizontal swipe changes flavour while vertical gestures leave it selected', () => {
    const view=renderComponent(AnimatedHero);
    const stage=view.getByRole('img',{name:/The BRIM Burger/});
    fireEvent.touchStart(stage,{touches:[{clientX:200,clientY:100}]});
    fireEvent.touchEnd(stage,{changedTouches:[{clientX:190,clientY:220}]});
    assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
    fireEvent.touchStart(stage,{touches:[{clientX:250,clientY:100}]});
    fireEvent.touchEnd(stage,{changedTouches:[{clientX:100,clientY:110}]});
    assert.equal(view.getByRole('button',{name:'Crispy chicken'}).getAttribute('aria-pressed'),'true');
    fireEvent.touchStart(stage,{touches:[{clientX:100,clientY:100}]});
    fireEvent.touchEnd(stage,{changedTouches:[{clientX:250,clientY:110}]});
    assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
  });

  test('Keyboard flavour navigation wraps and updates the menu destination', () => {
    const view=renderComponent(AnimatedHero);
    const hero=view.getByRole('region',{name:'Discover BRIM favourites'});
    fireEvent.keyDown(hero,{key:'ArrowLeft'});
    assert.equal(view.getByRole('button',{name:'Shakes'}).getAttribute('aria-pressed'),'true');
    assert.match(view.getByRole('link',{name:'Shake things up'}).href,/category=shakes-desserts/);
    fireEvent.keyDown(hero,{key:'ArrowRight'});
    assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
  });

  test('Ingredient labels follow the selected flavour and fade before the close-up', () => immediateFrames(() => {
    const view=renderComponent(AnimatedHero);
    const {hero,scroll}=measuredHero(view);
    scroll(0);
    assert.equal(Number(hero.style.getPropertyValue('--ingredient-labels')),1);
    scroll(.2);
    const pose=hero.style.cssText;
    const labelOpacity=Number(hero.style.getPropertyValue('--ingredient-labels'));
    assert.ok(labelOpacity>0&&labelOpacity<1);
    for(const [name,ingredients] of [
      ['Beef burgers',['Seeded brioche','Double cheese','Smashed beef']],
      ['Crispy chicken',['Seeded brioche','Monterey Jack','Crispy chicken']],
      ['Shakes',['Whipped cream','Cookie pieces','Vanilla shake']],
    ]){
      fireEvent.click(view.getByRole('button',{name}));
      assert.deepEqual([...view.container.querySelectorAll('.hero-ingredient-label>span')].map(el=>el.textContent),ingredients);
      assert.equal(hero.style.cssText,pose,'Selecting a flavour must preserve the current scroll pose');
      assert.ok(view.getByRole('img',{name:new RegExp(ingredients.join(', '))}));
    }
    scroll(.5);
    assert.equal(Number(hero.style.getPropertyValue('--ingredient-labels')),0);
    assert.equal(Number(hero.style.getPropertyValue('--hero-focus')),0);
    scroll(1);
    assert.equal(Number(hero.style.getPropertyValue('--hero-focus')),1);
    scroll(.2);
    assert.equal(hero.style.cssText,pose);
  }));

  test('Rapid flavour choices leave one current product without outgoing playback', () => {
    const view=renderComponent(AnimatedHero);
    fireEvent.click(view.getByRole('button',{name:'Crispy chicken'}));
    fireEvent.click(view.getByRole('button',{name:'Shakes'}));
    assert.equal(view.getByRole('button',{name:'Shakes'}).getAttribute('aria-pressed'),'true');
    assert.equal(view.container.querySelectorAll('.hero-current-scene').length,1);
    assert.equal(view.container.querySelectorAll('.hero-outgoing').length,0);
    assert.equal(view.container.querySelectorAll('.burger-assembly,.chicken-assembly').length,0);
    assert.ok(view.container.querySelector('.shake-assembly'));
  });

  test('Reduced motion keeps an assembled product and usable flavour and menu controls', () => immediateFrames(() => {
    reducedPreference=true;
    try {
      const view=renderComponent(AnimatedHero);
      const {hero,scroll}=measuredHero(view);
      scroll(.6);
      assert.equal(view.container.querySelector('.motion-experience').dataset.moving,'false');
      assert.equal(Number(hero.style.getPropertyValue('--layer-open')),0);
      assert.equal(Number(hero.style.getPropertyValue('--cheese-melt')),0);
      assert.equal(parseFloat(hero.style.getPropertyValue('--hero-art-y')),0);
      assert.equal(Number(hero.style.getPropertyValue('--hero-art-scale')),1);
      fireEvent.keyDown(hero,{key:'ArrowLeft'});
      assert.equal(view.getByRole('button',{name:'Shakes'}).getAttribute('aria-pressed'),'true');
      const pose=hero.style.cssText;
      scroll(.9);
      assert.equal(hero.style.cssText,pose);
      assert.equal(Number(hero.style.getPropertyValue('--ingredient-labels')),0);
      assert.equal(Number(hero.style.getPropertyValue('--hero-focus')),0);
      assert.match(view.getByRole('link',{name:'Shake things up'}).href,/category=shakes-desserts/);
    } finally {reducedPreference=false;}
  }));

  test('Editorial taste selector changes the photo and menu destination', () => {
    const view=renderComponent(TastePicker);
    assert.match(view.getByRole('link',{name:/Explore loaded fries/}).href,/category=brim-fries/);
    fireEvent.click(view.getByRole('button',{name:/SWEET FINISH/}));
    assert.ok(view.getByRole('img',{name:'BRIM Brownie Special'}));
    assert.match(view.getByRole('link',{name:/Explore shakes/}).href,/category=shakes-desserts/);
    fireEvent.focus(view.getByRole('button',{name:/GET SAUCY/}));
    assert.ok(view.getByRole('img',{name:'BRIM Wings'}));
    assert.match(view.getByRole('link',{name:/Explore wings/}).href,/category=wings-tenders/);
  });
  test('Burger close-up crosses the screen with scroll and returns to the same pose', () => {
    const savedRAF=globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame=(callback)=>{callback(0);return 0;};
    try {
      const view=renderComponent(ScrollFeast);
      const section=view.getByRole('region',{name:'The BRIM experience'});
      let top=88;
      section.getBoundingClientRect=()=>({top,height:2000,left:0,right:1400,bottom:top+2000,width:1400,x:0,y:top,toJSON(){}});
      section.querySelector('.feast-sticky').getBoundingClientRect=()=>({top:88,height:600,bottom:688,left:0,right:1400,width:1400,x:0,y:88,toJSON(){}});
      fireEvent.scroll(dom.window);
      const initial=section.style.cssText;
      assert.equal(section.dataset.feastMotion,'true');
      assert.equal(section.style.getPropertyValue('--feast-progress'),'0');
      assert.equal(section.style.getPropertyValue('--feast-opening'),'1');
      assert.equal(section.style.getPropertyValue('--feast-ending'),'0');
      top=88-(2000-600)/2;
      fireEvent.scroll(dom.window);
      const midway=section.style.cssText;
      const halfway=Number(section.style.getPropertyValue('--feast-progress'));
      assert.ok(halfway>.4 && halfway<.6, 'Burger should cross the centre midway through scrolling');
      assert.ok(Number(section.style.getPropertyValue('--feast-zoom'))>1);
      assert.equal(section.style.getPropertyValue('--feast-opening'),'0');
      assert.equal(section.style.getPropertyValue('--feast-ending'),'0');
      top=-3000;
      fireEvent.scroll(dom.window);
      assert.equal(section.style.getPropertyValue('--feast-progress'),'1');
      assert.equal(section.style.getPropertyValue('--feast-zoom'),'1');
      assert.equal(section.style.getPropertyValue('--feast-ending'),'1');
      top=88-(2000-600)/2;
      fireEvent.scroll(dom.window);
      assert.equal(section.style.cssText,midway);
      top=88;
      fireEvent.scroll(dom.window);
      assert.equal(section.style.cssText,initial);
      const photo=view.getByRole('img',{name:/The BRIM Burger/});
      assert.equal(photo.getAttribute('src'),'/images/motion/burger-900.webp');
      assert.match(photo.getAttribute('srcset'),/burger-480.webp 480w/);
      const destination=new URL(view.getByRole('link',{name:'Find your favourite'}).href);
      assert.equal(destination.pathname.replace(/\/$/,''),'/menu');
      assert.equal(destination.searchParams.get('category'),'beef-burgers');
      assert.ok(section.querySelector('.feast-sticky .feast-product'));
      const firstPose=section.style.cssText;
      fireEvent.pointerMove(section,{clientX:1200,clientY:400});
      assert.equal(section.style.cssText,firstPose,'Pointer movement should not change the scroll pose');
    } finally {cleanup();globalThis.requestAnimationFrame=savedRAF;}
  });
  test('Reduced motion shows the complete burger composition without a pinned track', () => {
    reducedPreference=true;
    try {
      const view=renderComponent(ScrollFeast);
      const section=view.getByRole('region',{name:'The BRIM experience'});
      assert.equal(section.dataset.feastMotion,'false');
      assert.equal(section.style.getPropertyValue('--feast-progress'),'1');
      assert.equal(section.style.getPropertyValue('--feast-ending'),'1');
      assert.equal(section.style.getPropertyValue('--feast-zoom'),'1');
      assert.match(view.getByRole('link',{name:'Find your favourite'}).href,/menu/);
    } finally {reducedPreference=false;}
  });

  test('Burger starts open, closes as you scroll, and reverses to the same pose', () => immediateFrames(() => {
    const view=renderComponent(AnimatedHero);
    const {hero,scroll}=measuredHero(view);
    scroll(0);
    const start=hero.style.cssText;
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')),1);
    assert.equal(Number(hero.style.getPropertyValue('--cheese-melt')),0);
    scroll(.3);
    const early=hero.style.cssText;
    const earlyOpen=Number(hero.style.getPropertyValue('--layer-open'));
    const earlyMelt=Number(hero.style.getPropertyValue('--cheese-melt'));
    assert.ok(earlyOpen>0&&earlyOpen<1);
    assert.ok(earlyMelt>0&&earlyMelt<1);
    scroll(.6);
    assert.ok(Number(hero.style.getPropertyValue('--layer-open'))<earlyOpen);
    assert.ok(Number(hero.style.getPropertyValue('--cheese-melt'))>earlyMelt);
    assert.ok(Number(hero.style.getPropertyValue('--hero-art-scale'))<1);
    scroll(.9);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')),0);
    assert.equal(Number(hero.style.getPropertyValue('--cheese-melt')),1);
    assert.ok(Number(hero.style.getPropertyValue('--hero-art-scale'))>1);
    assert.ok(Number(hero.style.getPropertyValue('--hero-art-scale'))<1.08);
    scroll(1);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')),0);
    assert.equal(Number(hero.style.getPropertyValue('--hero-art-scale')),1.08);
    assert.ok(parseFloat(hero.style.getPropertyValue('--layer-shadow-blur'))<parseFloat(start.match(/--layer-shadow-blur:\s*([^;]+)/)[1]));
    scroll(.3);
    assert.equal(hero.style.cssText,early,'Returning to the same position must restore the same pose');
    scroll(0);
    assert.equal(hero.style.cssText,start);
    assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
  }));

  test('Scroll pose stays still over time and ignores incidental pointer movement', () => immediateFrames(() => {
    const {mock}=require('node:test');
    mock.timers.enable({apis:['setTimeout']});
    try {
      const view=renderComponent(AnimatedHero);
      const {hero,scroll}=measuredHero(view);
      scroll(.55);
      const pose=hero.style.cssText;
      act(()=>mock.timers.tick(30000));
      const event=new dom.window.Event('pointermove',{bubbles:true});
      Object.defineProperties(event,{pointerType:{value:'mouse'},clientX:{value:1000},clientY:{value:0}});
      fireEvent(hero,event);
      assert.equal(hero.style.cssText,pose);
      assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
    } finally {cleanup();mock.timers.reset();}
  }));

  test('Hero progress clamps at both ends and uses the measured sticky height', () => immediateFrames(() => {
    const view=renderComponent(AnimatedHero);
    const {hero,scroll}=measuredHero(view,530,2000);
    scroll(-.5);
    assert.equal(Number(hero.style.getPropertyValue('--hero-progress')),0);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')),1);
    scroll(.5);
    assert.ok(Math.abs(Number(hero.style.getPropertyValue('--hero-progress'))-.5)<.0001);
    scroll(1.5);
    assert.equal(Number(hero.style.getPropertyValue('--hero-progress')),1);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')),0);
    assert.equal(Number(hero.style.getPropertyValue('--cheese-melt')),1);
    reducedPreference=true;
    try {
      fireEvent.scroll(dom.window);
      assert.equal(Number(hero.style.getPropertyValue('--cheese-melt')),0);
      assert.equal(Number(hero.style.getPropertyValue('--hero-art-scale')),1);
    } finally {reducedPreference=false;}
  }));

  test('Desktop side showcase follows scroll and keeps focused menu choices stable', () => immediateFrames(() => {
    const view=renderComponent(TastePicker);
    const section=view.getByRole('region',{name:/ON THE/});
    const progress=measuredSection(section);
    progress(.05);fireEvent.scroll(dom.window);
    assert.ok(view.getByRole('img',{name:'Commando Fries'}));
    progress(.33);fireEvent.scroll(dom.window);
    const blend=section.style.cssText;
    const firstOpacity=Number(section.style.getPropertyValue('--side-0-opacity'));
    const nextOpacity=Number(section.style.getPropertyValue('--side-1-opacity'));
    assert.ok(firstOpacity>0&&firstOpacity<1);
    assert.ok(nextOpacity>0&&nextOpacity<1);
    assert.ok(Math.abs(firstOpacity+nextOpacity-1)<.001,'Transition must keep a visible product throughout');
    progress(.45);fireEvent.scroll(dom.window);
    assert.ok(view.getByRole('img',{name:'BRIM Wings'}));
    progress(.85);fireEvent.scroll(dom.window);
    assert.ok(view.getByRole('img',{name:'BRIM Brownie Special'}));
    progress(.33);fireEvent.scroll(dom.window);
    assert.equal(section.style.cssText,blend,'Reverse scroll must restore the same blend and pose');
    act(()=>view.getByRole('button',{name:/LOAD IT UP/}).focus());
    progress(.4);fireEvent.scroll(dom.window);
    assert.ok(view.getByRole('img',{name:'Commando Fries'}));
    assert.match(view.getByRole('link',{name:/Explore loaded fries/}).href,/category=brim-fries/);
    act(()=>document.activeElement.blur());
    progress(.9);fireEvent.scroll(dom.window);
    assert.ok(view.getByRole('img',{name:'BRIM Brownie Special'}));
    progress(.05);fireEvent.scroll(dom.window);
    assert.ok(view.getByRole('img',{name:'Commando Fries'}));
  }));

  test('Mobile and reduced-motion side choices do not change on page scrolling', () => immediateFrames(() => {
    desktopMotionScene=false;
    try {
      const view=renderComponent(TastePicker);
      const progress=measuredSection(view.getByRole('region',{name:/ON THE/}));
      progress(.9);fireEvent.scroll(dom.window);
      assert.ok(view.getByRole('img',{name:'Commando Fries'}));
      desktopMotionScene=true;reducedPreference=true;
      fireEvent.scroll(dom.window);
      assert.ok(view.getByRole('img',{name:'Commando Fries'}));
      fireEvent.click(view.getByRole('button',{name:/GET SAUCY/}));
      assert.ok(view.getByRole('img',{name:'BRIM Wings'}));
    } finally {desktopMotionScene=true;reducedPreference=false;}
  }));

  test('Side showcase supports horizontal swipes without capturing vertical swipes', () => {
    desktopMotionScene=false;
    try {
      const view=renderComponent(TastePicker);
      const visual=view.container.querySelector('.taste-visual');
      fireEvent.touchStart(visual,{touches:[{clientX:250,clientY:100}]});
      fireEvent.touchEnd(visual,{changedTouches:[{clientX:230,clientY:250}]});
      assert.ok(view.getByRole('img',{name:'Commando Fries'}));
      fireEvent.touchStart(visual,{touches:[{clientX:250,clientY:100}]});
      fireEvent.touchEnd(visual,{changedTouches:[{clientX:100,clientY:110}]});
      assert.ok(view.getByRole('img',{name:'BRIM Wings'}));
      fireEvent.touchStart(visual,{touches:[{clientX:100,clientY:100}]});
      fireEvent.touchEnd(visual,{changedTouches:[{clientX:250,clientY:110}]});
      assert.ok(view.getByRole('img',{name:'Commando Fries'}));
    } finally {desktopMotionScene=true;}
  });

  test('Reveal observer preserves visible content, reveals on focus, and cleans up on navigation', () => {
    const original=globalThis.IntersectionObserver;
    const observers=[];
    globalThis.IntersectionObserver=class {
      constructor(callback){this.callback=callback;this.disconnected=false;observers.push(this);}
      observe(){} unobserve(){} disconnect(){this.disconnected=true;}
    };
    const fixture=document.createElement('div');
    fixture.innerHTML='<div class="editorial-home"><div data-reveal id="already-visible">Visible</div><div data-reveal id="upcoming"><button>Focusable</button></div></div><footer class="site-footer"><div class="footer-brand">BRIM</div></footer>';
    document.body.append(fixture);
    const visible=fixture.querySelector('#already-visible');
    const upcoming=fixture.querySelector('#upcoming');
    const logo=fixture.querySelector('.footer-brand');
    visible.getBoundingClientRect=()=>({top:100});
    upcoming.getBoundingClientRect=logo.getBoundingClientRect=()=>({top:3000});
    try {
      renderComponent(ScrollChoreography);
      assert.equal(visible.dataset.revealed,'true');
      assert.equal(visible.dataset.revealReady,undefined);
      assert.equal(upcoming.dataset.revealReady,'true');
      act(()=>upcoming.querySelector('button').focus());
      assert.equal(upcoming.dataset.revealed,'true');
      act(()=>observers[0].callback([{target:logo,isIntersecting:true}]));
      assert.equal(logo.dataset.revealed,'true');
      cleanup();
      assert.equal(logo.dataset.revealReady,undefined);
      assert.equal(upcoming.dataset.revealed,undefined);
      assert.ok(observers[0].disconnected);
    } finally {cleanup();fixture.remove();globalThis.IntersectionObserver=original;}
  });

  test('Scroll scenes skip offscreen scroll work and settle after leaving the viewport', () => immediateFrames(() => {
    const original=globalThis.IntersectionObserver;
    let observer;
    globalThis.IntersectionObserver=class {
      constructor(callback){this.callback=callback;observer=this;} observe(){} unobserve(){} disconnect(){}
    };
    try {
      const view=renderComponent(ScrollFeast);
      const section=view.getByRole('region',{name:'The BRIM experience'});
      let reads=0;
      section.getBoundingClientRect=()=>{reads++;return {top:-2500,height:2000,bottom:-500};};
      act(()=>observer.callback([{isIntersecting:false}]));
      assert.equal(section.style.getPropertyValue('--feast-progress'),'1');
      const lastReads=reads;
      fireEvent.scroll(dom.window);fireEvent.scroll(dom.window);
      assert.equal(reads,lastReads);
      act(()=>observer.callback([{isIntersecting:true}]));
      fireEvent.scroll(dom.window);
      assert.ok(reads>lastReads);
    } finally {cleanup();globalThis.IntersectionObserver=original;}
  }));

  test('All three hero flavours retain complete food assets and three ingredient callouts', () => {
    const view=renderComponent(AnimatedHero);
    for(const [name,selector,count] of [['Beef burgers','.burger-layer',4],['Crispy chicken','.chicken-layer',4],['Shakes','.shake-layer',3]]){
      fireEvent.click(view.getByRole('button',{name}));
      assert.equal(view.container.querySelectorAll(selector).length,count);
      assert.equal(view.container.querySelectorAll('.hero-ingredient-label').length,3);
      for(const img of view.container.querySelectorAll('.motion-stage img')){
        assert.ok(fs.existsSync(path.join(root,'public',img.getAttribute('src'))),'Missing assembly asset '+img.getAttribute('src'));
      }
    }
  });

  test('Smooth wheel scrolling interpolates distance and leaves zoom, forms and dialogs native', () => {
    const originalRAF=globalThis.requestAnimationFrame, originalCancel=globalThis.cancelAnimationFrame;
    const originalRO=globalThis.ResizeObserver, originalScroll=dom.window.scrollTo;
    const oldHeight=Object.getOwnPropertyDescriptor(document.documentElement,'scrollHeight');
    const frames=new Map();let id=0;
    globalThis.ResizeObserver=class {observe(){}unobserve(){}disconnect(){}};
    globalThis.requestAnimationFrame=callback=>{frames.set(++id,callback);return id;};
    globalThis.cancelAnimationFrame=key=>frames.delete(key);
    Object.defineProperty(document.documentElement,'scrollHeight',{configurable:true,value:4000});
    document.documentElement.scrollTop=0;
    dom.window.scrollTo=options=>{document.documentElement.scrollTop=options.top||0;dom.window.scrollY=options.top||0;};
    const tick=time=>act(()=>{const batch=[...frames.values()];frames.clear();batch.forEach(callback=>callback(time));});
    const wheel=(target,options={})=>{const event=new dom.window.WheelEvent('wheel',{deltaY:240,bubbles:true,cancelable:true,...options});act(()=>target.dispatchEvent(event));return event;};
    const textarea=document.createElement('textarea');const dialog=document.createElement('dialog');
    document.body.append(textarea,dialog);
    try {
      renderComponent(SmoothScroll);
      assert.ok(document.documentElement.classList.contains('lenis'));
      assert.ok(wheel(document.body).defaultPrevented);
      tick(16);tick(32);tick(48);
      const early=document.documentElement.scrollTop;
      assert.ok(early>0&&early<240,'Wheel should interpolate instead of jumping');
      for(let time=64;time<=1200;time+=16)tick(time);
      assert.ok(document.documentElement.scrollTop>239&&document.documentElement.scrollTop<=240);
      assert.equal(wheel(document.body,{ctrlKey:true}).defaultPrevented,false);
      assert.equal(wheel(document.body,{shiftKey:true}).defaultPrevented,false);
      assert.equal(wheel(textarea).defaultPrevented,false);
      dialog.setAttribute('open','');
      assert.equal(wheel(dialog).defaultPrevented,false);
      cleanup();
      assert.equal(document.documentElement.classList.contains('lenis'),false);
      assert.equal(wheel(document.body).defaultPrevented,false);
    } finally {
      cleanup();textarea.remove();dialog.remove();document.documentElement.scrollTop=0;dom.window.scrollY=0;
      globalThis.requestAnimationFrame=originalRAF;globalThis.cancelAnimationFrame=originalCancel;
      globalThis.ResizeObserver=originalRO;dom.window.scrollTo=originalScroll;
      if(oldHeight)Object.defineProperty(document.documentElement,'scrollHeight',oldHeight);else delete document.documentElement.scrollHeight;
    }
  });

  test('Smooth scrolling is not installed for reduced motion or touch-only pointers', () => {
    const originalMedia=dom.window.matchMedia;
    try {
      reducedPreference=true;
      renderComponent(SmoothScroll);
      assert.equal(document.documentElement.classList.contains('lenis'),false);
      cleanup();reducedPreference=false;
      dom.window.matchMedia=query=>({...originalMedia(query),matches:query.includes('pointer')?false:originalMedia(query).matches});
      renderComponent(SmoothScroll);
      assert.equal(document.documentElement.classList.contains('lenis'),false);
    } finally {cleanup();reducedPreference=false;dom.window.matchMedia=originalMedia;}
  });

  test('Menu initially exposes all 51 products', () => {
    setUrl('/menu/');
    const view = renderComponent(MenuExplorer);
    assert.equal(view.getAllByRole('article').length, 51);
    assert.equal(view.getByRole('button', { name: /^Everything/ }).getAttribute('aria-pressed'), 'true');
    assert.ok(view.getByText('51 items'));
  });

  test('Menu search finds Oklahoma, handles empty results and resets', () => {
    setUrl('/menu/');
    const view = renderComponent(MenuExplorer);
    const search = view.getByRole('searchbox', { name: 'Search the menu' });
    fireEvent.change(search, { target: { value: 'oklahoma' } });
    assert.equal(view.getAllByRole('article').length, 1);
    assert.ok(view.getByRole('heading', { name: 'Oklahoma Onion Smash' }));
    fireEvent.change(search, { target: { value: 'no-such-burger-xyz' } });
    assert.equal(view.queryAllByRole('article').length, 0);
    assert.ok(view.getByRole('heading', { name: 'No bites found.' }));
    fireEvent.click(view.getByRole('button', { name: 'Show everything' }));
    assert.equal(search.value, '');
    assert.equal(view.getAllByRole('article').length, 51);
  });

  test('Menu category deep link selects the eight beef burgers', () => {
    setUrl('/menu/?category=beef-burgers');
    const view = renderComponent(MenuExplorer);
    assert.equal(view.getAllByRole('article').length, 8);
    assert.equal(view.getByRole('button', { name: 'Beef Burgers' }).getAttribute('aria-pressed'), 'true');
    fireEvent.click(view.getByRole('button', { name: /^Everything/ }));
    assert.equal(view.getAllByRole('article').length, 51);
  });

  test('Location deep link and branch selection update details and URL', () => {
    setUrl('/locations/?branch=uk-edinburgh');
    const view = renderComponent(LocationExplorer);
    assert.ok(view.getByRole('heading',{name:/FIND YOUR/,level:1}));
    assert.ok(view.getByRole('img',{name:/Globe highlighting Edinburgh/}));
    assert.equal(view.container.querySelector('.locations-globe').dataset.zoom,'9.40');
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
    assert.ok(view.getByText('99 Nicolson Street, Edinburgh, EH8 9BY'));
    fireEvent.click(view.getByRole('button', { name: /^Luton/ }));
    assert.ok(view.getByRole('heading', { name: 'Luton', level: 2 }));
    assert.ok(view.getByText('32 Kimpton Rd, Luton, LU2 0SX'));
    assert.equal(new URL(dom.window.location.href).searchParams.get('branch'), 'uk-luton');
    const directions = view.getByRole('link', { name: /^Get directions/ });
    assert.match(directions.href, /destination=51\.8749,-0\.3982/);
  });

  test('Coming-soon restaurants do not offer misleading directions', () => {
    setUrl('/locations/');
    const view = renderComponent(LocationExplorer);
    fireEvent.click(view.getByRole('button', { name: /^Ilford Lane/ }));
    assert.ok(view.getByRole('heading', { name: 'Ilford Lane', level: 2 }));
    assert.equal(view.queryByRole('link', { name: /^Get directions/ }), null);
    assert.ok(view.getByText(/Opening details will be announced soon/));
  });

  test('Location selection follows a valid browser-history query change', () => {
    setUrl('/locations/?branch=uk-luton');
    const view = renderComponent(LocationExplorer);
    act(() => {
      dom.window.history.replaceState(dom.window.history.state, '', '/locations/?branch=uk-edinburgh');
      dom.window.dispatchEvent(new dom.window.PopStateEvent('popstate'));
    });
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
  });

  test('Whitespace-only name/message show validation and create no draft', () => {
    setUrl('/contact/');
    const view = renderComponent(EnquiryForm);
    const name = view.getByLabelText(/Your name/);
    const message = view.getByLabelText(/Your message/);
    fireEvent.change(name, { target: { value: '   ' } });
    fireEvent.change(view.getByLabelText(/Email address/), { target: { value: 'guest@example.com' } });
    fireEvent.change(message, { target: { value: '               ' } });
    fireEvent.submit(view.container.querySelector('form'));
    assert.equal(name.validity.customError, true);
    assert.equal(message.validity.customError, true);
    assert.match(name.validationMessage, /enter your name/i);
    assert.match(message.validationMessage, /at least 10 characters/i);
    assert.equal(view.queryByRole('status'), null);
    fireEvent.input(name, { target: { value: 'Ayesha Khan' } });
    fireEvent.input(message, { target: { value: 'I would like to ask about a restaurant visit.' } });
    assert.equal(name.validity.customError, false);
    assert.equal(message.validity.customError, false);
  });

  test('Valid enquiry prepares encoded email draft without sending', () => {
    setUrl('/contact/');
    const view = renderComponent(EnquiryForm);
    fireEvent.change(view.getByLabelText(/Your name/), { target: { value: 'Ayesha & Ali' } });
    fireEvent.change(view.getByLabelText(/Email address/), { target: { value: 'ayesha@example.com' } });
    fireEvent.change(view.getByLabelText(/Phone number/), { target: { value: '+44 1234 567890' } });
    fireEvent.change(view.getByLabelText(/Your message/), { target: { value: 'Hello BRIM! Can you help with a visit for two?' } });
    fireEvent.submit(view.container.querySelector('form'));
    assert.ok(view.getByRole('status'));
    const draft = view.getByRole('link', { name: 'open the draft here' }).getAttribute('href');
    assert.match(draft, /^mailto:info@brimburgers\.com\?/);
    assert.ok(draft.includes('Ayesha%20%26%20Ali'));
    const query = new URLSearchParams(draft.split('?')[1]);
    assert.equal(query.get('subject'), 'BRIM — General enquiry');
    assert.match(query.get('body'), /Name: Ayesha & Ali/);
    assert.match(query.get('body'), /Email: ayesha@example.com/);
    assert.match(query.get('body'), /Hello BRIM! Can you help with a visit for two\?/);
    assert.equal(dom.window.location.origin, 'https://brim.test');
  });

  test('Franchising selection reveals proposed location and experience inputs', () => {
    setUrl('/contact/');
    const view = renderComponent(EnquiryForm);
    const enquiryType = view.getByLabelText('What’s it about?');
    fireEvent.change(enquiryType, { target: { value: 'Franchising' } });
    assert.equal(view.getByLabelText(/Proposed location/).tagName, 'INPUT');
    assert.ok(view.getByLabelText(/A little about your experience/));
    assert.equal(view.queryByLabelText(/^Restaurant/), null);
  });

  console.log(`\n${passed} component interaction checks passed. No network requests or messages sent.`);
  if (navigationWarnings.length) console.log('Expected jsdom mailto-navigation warning was suppressed; email draft content was verified.');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  cleanup();
  dom.window.close();
}
