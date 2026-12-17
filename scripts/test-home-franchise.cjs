#!/usr/bin/env node
// No browser, storage, network or email. Render the actual franchising page and its homepage link.
const assert = require('node:assert/strict');
const { test, after, afterEach } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '..');
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => {
  if (!/navigation/i.test(error.message)) throw error;
});
const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://brim.test/franchising/', virtualConsole });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'FormData', 'MutationObserver', 'self']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = require('react');
const { render, cleanup, fireEvent } = require('@testing-library/react');
const requests = [];
globalThis.fetch = async (url, options) => {
  requests.push({ url, data: JSON.parse(options.body) });
  return requests.length === 1 ? Response.json({ status: 'unavailable' }, { status: 503 }) : Response.json({ status: 'local' }, { status: 201 });
};
afterEach(cleanup);
after(() => dom.window.close());

function load(staticMode) {
  const outfile = path.join(root, 'tmp', `test-home-franchise-${process.pid}-${staticMode}.cjs`);
  buildSync({
    stdin: {
      contents: "export { HomeFranchise } from './src/components/home-franchise'; export { default as Page } from './src/app/franchising/page';",
      resolveDir: root,
    },
    outfile, platform: 'node', bundle: true, format: 'cjs', jsx: 'automatic',
    external: ['react', 'react/*', 'next/link'], loader: { '.css': 'empty' },
    tsconfig: path.join(root, 'tsconfig.json'),
    define: { 'process.env.NODE_ENV': '"development"', 'process.env.NEXT_PUBLIC_BRIM_STATIC': staticMode ? '"1"' : '"0"' },
  });
  try { return require(outfile); }
  finally { fs.unlinkSync(outfile); }
}
const { HomeFranchise, Page } = load(false);

test('homepage has keyboard-accessible steps and links to the actual form', () => {
  const home = render(React.createElement(HomeFranchise));
  const tabs = home.getAllByRole('tab');
  assert.equal(tabs.length, 3);
  assert.equal(home.getByRole('tabpanel').id, tabs[0].getAttribute('aria-controls'));
  fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
  assert.equal(document.activeElement, tabs[2]);
  assert.equal(tabs[2].getAttribute('aria-selected'), 'true');
  fireEvent.keyDown(tabs[2], { key: 'Home' });
  assert.equal(document.activeElement, tabs[0]);
  fireEvent.click(tabs[1]);
  assert.match(home.getByRole('tabpanel').textContent, /town or city/);
  const link = new URL(home.getByRole('link', { name: 'Start your enquiry' }).href);
  assert.match(link.pathname, /^\/franchising\/?$/);
  home.unmount();
  const page = render(React.createElement(Page));
  assert.ok(page.container.querySelector(link.hash).contains(page.getByRole('form', { name: 'Franchise enquiry' })));
});

function controls(page) {
  const click = name => fireEvent.click(page.getByRole('button', { name }));
  const fill = (label, value) => fireEvent.input(page.getByLabelText(label), { target: { value } });
  return { click, fill };
}

test('guided form validates before advancing, preserves edits, reviews, retries and resets', async () => {
  const page = render(React.createElement(Page));
  const { click, fill } = controls(page);
  click('Continue');
  assert.ok(page.getByText(/Step 1 of 3/));
  fill(/Your name/, 'Sample Visitor');
  fill(/Email address/, 'guest@example.com');
  click('Continue');
  assert.match(document.activeElement.textContent, /Step 2 of 3/);
  fill(/Your message/, '  Too short  ');
  click('Review enquiry');
  assert.ok(page.getByText(/Step 2 of 3/));
  fill(/Your message/, 'I have questions about franchise costs.');
  fill(/Proposed location/, 'Leeds');
  click('Back');
  assert.equal(page.getByLabelText(/Your name/).value, 'Sample Visitor');
  click('Continue');
  assert.equal(page.getByLabelText(/Proposed location/).value, 'Leeds');
  click('Review enquiry');
  assert.ok(page.getByText(/Step 3 of 3/));
  assert.ok(page.getByText('Leeds'));
  click('Edit contact details');
  fill(/Your name/, 'Updated Name');
  click('Continue');
  click('Review enquiry');
  assert.ok(page.getByText('Updated Name'));
  assert.equal(requests.length, 0);
  click('Save locally');
  assert.match((await page.findByRole('alert')).textContent, /unavailable/);
  assert.equal(requests[0].url, '/api/enquiries/');
  assert.equal(requests[0].data.type, 'Franchising');
  assert.equal(requests[0].data.name, 'Updated Name');
  assert.equal(requests[0].data.location, 'Leeds');
  click('Save locally');
  assert.match((await page.findByRole('status')).textContent, /Saved locally/);
  click('Start another enquiry');
  assert.equal(page.getByLabelText(/Your name/).value, '');
  assert.ok(page.getByText(/Step 1 of 3/));
});

test('static export prepares an email draft only after the review step', () => {
  const count = requests.length;
  const page = render(React.createElement(load(true).Page));
  const { click, fill } = controls(page);
  fill(/Your name/, 'Test Guest');
  fill(/Email address/, 'guest@example.com');
  click('Continue');
  fill(/Your message/, 'Can I discuss potential locations?');
  click('Review enquiry');
  click('Create email draft');
  const draft = new URL(page.getByRole('link', { name: 'open the draft here' }).href);
  assert.equal(draft.protocol, 'mailto:');
  assert.match(draft.searchParams.get('subject'), /Franchising/);
  assert.match(draft.searchParams.get('body'), /potential locations/);
  assert.equal(requests.length, count);
});
