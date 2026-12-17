// Exercise the server-to-client transition without a browser, GPU or network.
const assert = require('node:assert/strict');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-media.cjs');
buildSync({
  stdin: { resolveDir: root, contents: `
    export { CampaignHero } from './src/components/campaign-hero';
    export { KitchenReels } from './src/components/kitchen-reels';
  ` },
  outfile, bundle: true, platform: 'node', jsx: 'automatic',
  external: ['next/link', 'react', 'react/*', 'react-dom'],
  tsconfig: path.join(root, 'tsconfig.json'), loader: { '.css': 'empty', '.module.css': 'empty' },
});

function setupDOM(t) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://brim.test/', pretendToBeVisual: true });
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
  }
  globalThis.self = window;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const library = require('@testing-library/react');
  t.after(() => { library.cleanup(); dom.window.close(); });
  return library;
}

test('Hero parallax follows the mouse, resets on leave and respects touch and reduced motion', t => {
  const { render, fireEvent } = setupDOM(t);
  const reduced = Object.assign(new window.EventTarget(), { matches: false });
  window.matchMedia = query => query.includes('reduced-motion') ? reduced : { matches: true };
  let frame;
  window.requestAnimationFrame = fn => { frame = fn; return 1; };
  window.cancelAnimationFrame = () => { frame = undefined; };
  const view = render(require('react').createElement(require(outfile).CampaignHero));
  const stage = view.getByRole('region').firstElementChild;
  stage.getBoundingClientRect = () => ({ left: 10, top: 20, width: 400, height: 200 });
  const offsets = () => ['x', 'y'].map(axis => Number(stage.style.getPropertyValue('--hero-' + axis)));
  const move = pointerType => {
    fireEvent.pointerMove(stage, { pointerType, clientX: 310, clientY: 70 });
    frame?.();
    frame = undefined;
  };
  move('mouse');
  assert.deepEqual(offsets(), [.5, -.5]);
  assert.ok(stage.hasAttribute('data-lit'));
  fireEvent.pointerLeave(stage);
  assert.deepEqual(offsets(), [0, 0]);
  assert.ok(!stage.hasAttribute('data-lit'));
  move('touch');
  assert.deepEqual(offsets(), [0, 0]);
  move('mouse');
  reduced.matches = true;
  reduced.dispatchEvent(new Event('change'));
  assert.deepEqual(offsets(), [0, 0]);
  assert.ok(!stage.hasAttribute('data-lit'));
  move('mouse');
  assert.deepEqual(offsets(), [0, 0]);
});

test('Hero thumbnails select products and burger layers open on hover or tap only when ready', t => {
  const { render, fireEvent } = setupDOM(t);
  let fine = true;
  window.matchMedia = query => ({
    get matches() {
      if (query.includes('reduced-motion: reduce')) return false;
      return /hover: hover|pointer: fine/.test(query) ? fine : query.includes('reduced-motion: no-preference');
    },
    addEventListener() {}, removeEventListener() {},
  });
  const view = render(require('react').createElement(require(outfile).CampaignHero));
  const hero = view.getByRole('region');
  const choice = name => view.getByRole('button', { name });
  const toggle = () => hero.querySelector('button[data-layer-toggle]');
  const expanded = () => toggle().getAttribute('aria-expanded');
  const layers = () => [...hero.querySelectorAll('img[data-layer]')];
  const show = (name, id) => {
    fireEvent.click(choice(name));
    const product = hero.querySelector(`img[data-product="${id}"]`);
    fireEvent.load(product);
    assert.equal(product.getAttribute('data-show'), 'true');
  };
  assert.equal(hero.querySelectorAll('button[data-choice]').length, 3);
  for (const [name, file] of [['Beef', 'beef'], ['Chicken', 'chicken'], ['Shakes', 'shake']]) {
    const thumb = choice(name).querySelector('img');
    assert.equal(thumb.getAttribute('alt'), '');
    assert.equal(thumb.getAttribute('src'), `/images/hero/thumbs/${file}.webp`);
  }
  assert.equal(expanded(), 'false');
  assert.equal(layers().length, 0);
  fireEvent.pointerEnter(toggle(), { pointerType: 'mouse' });
  const beef = layers();
  assert.equal(beef.length, 4);
  beef.slice(0, 3).forEach(image => fireEvent.load(image));
  assert.equal(expanded(), 'false');
  fireEvent.pointerLeave(toggle(), { pointerType: 'mouse' });
  fireEvent.load(beef[3]);
  assert.equal(expanded(), 'false', 'A late layer must not reopen a burger after pointer leave');
  fireEvent.pointerEnter(toggle(), { pointerType: 'mouse' });
  layers().filter(image => !beef.includes(image)).forEach(image => fireEvent.load(image));
  assert.equal(expanded(), 'true');
  fireEvent.pointerLeave(toggle(), { pointerType: 'mouse' });
  assert.equal(expanded(), 'false');
  fireEvent.pointerEnter(toggle(), { pointerType: 'mouse' });
  fireEvent.keyDown(document, { key: 'Escape' });
  assert.equal(expanded(), 'false');

  show('Chicken', 'the-chicken-run');
  fireEvent.pointerEnter(toggle(), { pointerType: 'touch' });
  assert.equal(expanded(), 'false');
  fine = false;
  fireEvent.pointerDown(toggle(), { pointerType: 'touch' });
  fireEvent.click(toggle());
  assert.equal(layers().length, 4);
  fireEvent.error(layers()[1]);
  assert.equal(expanded(), 'false');
  assert.equal(hero.querySelector('img[data-show="true"]').dataset.product, 'the-chicken-run');
  fireEvent.click(toggle());
  layers().forEach(image => fireEvent.load(image));
  assert.equal(expanded(), 'true');
  fireEvent.keyDown(toggle(), { key: 'Escape' });
  assert.equal(expanded(), 'false');
  show('Shakes', 'oreo-vanilla-shake');
  assert.equal(toggle(), null);
});

test('The banner stays photographic and only visible kitchen reels play after hydration', t => {
  const { render, act, fireEvent, within, cleanup } = setupDOM(t);
  const observers = [];
  globalThis.IntersectionObserver = class {
    constructor(notify) { this.notify = notify; this.targets = new Set(); observers.push(this); }
    observe(target) { this.targets.add(target); }
    unobserve(target) { this.targets.delete(target); }
    disconnect() { this.targets.clear(); }
  };
  let reduce = true;
  window.matchMedia = media => ({ matches: reduce && media.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} });
  const proto = window.HTMLMediaElement.prototype;
  const playing = new Set();
  Object.defineProperty(proto, 'paused', { get() { return !playing.has(this); } });
  proto.play = async function () {
    playing.add(this);
    this.dispatchEvent(new Event('play'));
    this.dispatchEvent(new Event('playing'));
  };
  proto.pause = function () { if (playing.delete(this)) this.dispatchEvent(new Event('pause')); };
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const { CampaignHero, KitchenReels } = require(outfile);
  const errors = [];
  t.mock.method(console, 'error', (...args) => errors.push(String(args[0])));
  const content = React.createElement(React.Fragment, null,
    React.createElement('div', { id: 'banner' }, React.createElement(CampaignHero)),
    React.createElement('div', { id: 'kitchen' }, React.createElement(KitchenReels)));
  function checkBanner(root) {
    const banner = root.querySelector('#banner');
    const photo = banner.querySelector('img[src]');
    assert.ok(photo?.getAttribute('src'), 'The banner should have a product photo');
    assert.equal(banner.querySelector('video, audio, [as="video"], [src$=".mp4"]'), null);
    assert.doesNotMatch(banner.textContent, /\bfilm\b/i);
    assert.equal(within(banner).queryByRole('button', { name: /\b(play|replay|pause|resume|video|film)\b/i }), null);
    return photo;
  }
  // Exercise the actual observed elements without depending on a specific
  // visibility threshold, CSS class, or the duration of the autoplay delay.
  function setVisible(target, visible) {
    const observer = observers.find(item => item.targets.has(target));
    assert.ok(observer, 'Each reel should be observed for viewport changes');
    act(() => observer.notify([{ target, isIntersecting: visible, intersectionRatio: Number(visible) }]));
  }
  const timers = new Map();
  let nextTimer = 0;
  t.mock.method(window, 'setTimeout', (fn, delay, ...args) => {
    timers.set(++nextTimer, () => fn(...args));
    return nextTimer;
  });
  t.mock.method(window, 'clearTimeout', id => timers.delete(id));
  function flushTimers() {
    act(() => {
      for (const [id, run] of [...timers]) if (timers.delete(id)) run();
    });
  }
  const container = document.getElementById('root');
  container.innerHTML = renderToString(content);
  assert.equal(container.querySelectorAll('video').length, 0);
  const initialPhoto = checkBanner(container);
  render(content, { container, hydrate: true, onRecoverableError: error => errors.push(error.message) });
  assert.equal(checkBanner(container), initialPhoto, 'Hydration should keep the server-rendered photo');
  const kitchen = container.querySelector('#kitchen');
  const [first, second] = kitchen.querySelectorAll('video');
  assert.ok(first && second);
  setVisible(first, true);
  setVisible(second, true);
  flushTimers();
  assert.equal(playing.size, 0, 'Reduced motion must prevent autoplay');
  assert.ok(!first.hasAttribute('src') && !second.hasAttribute('src'));
  function toggle(video, action) {
    const control = within(kitchen).getAllByRole('button', { name: action })
      .find(button => button.getAttribute('aria-controls') === video.id);
    assert.ok(control, 'Each reel should have an accessible playback button');
    fireEvent.click(control);
  }
  toggle(first, /^play\b/i);
  assert.ok(first.muted && first.playsInline && playing.has(first));
  assert.ok(first.getAttribute('src'));
  toggle(first, /^pause\b/i);
  assert.equal(playing.size, 0);
  toggle(first, /^play\b/i);
  toggle(second, /^play\b/i);
  assert.ok(!playing.has(first) && playing.has(second));
  setVisible(second, false);
  assert.equal(playing.size, 0);
  cleanup();

  reduce = false;
  const normal = render(content);
  const clip = normal.container.querySelector('#kitchen video');
  setVisible(clip, true);
  setVisible(clip, false);
  flushTimers();
  assert.ok(!clip.hasAttribute('src'), 'Scrolling straight past should not load a reel');
  setVisible(clip, true);
  flushTimers();
  assert.ok(clip.muted && clip.playsInline && playing.has(clip));
  checkBanner(normal.container);
  setVisible(clip, false);
  assert.equal(playing.size, 0, 'Offscreen reels should pause');
  setVisible(clip, true);
  flushTimers();
  assert.equal(playing.size, 0, 'Autoplay should run only once per reel');
  cleanup();
  assert.deepEqual(errors, []);
});
