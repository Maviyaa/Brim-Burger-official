#!/usr/bin/env node
// Run with node scripts/test-meal-builder.cjs. No browser, network or system clipboard.
const assert = require('node:assert/strict');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-meal-builder.cjs');
buildSync({
  stdin: {
    resolveDir: root,
    contents: `
      export * from './src/lib/meal';
      export { MealBuilder } from './src/components/meal-builder';
      export { MenuExplorer } from './src/components/menu-explorer';
    `,
  },
  tsconfig: path.join(root, 'tsconfig.json'), outfile, bundle: true,
  platform: 'node', jsx: 'automatic', external: ['next/link', 'react', 'react/*', 'react-dom'],
  loader: { '.css': 'empty', '.module.css': 'empty' }, logLevel: 'error',
});
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://brim.test/menu/?item=the-chicken-run', pretendToBeVisual: true,
});
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.self = window;
globalThis.fetch = window.fetch = () => { throw Error('Unexpected network access'); };
window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
window.HTMLDialogElement.prototype.close ??= function () { this.open = false; };
const React = require('react');
const { render, fireEvent, act, cleanup, within } = require('@testing-library/react');
const { MenuExplorer, MealBuilder, readMeal, mealLink, choices, parts } = require(outfile);
const button = (view, name) => view.getByRole('button', { name });
const click = (view, name) => fireEvent.click(button(view, name));
const visit = path => act(() => {
  window.history.replaceState(null, '', path);
  window.dispatchEvent(new window.PopStateEvent('popstate'));
});

async function run() {
  const invalid = readMeal('?burger=sprite&side=not-real&drink=brim-brownie-special');
  assert.deepEqual(invalid, readMeal());
  assert.equal(readMeal('?burger=brim-burger&side=brim-burger&drink=sprite').start, 'side');
  assert.equal(readMeal('?burger=brim-burger&side=loaded&drink=wings').start, 'drink');
  assert.equal(readMeal('?side=loaded&drink=sprite').start, 'burger');
  const menu = render(React.createElement(MenuExplorer));
  const link = () => within(menu.getByRole('dialog')).queryByRole('link', { name: 'Make it a meal' });
  const chickenUrl = link().href;
  assert.equal(new URL(chickenUrl).pathname.replace(/\/$/, ''), '/build-a-meal');
  assert.equal(new URL(chickenUrl).search, '?burger=the-chicken-run');
  visit('/menu/?item=hot-tots');
  assert.equal(new URL(link().href).search, '?side=hot-tots');
  visit('/menu/?item=mango-shake');
  assert.equal(new URL(link().href).search, '?drink=mango-shake');
  visit('/menu/?item=brim-brownie-special');
  assert.equal(link(), null);
  cleanup();

  visit(chickenUrl);
  const view = render(React.createElement(MealBuilder));
  const step = name => assert.equal(button(view, name).getAttribute('aria-current'), 'step');
  const selected = name => assert.equal(button(view, name).getAttribute('aria-pressed'), 'true');
  step('Side');
  click(view, 'Burger');
  selected('The Chicken Run');
  assert.ok(button(view, 'More burger choices').disabled);
  click(view, 'Previous burger choices');
  assert.ok(button(view, 'Previous burger choices').disabled);
  click(view, 'More burger choices');
  selected('The Chicken Run');
  click(view, 'Choose a side');
  step('Side');
  click(view, 'More side choices');
  click(view, 'Hot Tots');
  selected('Hot Tots');
  click(view, 'Choose a drink');
  step('Drink');
  click(view, 'More drink choices');
  click(view, 'More drink choices');
  assert.ok(button(view, 'More drink choices').disabled);
  click(view, 'Sprite');
  click(view, 'Review my meal');
  step('Review');
  assert.ok(view.getByRole('img', { name: 'The Chicken Run, Hot Tots, Sprite' }));
  click(view, 'Change side, Hot Tots');
  selected('Hot Tots');
  click(view, 'Onion Rings');
  click(view, 'Review');
  const full = 'https://brim.test/build-a-meal/?burger=the-chicken-run&side=onion-rings&drink=sprite';
  assert.equal(window.location.href, full);
  assert.equal(window.history.length, 1);
  let buffer = '';
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { buffer = text; } } });
  await act(async () => { click(view, 'Copy meal list'); });
  assert.equal(buffer, 'The Chicken Run + Onion Rings + Sprite');
  assert.ok(view.getByText('Meal list copied.'));
  await act(async () => { click(view, 'Copy share link'); });
  assert.equal(buffer, full);
  navigator.clipboard.writeText = async () => { throw Error('Clipboard blocked'); };
  await act(async () => { click(view, 'Copy share link'); });
  const manual = view.getByRole('textbox', { name: 'Copy your meal' });
  assert.ok(manual.readOnly);
  assert.equal(manual.value, full);
  click(view, 'Choose a branch');
  const picker = view.getByRole('dialog', { name: 'Pick your BRIM' });
  click(within(picker), /^Luton/);
  assert.equal(within(picker).getByRole('link', { name: /Order direct/ }).href, 'https://www.brimluton.com/');
  fireEvent(picker, new window.Event('close'));
  assert.equal(view.queryByRole('dialog'), null);
  step('Review');

  const before = readMeal(window.location.search).meal;
  click(view, 'Surprise me');
  const after = readMeal(window.location.search);
  assert.equal(after.start, 'review');
  assert.equal(view.queryByRole('textbox', { name: 'Copy your meal' }), null);
  for (const part of parts) {
    assert.notEqual(after.meal[part].id, before[part].id);
    assert.ok(choices[part].includes(after.meal[part]));
  }
  assert.equal(window.location.href, new URL(mealLink(after.meal), full).href);
  visit('/build-a-meal/?burger=not-a-burger&side=hot-tots&drink=sprite');
  step('Burger');
  selected(readMeal().meal.burger.name);
  visit(full);
  step('Review');
  assert.ok(view.getByRole('img', { name: 'The Chicken Run, Onion Rings, Sprite' }));
  console.log('PASS meal links, validated choices, paging, editing, copying, branch handoff, shuffle and history');
  cleanup();
  visit('/menu/?category=beef-burgers');
  const first = render(React.createElement(MenuExplorer));
  click(first, 'Favourite Brim Burger');
  assert.equal(first.queryByRole('dialog'), null);
  assert.equal(button(first, 'Favourite Brim Burger').getAttribute('aria-pressed'), 'true');
  click(first, 'My favourites');
  assert.equal(first.getAllByRole('article').length, 1);
  assert.equal(window.location.search, '?category=saved');
  cleanup();
  const saved = render(React.createElement(MenuExplorer));
  assert.equal(saved.getAllByRole('article').length, 1);
  assert.ok(saved.getByRole('heading', { name: 'Brim Burger' }));
  click(saved, 'Favourite Brim Burger');
  assert.ok(saved.getByRole('heading', { name: 'No favourites yet.' }));
  click(saved, 'Beef Burgers');
  Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw Error('Private browsing'); } });
  click(saved, 'Favourite The Meltdown');
  assert.ok(saved.getByText(/until you leave/));
  click(saved, 'My favourites');
  assert.ok(saved.getByRole('heading', { name: 'The Meltdown' }));
  console.log('PASS heart toggles, saved menu, reload, removal and private browsing fallback');
}

run().catch(error => { console.error(error); process.exitCode = 1; })
  .finally(() => { cleanup(); window.close(); });
