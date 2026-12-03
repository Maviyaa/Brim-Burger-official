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
      "export { HomeLocations } from './src/components/home-locations';",
      "export { LocationsShowcase } from './src/components/locations-showcase';",
      "export { projectPoint, globeCameraDistance } from './src/components/globe-projection';",
      "export { ScrollFeast } from './src/components/scroll-feast';",
      "export { TastePicker } from './src/components/taste-picker';",
      "export { ScrollChoreography } from './src/components/scroll-choreography';",
      "export { SmoothScroll } from './src/components/smooth-scroll';",
      "export { AnimatedHero } from './src/components/animated-hero';",
      "export { EnquiryForm } from './src/components/enquiry-form';",
      "export { Brimmy } from './src/components/brimmy';",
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
const { render, fireEvent, cleanup, act, within } = require('@testing-library/react');
const { MenuExplorer, LocationExplorer, HomeLocations, LocationsShowcase, projectPoint, globeCameraDistance, EnquiryForm, AnimatedHero, ScrollFeast, TastePicker, ScrollChoreography, SmoothScroll, Brimmy } = require(output);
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

// Supply real scene dimensions before effects run, plus a deterministic animation
// clock. jsdom's normal zero-size layout correctly skips the opening introduction.
function heroIntroFrames(run, options = {}) {
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  const originalRect = dom.window.HTMLElement.prototype.getBoundingClientRect;
  const imagePrototype = dom.window.HTMLImageElement.prototype;
  const originalComplete = Object.getOwnPropertyDescriptor(imagePrototype, 'complete');
  const originalReduced = reducedPreference;
  const frames = new Map();
  const loadedImages = new Set();
  const heroHeight = options.heroHeight ?? 680;
  const trackHeight = options.trackHeight ?? 2000;
  let progress = options.progress ?? 0;
  let sequence = 0;
  globalThis.requestAnimationFrame = callback => { frames.set(++sequence, callback); return sequence; };
  globalThis.cancelAnimationFrame = id => frames.delete(id);
  Object.defineProperty(imagePrototype, 'complete', {
    configurable: true, get() { return options.loaded !== false || loadedImages.has(this); },
  });
  dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
    const isTrack = this.classList.contains('hero-scroll-track');
    if (!isTrack && !this.classList.contains('motion-hero')) return originalRect.call(this);
    const top = isTrack ? 88 - progress * (trackHeight - heroHeight) : 88;
    const height = isTrack ? trackHeight : heroHeight;
    return { top, height, bottom: top + height, left: 0, right: 1400, width: 1400, x: 0, y: top, toJSON() {} };
  };
  try {
    run({
      step(time) { act(() => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(time)); }); },
      scroll(value) { progress = value; fireEvent.scroll(dom.window); },
      load(image, failed = false) { loadedImages.add(image); (failed ? fireEvent.error : fireEvent.load)(image); },
      pending: () => frames.size,
    });
  } finally {
    cleanup();
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancel;
    dom.window.HTMLElement.prototype.getBoundingClientRect = originalRect;
    if (originalComplete) Object.defineProperty(imagePrototype, 'complete', originalComplete);
    else delete imagePrototype.complete;
    reducedPreference = originalReduced;
  }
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

  test('Perspective globe markers share the rendered sphere horizon and stay centred through zoom', () => {
    const horizon=Math.acos(1/globeCameraDistance)*180/Math.PI;
    const rim=projectPoint(horizon,0,0,0);
    assert.ok(Math.abs(rim.x-585)<.0001,'The visible tangent lands on the 265px globe rim');
    assert.ok(Math.abs(rim.z)<.0001);
    assert.ok(projectPoint(horizon+1,0,0,0).z<0,'Markers beyond the perspective horizon must disappear');
    assert.ok(projectPoint(horizon-1,0,0,0).z>0);
    for(const zoom of [1,3,9.4]){
      const centred=projectPoint(-.47,51.74,-.47,51.74,zoom);
      assert.ok(Math.abs(centred.x-320)<.0001&&Math.abs(centred.y-320)<.0001);
      assert.ok(centred.z>0);
    }
    const shifted=projectPoint(30,0,0,0);
    assert.ok(shifted.x>320+265*.5,'Perspective enlarges the near surface compared with an orthographic map');
  });

  test('Globe keyboard rotation holds its camera on scroll and branch selection restores the UK view', () => immediateFrames(() => {
    reducedPreference=true;
    try {
      const view=renderComponent(LocationsShowcase);
      const globe=view.getByRole('group',{name:'Interactive Earth globe'});
      const svg=view.container.querySelector('.locations-globe');
      const initial=Number(svg.dataset.longitude);
      fireEvent.keyDown(globe,{key:'ArrowRight'});
      assert.equal(Number(svg.dataset.longitude),initial+8);
      const pin=svg.querySelector('.globe-marker').getAttribute('transform');
      fireEvent.scroll(dom.window);
      assert.equal(svg.querySelector('.globe-marker').getAttribute('transform'),pin,'Scrolling must not overwrite manual exploration');
      for(let i=0;i<30;i++)fireEvent.keyDown(globe,{key:'ArrowUp'});
      assert.equal(Number(svg.dataset.latitude),75,'Camera stops before the pole flips');
      fireEvent.keyDown(globe,{key:'Home'});
      assert.equal(svg.dataset.longitude,'-22.00');
      assert.equal(svg.dataset.zoom,'1.00');
      fireEvent.click(view.getByRole('button',{name:/Edinburgh/}));
      assert.equal(svg.dataset.zoom,'9.40');
      assert.equal(svg.querySelector('.globe-marker').getAttribute('visibility'),'visible');
      assert.equal(svg.querySelector('.globe-city-label text').textContent,'Edinburgh');
    } finally {reducedPreference=false;}
  }));

  test('Globe drag supports touch exploration while vertical swipes remain page scrolling', () => immediateFrames(() => {
    const view=renderComponent(LocationsShowcase);
    const globe=view.getByRole('group',{name:'Interactive Earth globe'});
    const svg=view.container.querySelector('.locations-globe');
    const pointer=(type,x,y,pointerType='touch')=>{
      const event=new dom.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button:0});
      Object.defineProperties(event,{pointerId:{value:1},pointerType:{value:pointerType},isPrimary:{value:true}});
      fireEvent(globe,event);
    };
    const initial=svg.dataset.longitude;
    pointer('pointerdown',200,100);pointer('pointermove',204,190);pointer('pointerup',204,190);
    assert.equal(svg.dataset.longitude,initial,'Vertical touch gestures must leave the globe alone');
    pointer('pointerdown',200,100);pointer('pointermove',290,105);pointer('pointerup',290,105);
    assert.notEqual(svg.dataset.longitude,initial,'Horizontal touch gestures rotate the globe');
    const dragged=svg.dataset.longitude;
    pointer('pointermove',350,105);
    assert.equal(svg.dataset.longitude,dragged,'Released pointers must stop rotating');
    pointer('pointerdown',100,100,'mouse');pointer('pointermove',140,180,'mouse');pointer('pointercancel',140,180,'mouse');
    const cancelled=svg.dataset.longitude;
    pointer('pointermove',240,180,'mouse');
    assert.equal(svg.dataset.longitude,cancelled);
    assert.equal(globe.dataset.dragging,undefined);
  }));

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
      assert.equal(section.style.getPropertyValue('--feast-bite-reveal'),'0');
      assert.equal(section.style.getPropertyValue('--feast-chomp-scale'),'1');
      assert.equal(section.style.getPropertyValue('--feast-crumb-opacity'),'0');
      assert.match(view.getByRole('link',{name:'Find your favourite'}).href,/menu/);
    } finally {reducedPreference=false;}
  });

  test('Every Bite takes one scroll-driven bite, settles, and restores the whole burger on reverse', () => immediateFrames(() => {
    const view=renderComponent(ScrollFeast);
    const section=view.getByRole('region',{name:'The BRIM experience'});
    const move=measuredSection(section);
    const pose=progress=>{move(progress);fireEvent.scroll(dom.window);return section.style.cssText;};
    const value=name=>parseFloat(section.style.getPropertyValue(name));
    const start=pose(0);
    assert.equal(value('--feast-bite-reveal'),0);
    assert.equal(value('--feast-crumb-opacity'),0);
    pose(.6);
    assert.ok(value('--feast-ending')>0,'The closing headline appears before the bite');
    assert.equal(value('--feast-bite-reveal'),0,'Keep the burger whole until the headline arrives');
    const biting=pose(.69);
    assert.ok(value('--feast-bite-reveal')>0 && value('--feast-bite-reveal')<1);
    assert.ok(value('--feast-ending')>.5,'The bite must coincide with readable EVERY BITE text');
    assert.ok(value('--feast-chomp-scale')<1,'A small compression sells the bite');
    assert.ok(value('--feast-crumb-opacity')>0);
    pose(1);
    assert.equal(value('--feast-bite-reveal'),1,'The small-bite photo remains after scrolling to the end');
    assert.equal(value('--feast-chomp-scale'),1,'The burger settles after the chomp');
    assert.equal(value('--feast-crumb-opacity'),0,'Crumbs finish fading');
    assert.equal(pose(.69),biting,'Reverse scrolling restores the exact bite and crumb pose');
    assert.equal(pose(0),start,'Returning to the opening restores the complete burger');
    pose(1.5);
    assert.equal(value('--feast-bite-reveal'),1,'Fast scrolls settle directly into the bitten pose');
    pose(-.5);
    assert.equal(value('--feast-bite-reveal'),0);
    assert.equal(view.container.querySelector('.feast-crumbs').getAttribute('aria-hidden'),'true');
    const bitten=view.container.querySelector('.feast-burger--bitten');
    assert.equal(bitten.getAttribute('aria-hidden'),'true','The replacement must not duplicate the image description');
    assert.equal(bitten.getAttribute('src'),'/images/motion/burger-bitten-900.webp');
    assert.ok(fs.existsSync(path.join(root,'public',bitten.getAttribute('src'))));
    assert.notEqual(section.dataset.biteReady,'true','The whole burger stays visible while the replacement loads');
    fireEvent.load(bitten);
    assert.equal(section.dataset.biteReady,'true');
    fireEvent.error(bitten);
    assert.equal(section.dataset.biteReady,'false','A failed replacement must restore the whole photo');
  }));

  test('The opened burger closes as you scroll and reverses to the same pose', () => immediateFrames(() => {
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

  test('Hero arrives assembled, opens once, then closes and reverses with scrolling', () => heroIntroFrames(({ step, scroll, pending }) => {
    const view = renderComponent(AnimatedHero);
    const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
    const openness = () => Number(hero.style.getPropertyValue('--layer-open'));
    assert.equal(openness(), 0, 'The first painted pose is an assembled burger');
    assert.equal(Number(hero.style.getPropertyValue('--ingredient-labels')), 0);
    step(0);
    step(200);
    assert.equal(openness(), 0, 'Allow a brief view of the assembled burger');
    step(930);
    assert.ok(openness() > .4 && openness() < .6, 'The entrance separates layers progressively');
    assert.ok(Number(hero.style.getPropertyValue('--ingredient-labels')) > 0);
    step(1640);
    assert.equal(openness(), 1);
    assert.equal(pending(), 0, 'The intro stops scheduling when fully open');
    const openPose = hero.style.cssText;
    step(30000);
    assert.equal(hero.style.cssText, openPose, 'No autoplay loop after opening');
    scroll(.35); step(30016);
    const closingPose = hero.style.cssText;
    assert.ok(openness() > 0 && openness() < 1);
    scroll(.9); step(30032);
    assert.equal(openness(), 0);
    scroll(.35); step(30048);
    assert.equal(hero.style.cssText, closingPose);
    scroll(0); step(30064);
    assert.equal(hero.style.cssText, openPose);
  }));

  test('Hero waits for its burger images before starting the opening animation', () => heroIntroFrames(({ step, load, pending }) => {
    const view = renderComponent(AnimatedHero);
    const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
    const images = [...view.container.querySelectorAll('.burger-layer')];
    assert.equal(images.length, 4);
    assert.equal(pending(), 0);
    step(5000);
    for (const image of images.slice(0, -1)) load(image);
    assert.equal(pending(), 0, 'Do not animate an incomplete stack');
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 0);
    load(images[3]);
    assert.equal(pending(), 1);
    step(6000); step(6200);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 0);
    step(6900);
    assert.ok(Number(hero.style.getPropertyValue('--layer-open')) > 0);
    step(7640);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 1);
    assert.equal(pending(), 0);
  }, { loaded: false }));

  test('Scrolling during the intro takes over from the current pose without reopening or jumping', () => heroIntroFrames(({ step, scroll, pending }) => {
    const view = renderComponent(AnimatedHero);
    const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
    const openness = () => Number(hero.style.getPropertyValue('--layer-open'));
    step(0); step(700);
    const partial = openness();
    assert.ok(partial > 0 && partial < 1);
    scroll(.2); step(716);
    assert.equal(openness(), partial, 'The scroll handoff keeps the last visible layer spacing');
    assert.equal(pending(), 0, 'Cancel the clock as soon as scrolling takes over');
    const handoffPose = hero.style.cssText;
    step(5000);
    assert.equal(hero.style.cssText, handoffPose);
    scroll(.5); step(5016);
    assert.ok(openness() < partial);
    scroll(.9); step(5032);
    assert.equal(openness(), 0);
    scroll(.2); step(5048);
    assert.equal(openness(), partial);
    scroll(0); step(5064);
    assert.equal(openness(), 1, 'Returning to the top reveals the open stack');
  }));

  test('Restored scroll positions skip the entrance and use their existing scroll pose', () => heroIntroFrames(({ step, pending }) => {
    const view = renderComponent(AnimatedHero);
    const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
    const opening = Number(hero.style.getPropertyValue('--layer-open'));
    assert.ok(opening > 0 && opening < 1);
    assert.equal(Number(hero.style.getPropertyValue('--hero-progress')), .5);
    assert.equal(pending(), 0);
    const pose = hero.style.cssText;
    step(10000);
    assert.equal(hero.style.cssText, pose);
  }, { progress: .5 }));

  test('Reduced motion cancels the intro and short viewports remain assembled', () => {
    heroIntroFrames(({ step, scroll, pending }) => {
      const view = renderComponent(AnimatedHero);
      const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
      step(0); step(700);
      reducedPreference = true;
      scroll(.2); step(716);
      assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 0);
      assert.equal(pending(), 0);
      const pose = hero.style.cssText;
      step(30000);
      assert.equal(hero.style.cssText, pose);
    });
    heroIntroFrames(({ pending }) => {
      const view = renderComponent(AnimatedHero);
      const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
      assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 0);
      assert.equal(pending(), 0);
    }, { heroHeight: 650, trackHeight: 650 });
  });

  test('Manual flavour selection and unmount cancel pending intro work', () => {
    heroIntroFrames(({ step, pending }) => {
      const view = renderComponent(AnimatedHero);
      const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
      step(0); step(700);
      fireEvent.click(view.getByRole('button', { name: 'Crispy chicken' }));
      assert.equal(pending(), 0);
      assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 1);
      const pose = hero.style.cssText;
      step(10000);
      assert.equal(hero.style.cssText, pose);
      assert.ok(view.container.querySelector('.chicken-assembly'));
    });
    heroIntroFrames(({ load, step, pending }) => {
      const view = renderComponent(AnimatedHero);
      const images = [...view.container.querySelectorAll('.burger-layer')];
      view.unmount();
      images.forEach(image => load(image));
      step(10000);
      assert.equal(pending(), 0, 'Detached image callbacks cannot restart an intro');
    }, { loaded: false });
    heroIntroFrames(({ step, pending }) => {
      const view = renderComponent(AnimatedHero);
      step(0); step(700);
      assert.equal(pending(), 1);
      view.unmount();
      assert.equal(pending(), 0, 'Unmount cancels the animation frame');
    });
  });

  test('Strict Mode effect replay still opens the burger exactly once', () => heroIntroFrames(({ step, pending }) => {
    const view = render(React.createElement(React.StrictMode, null, React.createElement(AnimatedHero)));
    const hero = view.getByRole('region', { name: 'Discover BRIM favourites' });
    assert.equal(pending(), 1);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 0);
    step(0); step(1640);
    assert.equal(Number(hero.style.getPropertyValue('--layer-open')), 1);
    assert.equal(pending(), 0);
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

  test('Footer burger link opens beef and chicken together, then allows a narrower choice', () => {
    setUrl('/menu/?category=burgers#menu-browse');
    const view = renderComponent(MenuExplorer);
    assert.equal(view.getAllByRole('article').length, 12);
    assert.ok(view.getByRole('heading', { name: 'Brim Burger' }));
    assert.ok(view.getByRole('heading', { name: 'The Chicken Run' }));
    assert.equal(view.getByRole('button', { name: 'Burgers' }).getAttribute('aria-pressed'), 'true');
    fireEvent.click(view.getByRole('button', { name: 'Chicken Burgers' }));
    assert.equal(view.getAllByRole('article').length, 4);
    assert.equal(view.queryByRole('heading', { name: 'Brim Burger' }), null);
  });

  test('Footer fries, sides and drinks links select their menu categories', () => {
    for (const [category, label] of [['brim-fries', 'Brim Fries'], ['brim-sides', 'Brim Sides'], ['coolers-drinks', 'Coolers and Drinks']]) {
      setUrl(`/menu/?category=${category}#menu-browse`);
      const view = renderComponent(MenuExplorer);
      assert.equal(view.getByRole('button', { name: label }).getAttribute('aria-pressed'), 'true');
      assert.ok(view.getAllByRole('article').length > 0);
      const productCategories = view.container.querySelectorAll('[data-menu-category]');
      assert.equal(productCategories.length, view.getAllByRole('article').length);
      assert.ok([...productCategories].every(element => element.textContent === label));
      view.unmount();
    }
  });

  test('Menu ingredient search ignores word order and clearing it retains the chosen category', () => {
    setUrl('/menu/?category=beef-burgers');
    const view = renderComponent(MenuExplorer);
    const search = view.getByRole('searchbox', { name: 'Search the menu' });
    fireEvent.change(search, { target: { value: '  CHEESE   oklahoma  ' } });
    assert.equal(view.getAllByRole('article').length, 1);
    assert.ok(view.getByRole('heading', { name: 'Oklahoma Onion Smash' }));
    fireEvent.click(view.getByRole('button', { name: 'Clear search' }));
    assert.equal(search.value, '');
    assert.equal(document.activeElement, search);
    assert.equal(view.getAllByRole('article').length, 8);
    assert.equal(view.getByRole('combobox', { name: 'Choose a menu category' }).value, 'beef-burgers');
  });

  test('Menu category selector, tiles and browser history stay in sync without losing other URL parts', () => {
    setUrl('/menu/?category=brim-fries&source=footer#menu-browse');
    const view = renderComponent(MenuExplorer);
    const select = view.getByRole('combobox', { name: 'Choose a menu category' });
    fireEvent.change(select, { target: { value: 'chicken-burgers' } });
    assert.equal(view.getAllByRole('article').length, 4);
    assert.equal(view.getByRole('button', { name: 'Chicken Burgers' }).getAttribute('aria-pressed'), 'true');
    assert.equal(new URLSearchParams(window.location.search).get('category'), 'chicken-burgers');
    assert.equal(new URLSearchParams(window.location.search).get('source'), 'footer');
    assert.equal(window.location.hash, '#menu-browse');
    act(() => {
      window.history.replaceState({}, '', '/menu/?category=beef-burgers');
      window.dispatchEvent(new window.PopStateEvent('popstate'));
    });
    assert.equal(select.value, 'beef-burgers');
    assert.equal(view.getAllByRole('article').length, 8);
    fireEvent.click(view.getByRole('button', { name: 'Everything' }));
    assert.equal(new URLSearchParams(window.location.search).has('category'), false);
    assert.equal(select.value, 'all');
    act(() => {
      window.history.replaceState({}, '', '/menu/?category=not-a-category');
      window.dispatchEvent(new window.PopStateEvent('popstate'));
    });
    assert.equal(view.getAllByRole('article').length, 51);
    assert.equal(select.value, 'all');
  });

  test('Menu closer look shows the selected item and restores scrolling and focus on dismissal', () => {
    // jsdom does not implement the browser's native top-layer dialog methods.
    const prototype = dom.window.HTMLDialogElement.prototype;
    const previousShow = prototype.showModal;
    const previousClose = prototype.close;
    const closedDialogs = [];
    prototype.showModal = function () { this.setAttribute('open', ''); this.querySelector('button')?.focus(); };
    prototype.close = function () { this.removeAttribute('open'); closedDialogs.push(this); };
    try {
      setUrl('/menu/?category=beef-burgers');
      const view = render(React.createElement(React.StrictMode, null, React.createElement(MenuExplorer)));
      const trigger = view.getByRole('button', { name: 'Take a closer look at Oklahoma Onion Smash' });
      const previousOverflow = document.body.style.overflow;
      trigger.focus();
      fireEvent.click(trigger);
      // Native close events are queued. Effect replay must not close a reopened dialog.
      for (const closed of closedDialogs.splice(0)) fireEvent(closed, new dom.window.Event('close'));
      let dialog = view.getByRole('dialog', { name: 'Oklahoma Onion Smash' });
      assert.ok(within(dialog).getByRole('img', { name: 'Oklahoma Onion Smash' }));
      assert.ok(within(dialog).getByText(/Onions smashed into a beef patty/));
      assert.match(within(dialog).getByRole('link', { name: 'Find your BRIM' }).getAttribute('href'), /^\/locations\/?$/);
      assert.equal(document.body.style.overflow, 'hidden');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Close item details' }));
      assert.equal(view.queryByRole('dialog'), null);
      assert.equal(document.body.style.overflow, previousOverflow);
      assert.equal(document.activeElement, trigger);
      fireEvent.click(trigger);
      dialog = view.getByRole('dialog');
      fireEvent(dialog, new dom.window.Event('cancel', { bubbles: true, cancelable: true }));
      assert.equal(view.queryByRole('dialog'), null);
      assert.equal(document.activeElement, trigger);
      fireEvent.click(trigger);
      fireEvent.click(view.getByRole('dialog'));
      assert.equal(view.queryByRole('dialog'), null);
      assert.equal(document.body.style.overflow, previousOverflow);
      assert.equal(view.getAllByRole('article').length, 8);
      fireEvent.click(trigger);
      view.unmount();
      assert.equal(document.body.style.overflow, previousOverflow);
    } finally {
      cleanup();
      prototype.showModal = previousShow;
      prototype.close = previousClose;
    }
  });

  test('Menu category rail controls scroll horizontally, disable at edges and honour reduced motion', () => {
    setUrl('/menu/');
    const view = renderComponent(MenuExplorer);
    const rail = view.getByRole('group', { name: 'Menu categories' });
    Object.defineProperties(rail, { clientWidth: { value: 600, configurable: true }, scrollWidth: { value: 1500, configurable: true } });
    const calls = [];
    rail.scrollBy = options => calls.push(options);
    fireEvent(window, new window.Event('resize'));
    const next = view.getByRole('button', { name: 'More menu categories' });
    const previous = view.getByRole('button', { name: 'Previous menu categories' });
    assert.equal(previous.disabled, true);
    assert.equal(next.disabled, false);
    fireEvent.click(next);
    assert.equal(calls[0].left, 390);
    assert.equal(calls[0].behavior, 'smooth');
    rail.scrollLeft = 900;
    fireEvent.scroll(rail);
    assert.equal(next.disabled, true);
    assert.equal(previous.disabled, false);
    try {
      reducedPreference = true;
      fireEvent.click(previous);
      assert.equal(calls[1].left, -390);
      assert.equal(calls[1].behavior, 'instant');
    } finally { reducedPreference = false; }
  });

  test('Join us opens Careers while general enquiries remain selectable', () => {
    setUrl('/contact/?type=Careers#contact-form');
    const view = renderComponent(EnquiryForm, { variant: 'contact' });
    assert.ok(view.getByRole('form', { name: 'Contact enquiry' }));
    assert.ok(view.getByRole('heading', { name: 'Send us a note' }));
    const enquiryType = view.container.querySelector('#enquiry-type');
    assert.equal(enquiryType.value, 'Careers');
    assert.ok(view.container.querySelector('#contact-form'));
    fireEvent.change(enquiryType, { target: { value: 'General enquiry' } });
    assert.equal(enquiryType.value, 'General enquiry');
  });

  test('Location deep link and branch selection update details and URL', () => {
    setUrl('/locations/?branch=uk-edinburgh');
    const view = renderComponent(LocationExplorer);
    assert.ok(view.getByRole('heading',{name:'BRIM NEAR YOU',level:1}));
    assert.ok(view.getByRole('img',{name:/Globe highlighting Edinburgh/}));
    assert.equal(view.container.querySelector('.locations-globe').dataset.zoom,'1.00');
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
    assert.ok(view.getByText('99 Nicolson Street, Edinburgh, EH8 9BY'));
    fireEvent.click(view.getByRole('button', { name: /^Luton/ }));
    assert.ok(view.getByRole('heading', { name: 'Luton', level: 2 }));
    assert.ok(view.getByText('32 Kimpton Rd, Luton, LU2 0SX'));
    assert.equal(new URL(dom.window.location.href).searchParams.get('branch'), 'uk-luton');
    const directions = view.getByRole('link', { name: /^Get directions/ });
    assert.match(directions.href, /destination=51\.8749,-0\.3982/);
  });

  test('Home cards open the matching details and globe selection for all six restaurants', () => {
    setUrl('/');
    const home = renderComponent(HomeLocations);
    assert.ok(home.getByRole('heading', { name: 'UK LOCATIONS.', level: 2 }));
    const links = home.getAllByRole('link', { name: /^View location/ });
    assert.equal(links.length, 6);
    assert.equal(home.queryByRole('group', { name: 'Interactive Earth globe' }), null);
    assert.equal(home.queryByText(/Coming soon/), null);
    const journeys = links.map(link => ({
      name: link.querySelector('h3').textContent,
      address: link.querySelector('address').textContent,
      href: link.getAttribute('href'),
    }));
    assert.deepEqual(journeys.map(journey => journey.name), ['Hemel Hempstead', 'Luton', 'High Barnet', 'Hammersmith', 'Edgware Road', 'Edinburgh']);
    home.unmount();
    for (const journey of journeys) {
      setUrl(journey.href);
      const destination = renderComponent(LocationExplorer);
      assert.ok(destination.getByRole('heading', { name: journey.name, level: 2 }));
      assert.ok(destination.getByText(journey.address));
      assert.ok(destination.getByRole('img', { name: `Globe highlighting ${journey.name}, United Kingdom` }));
      assert.equal(destination.container.querySelector('.locations-globe').dataset.zoom, '1.00');
      assert.ok(destination.getByRole('link', { name: /^Get directions/ }));
      destination.unmount();
    }
  });

  test('The Locations page opens on the full black globe when no branch is requested', () => {
    setUrl('/locations/');
    const view = renderComponent(LocationExplorer);
    assert.ok(view.getByRole('heading', { name: 'BRIM NEAR YOU', level: 1 }));
    assert.equal(view.getByRole('button', { name: 'World' }).getAttribute('aria-pressed'), 'true');
    assert.equal(view.container.querySelector('.locations-globe').dataset.zoom, '1.00');
  });

  test('Coming-soon restaurants do not offer misleading directions', () => {
    setUrl('/locations/');
    const view = renderComponent(LocationExplorer);
    fireEvent.click(view.getByRole('button', { name: /^Ilford Lane/ }));
    assert.ok(view.getByRole('heading', { name: 'Ilford Lane', level: 2 }));
    assert.equal(view.queryByRole('link', { name: /^Get directions/ }), null);
    const card = within(view.getByRole('article', { name: 'Ilford Lane branch details' }));
    assert.ok(card.getByText(/Opening details will be announced soon/));
    assert.equal(card.queryByRole('link', { name: /Directions|reviews|Call/ }), null);
  });

  test('Location filters keep the list, mobile selector, preview and branch cards in sync', () => {
    setUrl('/locations/?branch=uk-edinburgh');
    const view = renderComponent(LocationExplorer);
    const rail = () => within(view.getByRole('region', { name: 'Browse branch cards' }));
    const branches = () => within(view.getByRole('group', { name: 'Choose your BRIM location' }));
    assert.equal(rail().getAllByRole('article').length, 8);
    fireEvent.click(view.getByRole('button', { name: 'Open', exact: true }));
    assert.equal(branches().getAllByRole('button').length, 6);
    assert.equal(rail().getAllByRole('article').length, 6);
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
    fireEvent.click(view.getByRole('button', { name: 'Coming soon', exact: true }));
    assert.equal(branches().getAllByRole('button').length, 2);
    assert.equal(rail().getAllByRole('article').length, 2);
    assert.equal(view.getByRole('combobox', { name: 'Choose your BRIM' }).options.length, 2);
    assert.ok(view.getByRole('heading', { name: 'Ilford Lane', level: 2 }));
    assert.equal(new URL(dom.window.location.href).searchParams.get('branch'), 'uk-ilford-lane');
    assert.equal(view.queryByRole('link', { name: /directions|reviews|Call/i }), null);
    fireEvent.change(view.getByRole('combobox', { name: 'Choose your BRIM' }), { target: { value: 'uk-leicester' } });
    assert.ok(view.getByRole('heading', { name: 'Leicester', level: 2 }));
    fireEvent.click(view.getByRole('button', { name: 'All', exact: true }));
    assert.equal(rail().getAllByRole('article').length, 8);
    assert.ok(view.getByRole('heading', { name: 'Leicester', level: 2 }));
    fireEvent.click(view.getByRole('button', { name: 'Open', exact: true }));
    assert.ok(view.getByRole('heading', { name: 'Hemel Hempstead', level: 2 }));
  });

  test('Branch photo selection updates the preview, URL, call, reviews and details focus', () => {
    setUrl('/locations/');
    const view = renderComponent(LocationExplorer);
    fireEvent.click(view.getByRole('button', { name: 'Select Luton on globe' }));
    assert.ok(view.getByRole('heading', { name: 'Luton', level: 2 }));
    assert.equal(new URL(dom.window.location.href).searchParams.get('branch'), 'uk-luton');
    const preview = within(view.getByRole('article', { name: 'Luton location preview' }));
    assert.match(preview.getByRole('img').src, /store-counter/);
    assert.match(preview.getByRole('link', { name: /Get directions/ }).href, /51\.8749,-0\.3982/);
    const card = view.getByRole('article', { name: 'Luton branch details' });
    assert.equal(card.dataset.selected, 'true');
    assert.equal(within(card).getByRole('link', { name: /Call/ }).getAttribute('href'), 'tel:01582958860');
    assert.match(within(card).getByRole('link', { name: /reviews/ }).href, /Brim%20Burgers%20Luton/);
    let scrolled;
    card.scrollIntoView = options => { scrolled = options; };
    fireEvent.click(preview.getByRole('button', { name: 'See branch details' }));
    assert.equal(scrolled.inline, 'center');
    assert.equal(document.activeElement, card);
  });

  test('Branch carousel buttons and keyboard scroll within bounds and respect reduced motion', () => {
    setUrl('/locations/');
    const view = renderComponent(LocationExplorer);
    const rail = view.getByRole('region', { name: 'Browse branch cards' });
    Object.defineProperties(rail, { clientWidth: { value: 900, configurable: true }, scrollWidth: { value: 3500, configurable: true }, scrollLeft: { value: 0, writable: true, configurable: true } });
    rail.firstElementChild.getBoundingClientRect = () => ({ width: 420 });
    const moves = [];
    rail.scrollBy = options => { moves.push(options); rail.scrollLeft = Math.max(0, Math.min(2600, rail.scrollLeft + options.left)); };
    fireEvent.scroll(rail);
    assert.equal(view.getByRole('button', { name: 'Previous branches' }).disabled, true);
    assert.equal(view.getByRole('button', { name: 'Next branches' }).disabled, false);
    fireEvent.click(view.getByRole('button', { name: 'Next branches' }));
    assert.equal(moves.at(-1).left, 440);
    fireEvent.scroll(rail);
    assert.equal(view.getByRole('button', { name: 'Previous branches' }).disabled, false);
    reducedPreference = true;
    try {
      fireEvent.keyDown(rail, { key: 'ArrowLeft' });
      assert.equal(moves.at(-1).left, -440);
      assert.equal(moves.at(-1).behavior, 'instant');
      rail.scrollLeft = 2600;
      fireEvent.scroll(rail);
      assert.equal(view.getByRole('button', { name: 'Next branches' }).disabled, true);
    } finally { reducedPreference = false; }
  });

  test('Location selection follows a valid browser-history query change', () => {
    setUrl('/locations/?branch=uk-luton');
    const view = renderComponent(LocationExplorer);
    fireEvent.click(view.getByRole('button', { name: 'Coming soon', exact: true }));
    act(() => {
      dom.window.history.replaceState(dom.window.history.state, '', '/locations/?branch=uk-edinburgh');
      dom.window.dispatchEvent(new dom.window.PopStateEvent('popstate'));
    });
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
    assert.equal(view.getByRole('button', { name: 'All', exact: true }).getAttribute('aria-pressed'), 'true');
  });

  test('Whitespace-only name/message show validation and create no draft', () => {
    setUrl('/contact/');
    const view = renderComponent(EnquiryForm, { variant: 'contact' });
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
    const view = renderComponent(EnquiryForm, { variant: 'contact' });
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
    const view = renderComponent(EnquiryForm, { variant: 'contact' });
    const enquiryType = view.getByLabelText('What’s it about?');
    fireEvent.change(enquiryType, { target: { value: 'Franchising' } });
    assert.equal(view.getByLabelText(/Proposed location/).tagName, 'INPUT');
    assert.ok(view.getByLabelText(/A little about your experience/));
    assert.equal(view.queryByLabelText(/^Restaurant/), null);
  });

  test('Dedicated franchise form validates and prepares the location and experience in its email draft', () => {
    setUrl('/franchising/?type=Careers');
    const view = renderComponent(EnquiryForm, { defaultType: 'Franchising', variant: 'franchise' });
    const form = view.getByRole('form', { name: 'Franchise enquiry' });
    assert.equal(view.queryByLabelText('What’s it about?'), null);
    assert.equal(form.elements.namedItem('type').value, 'Franchising');
    assert.equal(view.getAllByRole('group').length, 2);
    fireEvent.change(view.getByLabelText(/Your name/), { target: { value: '   ' } });
    fireEvent.change(view.getByLabelText(/Email address/), { target: { value: 'franchise@example.com' } });
    fireEvent.change(view.getByLabelText(/Your message/), { target: { value: '   ' } });
    fireEvent.submit(form);
    assert.equal(view.queryByRole('status'), null);
    assert.equal(view.getByLabelText(/Your name/).validity.customError, true);
    fireEvent.input(view.getByLabelText(/Your name/), { target: { value: 'Franchise Test' } });
    fireEvent.input(view.getByLabelText(/Your message/), { target: { value: 'I would like to discuss bringing BRIM to my town.' } });
    fireEvent.change(view.getByLabelText(/Proposed location/), { target: { value: 'Manchester' } });
    fireEvent.change(view.getByLabelText(/A little about your experience/), { target: { value: 'Hospitality & operations' } });
    fireEvent.submit(form);
    const draft = view.getByRole('link', { name: 'open the draft here' }).getAttribute('href');
    const query = new URLSearchParams(draft.split('?')[1]);
    assert.equal(query.get('subject'), 'BRIM — Franchising');
    assert.match(query.get('body'), /Proposed location: Manchester/);
    assert.match(query.get('body'), /Experience: Hospitality & operations/);
    assert.ok(view.getByRole('status'));
    fireEvent.change(view.getByLabelText(/Proposed location/), { target: { value: 'Leeds' } });
    assert.equal(view.queryByRole('status'), null);
    assert.equal(dom.window.location.origin, 'https://brim.test');
  });

  test('Footer compacts Brimmy, preserves chat access, and restores the launcher on leaving', () => {
    const original = globalThis.IntersectionObserver;
    const footer = document.createElement('footer');
    footer.id = 'site-footer';
    document.body.append(footer);
    let notify, observed, disconnected = false;
    globalThis.IntersectionObserver = class {
      constructor(callback) { notify = callback; }
      observe(element) { observed = element; }
      disconnect() { disconnected = true; }
    };
    try {
      const view = renderComponent(Brimmy);
      const launcher = view.getByRole('button', { name: 'Ask Brimmy' });
      assert.equal(observed, footer);
      assert.equal(launcher.dataset.compact, 'false');
      act(() => notify([{ isIntersecting: true }]));
      assert.equal(launcher.dataset.compact, 'true');
      const dialog = view.container.querySelector('dialog');
      dialog.showModal = function () { this.setAttribute('open', ''); };
      dialog.close = function () { this.removeAttribute('open'); };
      fireEvent.click(launcher);
      assert.equal(dialog.open, true);
      assert.equal(launcher.getAttribute('aria-expanded'), 'true');
      fireEvent.click(view.getByRole('button', { name: 'Close chat' }));
      assert.equal(dialog.open, false);
      assert.equal(launcher.dataset.compact, 'true');
      act(() => notify([{ isIntersecting: false }]));
      assert.equal(launcher.dataset.compact, 'false');
      view.unmount();
      assert.equal(disconnected, true);
    } finally {
      cleanup();
      footer.remove();
      globalThis.IntersectionObserver = original;
    }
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
