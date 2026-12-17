#!/usr/bin/env node
// Exercise both sides of the form with a private scratch inbox and a fake SMTP transport.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, after, afterEach, mock } = require('node:test');
const { buildSync } = require('esbuild');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const tmp = path.join(root, 'tmp');
fs.mkdirSync(tmp, { recursive: true });
const home = fs.mkdtempSync(path.join(tmp, 'enquiries-'));
mock.method(os, 'homedir', () => home);
const deliveries = [];
let smtpFailure = false;
mock.method(require('nodemailer'), 'createTransport', options => ({
  async sendMail(mail) {
    if (smtpFailure) throw new Error('private server error');
    deliveries.push({ options, mail });
    return { accepted: [mail.to] };
  },
}));
for (const key of Object.keys(process.env)) {
  if (key.startsWith('BRIM_SMTP_') || key === 'BRIM_ENQUIRY_TO') delete process.env[key];
}

const origin = 'https://brim.test';
const dom = new JSDOM('<!doctype html><body></body>', { url: origin + '/contact/' });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'FormData', 'MutationObserver']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = require('react');
const { render, cleanup, fireEvent } = require('@testing-library/react');
afterEach(cleanup);
after(() => {
  mock.restoreAll();
  dom.window.close();
  if (path.dirname(home) === tmp && path.basename(home).startsWith('enquiries-')) {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

function load(mode) {
  const outfile = path.join(home, mode + '.cjs');
  buildSync({
    stdin: {
      contents: "export { POST } from './src/app/api/enquiries/route'; export { EnquiryForm } from './src/components/enquiry-form';",
      resolveDir: root,
    },
    outfile, platform: 'node', bundle: true, format: 'cjs', jsx: 'automatic',
    external: ['react', 'react/*', 'nodemailer'], loader: { '.css': 'empty' },
    tsconfig: path.join(root, 'tsconfig.json'),
    define: { 'process.env.NODE_ENV': JSON.stringify(mode), 'process.env.NEXT_PUBLIC_BRIM_STATIC': '"0"' },
  });
  return require(outfile);
}
const dev = load('development');
const prod = load('production');
const sample = { type: 'General enquiry', name: 'Test Guest', email: 'guest@example.com', message: 'Can you help with my visit?' };
const headers = { origin, 'Content-Type': 'application/json' };
function post(app, data, extraHeaders = {}) {
  return app.POST(new Request(origin + '/api/enquiries/', {
    method: 'POST', headers: { ...headers, ...extraHeaders },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  }));
}
function filledForm(app, email, variant = 'contact') {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/enquiries/');
    assert.equal(options.method, 'POST');
    return post(app, options.body, options.headers);
  };
  const view = render(React.createElement(app.EnquiryForm, { variant }));
  for (const [label, value] of [[/Your name/, sample.name], [/Email address/, email], [/Your message/, sample.message]]) {
    fireEvent.change(view.getByLabelText(label), { target: { value } });
  }
  return view;
}

test('invalid input, origin, body type, size, honeypot and header injection cannot reach the inbox', async () => {
  for (const data of [
    '{oops', null, [], { ...sample, type: 'Anything' }, { ...sample, name: '   ' },
    { ...sample, name: 123 }, { ...sample, email: 'x@example.com\r\nBcc: other@example.com' },
    { ...sample, email: 'two@example.com,one@example.com' }, { ...sample, message: 'short' },
    { ...sample, message: 'x'.repeat(2001) }, { ...sample, location: 'Unknown branch' },
    { ...sample, website: 'spam' }, { ...sample, to: 'attacker@example.com' },
  ]) assert.equal((await post(dev, data)).status, 400);
  assert.equal((await post(dev, sample, { origin: 'https://other.test' })).status, 403);
  assert.equal((await post(dev, sample, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await post(dev, sample, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post(dev, 'x'.repeat(21000))).status, 413);
  assert.equal((await post(dev, sample, { 'Content-Length': '21000' })).status, 413);
  assert.equal(fs.existsSync(path.join(home, '.brim')), false);
  assert.equal(deliveries.length, 0);
});

test('development franchise form stores a private local record and reports no email was sent', async () => {
  const view = filledForm(dev, 'franchise@example.com', 'franchise');
  fireEvent.change(view.getByLabelText(/Proposed location/), { target: { value: 'Leeds' } });
  fireEvent.change(view.getByLabelText(/your experience/), { target: { value: 'Catering' } });
  const submit = view.getByRole('button', { name: 'Save locally' });
  fireEvent.click(submit);
  assert.equal(submit.disabled, true);
  assert.match((await view.findByRole('status')).textContent, /Saved locally.*No email was sent/);
  const directory = path.join(home, '.brim', 'enquiries');
  const records = fs.readdirSync(directory);
  assert.equal(records.length, 1);
  const record = JSON.parse(fs.readFileSync(path.join(directory, records[0]), 'utf8'));
  assert.equal(record.type, 'Franchising');
  assert.equal(record.location, 'Leeds');
  assert.equal(record.experience, 'Catering');
  assert.equal(record.website, undefined);
  assert.equal(deliveries.length, 0);
});

test('repeated submissions are limited by normalised address', async () => {
  for (let i = 0; i < 4; i++) assert.equal((await post(dev, sample)).status, 201);
  const response = await post(dev, { ...sample, email: 'GUEST@example.com' });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '600');
});

test('production without SMTP preserves input and offers the visitor a manual email draft', async () => {
  const view = filledForm(prod, 'fallback@example.com');
  fireEvent.click(view.getByRole('button', { name: 'Send enquiry' }));
  assert.match((await view.findByRole('alert')).textContent, /unavailable/);
  assert.equal(view.getByLabelText(/Your message/).value, sample.message);
  assert.match(view.getByRole('link', { name: 'open an email draft' }).href, /^mailto:info@brimburgers\.com\?/);
  assert.equal(deliveries.length, 0);
});

test('production sends only to the configured recipient, via TLS, using a fixed sender', async () => {
  Object.assign(process.env, {
    BRIM_SMTP_HOST: 'smtp.example.com', BRIM_SMTP_USER: 'test', BRIM_SMTP_PASS: 'mock-only',
    BRIM_SMTP_FROM: 'website@example.com', BRIM_ENQUIRY_TO: 'inbox@example.com',
  });
  const view = filledForm(prod, 'reply@example.com');
  fireEvent.click(view.getByRole('button', { name: 'Send enquiry' }));
  assert.match((await view.findByRole('status')).textContent, /accepted for delivery/);
  assert.equal(deliveries.length, 1);
  const { options, mail } = deliveries[0];
  assert.equal(options.requireTLS, true);
  assert.equal(mail.to, 'inbox@example.com');
  assert.equal(mail.from, 'website@example.com');
  assert.equal(mail.replyTo, 'reply@example.com');
  assert.equal(mail.subject, 'BRIM — General enquiry');
  assert.ok(mail.text.includes(sample.message));
  assert.equal(view.getByLabelText(/Your message/).value, '');
});

test('SMTP failures return a generic error and never claim success', async () => {
  smtpFailure = true;
  const response = await post(prod, { ...sample, email: 'failed@example.com' });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'unavailable' });
  assert.equal(deliveries.length, 1);
});
