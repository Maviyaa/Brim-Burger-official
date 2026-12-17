#!/usr/bin/env node
// Run with node scripts/test-branch-distance.cjs. Positions and permission errors are simulated.
const assert = require('node:assert/strict');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-branch-distance.cjs');
buildSync({
  stdin: {
    resolveDir: root,
    contents: `
      export * from './src/lib/branch-distance';
      export { locations } from './src/data/locations';
      export { LocationExplorer } from './src/components/location-explorer';
      export { OrderButton } from './src/components/order-button';
    `,
  },
  tsconfig: path.join(root, 'tsconfig.json'), outfile, bundle: true,
  platform: 'node', jsx: 'automatic', external: ['next/link', 'react', 'react/*', 'react-dom'],
  loader: { '.css': 'empty', '.module.css': 'empty' }, logLevel: 'error',
});

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://brim.test/locations/?branch=uk-edinburgh', pretendToBeVisual: true,
});
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.self = window;
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.fetch = window.fetch = () => { throw Error('Unexpected network access'); };
window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
const React = require('react');
const { render, fireEvent, act, cleanup, within } = require('@testing-library/react');
const { LocationExplorer, OrderButton, locations, branchDistances, distanceLabel, nearestFirst } = require(outfile);
const here = { latitude: 51.8749, longitude: -0.3982 };
const distances = branchDistances(here.latitude, here.longitude);
const ordered = nearestFirst(locations, distances);
assert.equal(ordered[0].id, 'uk-luton');
assert.equal(locations[0].id, 'uk-hemel-hempstead');
assert.equal(distanceLabel(distances, 'uk-luton'), '< 0.1 mi');
assert.ok(Math.abs(distances.get('uk-hemel-hempstead') - 9.51) < .1);
assert.ok(ordered.slice(0, 6).every(branch => branch.status === 'open'));
assert.ok(ordered.slice(6).every(branch => branch.status === 'coming-soon'));

const calls = [];
navigator.geolocation = {
  getCurrentPosition(success, failure) { calls.push({ success, failure }); },
};
const click = (view, name) => fireEvent.click(view.getByRole('button', { name }));
try {
  const view = render(React.createElement(LocationExplorer));
  assert.equal(calls.length, 0);
  assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
  click(view, 'Use my location');
  assert.ok(view.getByText('Finding nearby branches…'));
  click(view, 'Cancel search');
  act(() => calls[0].success({ coords: here }));
  assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
  click(view, 'Use my location');
  act(() => calls[1].failure({ code: 1 }));
  assert.ok(view.getByText(/Location access is off/));
  click(view, 'Use my location');
  act(() => calls[2].success({ coords: here }));
  assert.ok(view.getByRole('heading', { name: 'Luton', level: 2 }));
  const select = view.getByRole('combobox', { name: 'Choose your BRIM' });
  assert.match(select.options[0].text, /Luton · < 0.1 mi/);
  assert.equal(window.location.search, '?branch=uk-luton');
  assert.equal(window.localStorage.length + window.sessionStorage.length, 0);
  assert.equal(view.container.querySelector('.globe-marker').dataset.locationId, 'uk-luton');
  click(view, 'Coming soon');
  assert.equal(select.options.length, 2);
  assert.ok(view.getByText(/Nearest upcoming/));
  click(view, 'Open');
  assert.equal(select.options.length, 6);
  assert.equal(select.value, 'uk-luton');
  click(view, 'Clear location');
  assert.equal(select.options[0].text, 'Hemel Hempstead');
  assert.equal(select.value, 'uk-luton');
  cleanup();

  let parentClosed = false;
  document.documentElement.style.overflow = 'hidden';
  const entry = render(React.createElement('dialog', { open: true, 'aria-label': 'My meal', onClose: () => { parentClosed = true; } },
    React.createElement(OrderButton, null, 'Choose restaurant')));
  click(entry, 'Choose restaurant');
  const picker = entry.getByRole('dialog', { name: 'Pick your BRIM' });
  const dialog = within(picker);
  assert.equal(calls.length, 3);
  click(dialog, 'Use my location');
  act(() => calls[3].failure({ code: 3 }));
  assert.ok(dialog.getByText(/Location request timed out/));
  click(dialog, 'Use my location');
  act(() => calls[4].success({ coords: here }));
  assert.equal(dialog.getAllByRole('button').filter(button => button.querySelector('strong'))[0].querySelector('strong').firstChild.textContent, 'Luton');
  fireEvent.change(dialog.getByRole('searchbox'), { target: { value: 'EH8' } });
  assert.equal(dialog.queryByRole('button', { name: /Luton/ }), null);
  click(dialog, /Edinburgh/);
  assert.match(dialog.getByRole('link', { name: /Order direct/ }).href, /brimedinburgh\.com/);
  click(dialog, 'Change branch');
  click(dialog, 'Clear location');
  assert.equal(dialog.getByRole('searchbox').value, 'EH8');
  delete navigator.geolocation;
  click(dialog, 'Use my location');
  assert.ok(dialog.getByText(/Location is unavailable/));
  assert.ok(dialog.getByRole('button', { name: /Edinburgh/ }));
  fireEvent(picker, new window.Event('close'));
  assert.equal(parentClosed, false);
  assert.equal(document.documentElement.style.overflow, 'hidden');
  assert.equal(entry.queryByRole('dialog', { name: 'Pick your BRIM' }), null);
  console.log('PASS nearest BRIM, opt-in geolocation, filters, ordering, cancellation and manual fallback');
} finally {
  cleanup();
  window.close();
}
