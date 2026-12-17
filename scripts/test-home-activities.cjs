// Local component tests for the interactive sections below the campaign banner.
const assert = require('node:assert/strict');
const { test, after, afterEach } = require('node:test');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-home-activities.cjs');
buildSync({
  stdin: { resolveDir: root, contents: `
    export { HomeMeal } from './src/components/home-meal';
    export { HomeGallery } from './src/components/home-gallery';
    export { KitchenReels } from './src/components/kitchen-reels';
    export { menuItems } from './src/data/menu';
    export { parts, readMeal } from './src/lib/meal';
  ` },
  outfile, bundle: true, platform: 'node', jsx: 'automatic',
  external: ['next/link', 'react', 'react/*', 'react-dom'],
  tsconfig: path.join(root, 'tsconfig.json'), loader: { '.css': 'empty', '.module.css': 'empty' },
});

const dom = new JSDOM('<body></body>', { url: 'https://brim.test/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.self = window;
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
const { render, fireEvent, act, cleanup, within } = require('@testing-library/react');
const { createElement } = require('react');
const { HomeMeal, HomeGallery, KitchenReels, menuItems, parts, readMeal } = require(outfile);
const button = (view, name) => view.getByRole('button', { name });
afterEach(cleanup);
after(() => dom.window.close());

test('Home meal selections and shuffle update the tray and meal review together', () => {
  const home = render(createElement(HomeMeal));
  const inputs = parts.map(part => home.getByRole('combobox', { name: 'Choose a ' + part }));
  function checkTray() {
    const link = new URL(home.getByRole('link', { name: 'Review my meal' }).href);
    assert.equal(link.pathname.replace(/\/$/, ''), '/build-a-meal');
    const { start, meal } = readMeal(link.search);
    assert.equal(start, 'review');
    const items = parts.map(part => meal[part]);
    assert.deepEqual(items.map(item => item.name), inputs.map(select => document.getElementById(select.getAttribute('aria-describedby')).textContent));
    const summary = items.map(item => item.name).join(', ');
    const tray = home.getByRole('img', { name: summary });
    assert.equal(home.getByRole('status').textContent, summary);
    assert.deepEqual([...tray.querySelectorAll('img')].map(img => img.getAttribute('src')), items.map(item => item.image));
  }
  checkTray();
  const selected = ['the-chicken-run', 'curly-fries', 'oreo-vanilla-shake'];
  inputs.forEach((select, i) => {
    fireEvent.click(select);
    const list = home.getByRole('listbox', { name: 'Choose a ' + parts[i] });
    assert.equal(list.id, select.getAttribute('aria-controls'));
    assert.equal(list.previousElementSibling, select);
    const item = menuItems.find(entry => entry.id === selected[i]);
    const option = within(list).getByRole('option', { name: item.name });
    assert.equal(option.querySelector('img').getAttribute('src'), item.image);
    fireEvent.click(option);
    assert.equal(select.getAttribute('aria-expanded'), 'false');
    assert.equal(home.queryByRole('listbox'), null);
    assert.ok(select.textContent.includes(item.name));
    checkTray();
  });
  fireEvent.click(button(home, 'Surprise me'));
  inputs.forEach((select, i) => assert.ok(!select.textContent.includes(menuItems.find(entry => entry.id === selected[i]).name)));
  checkTray();
});

test('Meal list supports keyboard navigation, dismissal and switching rows without changing other items', () => {
  const home = render(createElement(HomeMeal));
  const [burger, side, drink] = home.getAllByRole('combobox');
  const link = home.getByRole('link', { name: 'Review my meal' });
  const initial = link.href;
  const active = () => document.getElementById(burger.getAttribute('aria-activedescendant'));
  const key = key => fireEvent.keyDown(burger, { key });
  burger.focus();
  key('ArrowDown');
  assert.equal(active().getAttribute('aria-selected'), 'true');
  key('End');
  assert.equal(active().textContent, 'Veggie Burger');
  key('Home');
  key('ArrowDown');
  assert.equal(active().textContent, 'The Meltdown');
  key('Escape');
  assert.equal(home.queryByRole('listbox'), null);
  assert.equal(document.activeElement, burger);
  assert.equal(link.href, initial);
  key('c');
  key('h');
  assert.equal(active().textContent, 'Chicken Meltdown');
  key('Enter');
  assert.equal(new URL(link.href).searchParams.get('burger'), 'chicken-meltdown');
  for (const part of ['side', 'drink']) assert.equal(new URL(link.href).searchParams.get(part), new URL(initial).searchParams.get(part));
  fireEvent.click(side);
  fireEvent.click(drink);
  assert.equal(side.getAttribute('aria-expanded'), 'false');
  assert.equal(home.getByRole('listbox').id, drink.getAttribute('aria-controls'));
  fireEvent.click(document.body);
  assert.equal(home.queryByRole('listbox'), null);
  fireEvent.click(side);
  fireEvent.keyDown(side, { key: 'Tab' });
  assert.equal(home.queryByRole('listbox'), null);
});

test('Gallery keyboard navigation, related dishes, Escape and the close button work', () => {
  const home = render(createElement(HomeGallery));
  const photos = home.getAllByRole('button', { name: /^View photo / });
  fireEvent.click(photos[0]);
  const dialog = home.getByRole('dialog');
  const viewer = within(dialog);
  const checkPhoto = index => {
    assert.equal(viewer.getByRole('img').src, photos[index].querySelector('img').src);
    const related = viewer.getByRole('navigation', { name: 'Related menu items' });
    for (const link of within(related).getAllByRole('link')) {
      const url = new URL(link.href);
      assert.equal(url.pathname.replace(/\/$/, ''), '/menu');
      const item = menuItems.find(entry => entry.id === url.searchParams.get('item'));
      assert.ok(item, 'A linked item must exist on the menu');
      assert.equal(link.textContent.trim(), item.name);
    }
  };
  checkPhoto(0);
  fireEvent.keyDown(dialog, { key: 'ArrowRight' });
  checkPhoto(1);
  assert.equal(new URL(viewer.getByRole('link', { name: 'Oklahoma Onion Smash' }).href).searchParams.get('item'), 'oklahoma-onion-smash');
  fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
  checkPhoto(0);
  for (let i = 1; i < photos.length; i++) {
    fireEvent.click(button(viewer, 'Next photo'));
    checkPhoto(i);
  }
  // jsdom doesn't perform the default native dialog close action on Escape.
  if (fireEvent.keyDown(dialog, { key: 'Escape' }) && dialog.open &&
      fireEvent(dialog, new Event('cancel', { cancelable: true }))) act(() => dialog.close());
  assert.equal(home.queryByRole('dialog'), null);
  assert.equal(document.documentElement.style.overflow, '');
  fireEvent.click(photos[1]);
  fireEvent.click(button(home, 'Close gallery'));
  assert.equal(home.queryByRole('dialog'), null);
  assert.equal(document.documentElement.style.overflow, '');
});

test('Kitchen reels advance the story and pass the featured dish to keyboard ordering', async () => {
  const playing = new Set();
  const proto = window.HTMLMediaElement.prototype;
  Object.defineProperty(proto, 'paused', { configurable: true, get() { return !playing.has(this); } });
  proto.play = async function () {
    playing.add(this);
    this.dispatchEvent(new Event('play'));
    this.dispatchEvent(new Event('playing'));
  };
  proto.pause = function () { if (playing.delete(this)) this.dispatchEvent(new Event('pause')); };
  const home = render(createElement(KitchenReels));
  const steps = home.getByRole('list', { name: 'From grill to tray' });
  const activeStep = () => steps.querySelector('[aria-current="step"]').textContent;
  const first = button(home, 'Play The smash');
  const clip = document.getElementById(first.getAttribute('aria-controls'));
  fireEvent.click(first);
  assert.ok(playing.has(clip));
  assert.match(activeStep(), /Smash/);
  assert.ok(home.getByText(/firm press/i));
  clip.currentTime = 3;
  fireEvent.timeUpdate(clip);
  assert.match(activeStep(), /Stack/);
  assert.ok(home.getByText(/cheese melts/i));
  assert.equal(new URL(home.getByRole('link', { name: 'BRIM Burger' }).href).searchParams.get('item'), 'brim-burger');
  fireEvent.click(button(home, 'Play First bite'));
  assert.ok(clip.paused);
  fireEvent.timeUpdate(clip);
  assert.match(activeStep(), /Bite/);
  assert.equal(new URL(home.getByRole('link', { name: 'Commando Fries' }).href).searchParams.get('item'), 'commando-fries');
  const order = button(home, 'Order now');
  assert.ok(order instanceof window.HTMLButtonElement && order.tabIndex === 0 && !order.disabled);
  order.focus();
  assert.equal(document.activeElement, order);
  // Emulate the browser's keyboard activation of a native button in jsdom.
  await act(async () => {
    if (fireEvent.keyDown(order, { key: 'Enter' })) fireEvent.click(order, { detail: 0 });
  });
  const branchPicker = within(home.getByRole('dialog', { name: 'Pick your BRIM' }));
  assert.ok(branchPicker.getByText('Commando Fries'));
  assert.ok(button(branchPicker, /Luton/));
  assert.equal(playing.size, 0, 'Opening the branch picker should pause the reel');
  fireEvent.click(button(branchPicker, 'Close ordering'));
  assert.equal(home.queryByRole('dialog'), null);
});
