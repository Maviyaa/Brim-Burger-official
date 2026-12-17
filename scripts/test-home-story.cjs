const assert = require('node:assert/strict');
const { test, after, afterEach } = require('node:test');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-home-story.cjs');
buildSync({
  stdin: { resolveDir: root, contents: `
    export { HomeStory } from './src/components/home-story';
    export { HomeReviews } from './src/components/home-reviews';
    export { openLocations } from './src/data/locations';
  ` },
  outfile, bundle: true, platform: 'node', jsx: 'automatic',
  external: ['next/link', 'react', 'react/*', 'react-dom'],
  tsconfig: path.join(root, 'tsconfig.json'), loader: { '.module.css': 'empty' },
});

const dom = new JSDOM('<body></body>', { url: 'https://brim.test/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.self = window;
const { render, fireEvent, act, cleanup } = require('@testing-library/react');
const { createElement } = require('react');
const { HomeStory, HomeReviews, openLocations } = require(outfile);
afterEach(cleanup);
after(() => dom.window.close());

test('Milestones change the photo, accessible panel and matching branch link', () => {
  const view = render(createElement(HomeStory));
  const tabs = view.getAllByRole('tab');
  const photos = new Set();
  for (const tab of tabs) {
    fireEvent.click(tab);
    assert.equal(tab.getAttribute('aria-selected'), 'true');
    assert.equal(view.getByRole('tabpanel').id, tab.getAttribute('aria-controls'));
    const target = new URL(view.getByRole('link').href);
    assert.equal(target.hash, '#branch-details');
    const branch = openLocations.find(item => item.id === target.searchParams.get('branch'));
    assert.ok(tab.getAttribute('aria-label').endsWith(branch.name.replace(/^Brim /, '')));
    photos.add(view.getByRole('img').src);
  }
  assert.equal(photos.size, 4);
  fireEvent.keyDown(tabs.at(-1), { key: 'ArrowRight' });
  assert.equal(document.activeElement, tabs[0]);
  fireEvent.keyDown(tabs[0], { key: 'End' });
  assert.equal(document.activeElement, tabs.at(-1));
});

test('Static review excerpts retain their source and never call the Places endpoint', t => {
  const get = t.mock.method(globalThis, 'fetch', () => { throw Error('Unexpected fetch'); });
  const view = render(createElement(HomeReviews, { live: false }));
  const quote = () => view.container.querySelector('blockquote');
  const first = quote().textContent;
  assert.equal(new URL(quote().cite).hostname, 'hertspulse.co.uk');
  fireEvent.click(view.getByRole('button', {name: 'Previous review'}));
  assert.notEqual(quote().textContent, first);
  fireEvent.click(view.getByRole('button', {name: 'Next review'}));
  assert.equal(quote().textContent, first);
  assert.equal(get.mock.callCount(), 0);
});

test('Visible live reviews link the author and the original while failures retain sourced excerpts', async t => {
  let notify;
  globalThis.IntersectionObserver = class {
    constructor(fn) { notify = fn; }
    observe() {}
    disconnect() {}
  };
  const google = 'https://www.google.com/maps/';
  const entry = { author: 'Test author', authorUrl: google + 'contrib/1', url: google + 'reviews/2',
    published: 'Yesterday', text: 'Fixture for the display test.', rating: 3 };
  let ok = false;
  const get = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/google-reviews/');
    assert.equal(options.cache, 'no-store');
    return { ok, json: async () => ({ mapsUrl: google, reviews: [entry] }) };
  });
  for (const enabled of [false, true]) {
    ok = enabled;
    const view = render(createElement(HomeReviews, { live: true }));
    const before = get.mock.callCount();
    await act(async () => notify([{isIntersecting: false}]));
    assert.equal(get.mock.callCount(), before);
    await act(async () => notify([{isIntersecting: true}]));
    assert.equal(get.mock.callCount(), before + 1);
    if (enabled) {
      assert.equal(view.getByRole('link', { name: 'Test author' }).href, entry.authorUrl);
      assert.equal(view.getByRole('link', { name: /View original/ }).href, entry.url);
      assert.ok(view.getByLabelText('3 out of 5 stars'));
      assert.equal(view.queryByText(/Herts Pulse/), null);
    } else assert.ok(view.getByText(/Herts Pulse/));
    cleanup();
  }
});
