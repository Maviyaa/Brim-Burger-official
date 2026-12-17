// Exercise the homepage cards against the real saved-menu filter and meal reader.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-favourites.cjs');
buildSync({
  stdin: { resolveDir: root, contents: `
    export { Favourites } from './src/components/favourites';
    export { MenuExplorer } from './src/components/menu-explorer';
    export { readMeal } from './src/lib/meal';
  ` },
  outfile, bundle: true, platform: 'node', jsx: 'automatic',
  external: ['next/link', 'react', 'react/*', 'react-dom'],
  tsconfig: path.join(root, 'tsconfig.json'), loader: { '.css': 'empty', '.module.css': 'empty' },
});

test('Favourites saves full-menu items, previews dishes and selects complete meal suggestions', t => {
  const dom = new JSDOM('<body></body>', { url: 'https://brim.test/', pretendToBeVisual: true });
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
  }
  globalThis.self = window;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  window.HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  const { render, fireEvent, cleanup, within } = require('@testing-library/react');
  const { createElement } = require('react');
  const { Favourites, MenuExplorer, readMeal } = require(outfile);
  t.after(() => { cleanup(); dom.window.close(); });
  const key = 'brim.saved-menu-items.v1';
  window.localStorage.setItem(key, JSON.stringify(['curly-fries', 'wings']));
  const home = render(createElement(Favourites));
  const button = name => home.getByRole('button', { name });
  assert.equal(button('Favourite Wings').getAttribute('aria-pressed'), 'true');
  fireEvent.click(button('Favourite Wings'));
  assert.deepEqual(JSON.parse(window.localStorage.getItem(key)), ['curly-fries']);
  const anchor = new URL(home.getByRole('link', { name: 'Build your meal' }).href);
  assert.equal(anchor.pathname + anchor.hash, '/#build-your-meal');

  for (const [name, burger] of [
    ['Oklahoma Onion Smash', 'oklahoma-onion-smash'], ['The Chicken Run', 'the-chicken-run'], ['Fiery BRIMstone', 'fiery-brimstone'],
  ]) {
    const trigger = button('Quick view ' + name);
    fireEvent.click(trigger);
    const dialog = home.getByRole('dialog', { name });
    assert.ok(dialog.contains(document.activeElement));
    const preview = within(dialog);
    const link = new URL(preview.getByRole('link', { name: 'Build this meal' }).href);
    assert.equal(link.pathname.replace(/\/$/, ''), '/build-a-meal');
    const { meal, start } = readMeal(link.search);
    assert.equal(start, 'review');
    assert.equal(meal.burger.id, burger);
    assert.equal(meal.side.categoryId, 'brim-fries');
    assert.ok(meal.drink.id.endsWith('-shake'));
    assert.ok(preview.getByText(meal.side.name) && preview.getByText(meal.drink.name));
    fireEvent.click(preview.getByRole('button', { name: 'Favourite ' + name }));
    fireEvent.keyDown(dialog, { key: 'Escape' });
    assert.equal(home.queryByRole('dialog'), null);
    assert.equal(document.activeElement, trigger);
    assert.equal(button('Favourite ' + name).getAttribute('aria-pressed'), 'true');
  }
  fireEvent.click(button('Quick view Wings'));
  const wings = within(home.getByRole('dialog', { name: 'Wings' }));
  assert.equal(wings.queryByRole('link', { name: 'Build this meal' }), null);
  fireEvent.click(wings.getByRole('button', { name: 'Close quick view' }));
  assert.equal(document.documentElement.style.overflow, '');
  const saved = home.getByRole('link', { name: 'My favourites (4)' });
  window.history.replaceState(null, '', saved.href);
  cleanup();
  const menu = render(createElement(MenuExplorer));
  assert.ok(menu.getByRole('heading', { name: 'Curly Fries' }));
  assert.ok(menu.getByRole('heading', { name: 'Oklahoma Onion Smash' }));
  assert.equal(menu.queryByRole('heading', { name: 'Wings' }), null);
});
