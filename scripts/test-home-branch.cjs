#!/usr/bin/env node
// Run with node scripts/test-home-branch.cjs. No real location or network access.
const assert = require('node:assert/strict');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-home-branch.cjs');
buildSync({
  stdin: {
    resolveDir: root,
    contents: `
      export * from './src/components/home-branch-finder';
      export { openLocations } from './src/data/locations';
    `,
  },
  tsconfig: path.join(root, 'tsconfig.json'), outfile, bundle: true,
  platform: 'node', jsx: 'automatic', external: ['next/link', 'react', 'react/*', 'react-dom'],
  loader: { '.css': 'empty', '.module.css': 'empty' }, logLevel: 'error',
});
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://brim.test/', pretendToBeVisual: true,
});
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.self = window;
globalThis.fetch = window.fetch = () => { throw Error('Unexpected network access'); };
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
const React = require('react');
const { render, fireEvent, act, cleanup, within } = require('@testing-library/react');
const { HomeBranchFinder, branchHoursAt, openLocations } = require(outfile);
const at = (id, when) => branchHoursAt(openLocations.find(branch => branch.id === 'uk-' + id), new Date(when));

async function run() {
  assert.equal(at('luton', '2026-06-05T10:59Z').open, false);
  assert.equal(at('luton', '2026-06-05T11:00Z').open, true); // Noon in British Summer Time.
  assert.equal(at('luton', '2026-06-05T22:00Z').open, false);
  assert.equal(at('hemel-hempstead', '2026-12-18T23:59Z').open, true); // Friday GMT.
  assert.equal(at('hemel-hempstead', '2026-12-19T00:00Z').open, false);
  assert.equal(at('hemel-hempstead', '2026-12-20T23:00Z').open, false); // Sunday.
  assert.equal(at('hemel-hempstead', '2026-12-21T12:00Z').open, true);
  assert.equal(at('high-barnet', '2026-12-18T19:00Z'), null);
  assert.equal(at('high-barnet', '2026-06-06T22:59Z').open, true);
  assert.equal(at('high-barnet', '2026-06-06T23:00Z').open, false);
  assert.equal(at('edinburgh', '2026-12-17T17:00Z'), null);

  const requests = [];
  navigator.geolocation = { getCurrentPosition(ok, fail) { requests.push({ ok, fail }); } };
  const view = render(React.createElement(HomeBranchFinder));
  const section = view.getByRole('region', { name: 'Find a BRIM.' });
  const panel = within(view.getByRole('tabpanel'));
  const button = name => view.getByRole('button', { name });
  const tab = name => view.getByRole('tab', { name });
  const active = () => view.getByRole('tab', { selected: true });
  assert.equal(section.id, 'find-your-brim');
  assert.equal(view.getAllByRole('tab').length, openLocations.length);
  assert.equal(requests.length, 0);
  assert.match(active().textContent, /Hemel Hempstead/);
  act(() => tab(/Luton/).focus());
  assert.equal(active(), tab(/Luton/));
  assert.match(panel.getByRole('link', { name: /branch details/ }).href, /branch=uk-luton#branch-details/);
  fireEvent.keyDown(active(), { key: 'End' });
  assert.equal(document.activeElement, tab(/Edinburgh/));
  assert.match(panel.getByRole('link', { name: /Check opening hours/ }).href, /Edinburgh/);
  fireEvent.keyDown(active(), { key: 'ArrowDown' });
  assert.equal(active(), tab(/Hemel Hempstead/));
  fireEvent.pointerOver(tab(/Hammersmith/), { pointerType: 'mouse' });
  await act(async () => { await new Promise(done => setTimeout(done, 175)); });
  assert.equal(active(), tab(/Hammersmith/));
  fireEvent.click(tab(/Edgware Road/));
  assert.match(panel.getByRole('link', { name: /Directions/ }).href, /destination=51.51731,-0.16664/);
  fireEvent.click(button('Use my location'));
  act(() => requests[0].fail({ code: 1 }));
  assert.ok(view.getByText(/Location access is off/));
  fireEvent.click(tab(/Luton/));
  assert.equal(view.queryByText(/Location access is off/), null);
  fireEvent.click(button('Use my location'));
  act(() => requests[1].ok({ coords: { latitude: 55.94473, longitude: -3.18407 } }));
  assert.equal(view.getAllByRole('tab')[0], tab(/Edinburgh/));
  assert.match(active().textContent, /Edinburgh< 0.1 mi/);
  assert.match(panel.getByRole('link', { name: /Directions/ }).href, /destination=55.94473,-3.18407/);
  fireEvent.click(button('Clear location'));
  assert.match(view.getAllByRole('tab')[0].textContent, /Hemel Hempstead/);
  assert.equal(active(), tab(/Edinburgh/));
  fireEvent.click(button('Order online from BRIM Edinburgh'));
  const dialog = within(view.getByRole('dialog', { name: 'Edinburgh' }));
  assert.equal(dialog.getByRole('link', { name: /Order direct/ }).href, 'https://www.brimedinburgh.com/');
  console.log('PASS home branches, keyboard, hover, ordering, opt-in distances, UK hours and missing data');
}

run().catch(error => { console.error(error); process.exitCode = 1; })
  .finally(() => { cleanup(); window.close(); });
