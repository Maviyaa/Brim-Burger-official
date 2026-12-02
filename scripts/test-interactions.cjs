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
      "export { AnimatedHero } from './src/components/animated-hero';",
      "export { EnquiryForm } from './src/components/enquiry-form';",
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
  'window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement',
  'HTMLTextAreaElement', 'HTMLFormElement', 'Node', 'Event', 'MouseEvent',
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
const { render, fireEvent, cleanup, act } = require('@testing-library/react');
const { MenuExplorer, LocationExplorer, EnquiryForm, AnimatedHero } = require(output);
let reducedPreference = false;
dom.window.matchMedia = (query) => ({ matches: query.includes('reduced-motion') ? reducedPreference : true, media: query, addEventListener() {}, removeEventListener() {} });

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

try {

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
    fireEvent.click(view.getByRole('button',{name:/Next flavour/}));
    assert.match(view.getByRole('link',{name:'Shake things up'}).href,/category=shakes-desserts/);
  });

  test('Hero advances automatically and stays put when paused', () => {
    const { mock } = require('node:test');
    mock.timers.enable({apis:['setTimeout']});
    try {
      const view=renderComponent(AnimatedHero);
      act(()=>mock.timers.tick(8000));
      assert.equal(view.getByRole('button',{name:'Crispy chicken'}).getAttribute('aria-pressed'),'true');
      fireEvent.click(view.getByRole('button',{name:'Pause animations'}));
      act(()=>mock.timers.tick(16000));
      assert.equal(view.getByRole('button',{name:'Crispy chicken'}).getAttribute('aria-pressed'),'true');
    } finally { cleanup(); mock.timers.reset(); }
  });
  test('Hero pause stops motion and play resumes it', () => {
    const view=renderComponent(AnimatedHero);
    fireEvent.click(view.getByRole('button',{name:'Pause animations'}));
    assert.equal(view.container.querySelector('.motion-experience').dataset.moving,'false');
    fireEvent.click(view.getByRole('button',{name:'Play animations'}));
    assert.equal(view.container.querySelector('.motion-experience').dataset.moving,'true');
  });
  test('Horizontal swipe changes scene; vertical scrolling does not', () => {
    const view=renderComponent(AnimatedHero);
    const stage=view.getByRole('img',{name:/The BRIM Burger/});
    fireEvent.touchStart(stage,{touches:[{clientX:200,clientY:100}]});
    fireEvent.touchEnd(stage,{changedTouches:[{clientX:190,clientY:220}]});
    assert.equal(view.getByRole('button',{name:'Beef burgers'}).getAttribute('aria-pressed'),'true');
    fireEvent.touchStart(stage,{touches:[{clientX:250,clientY:100}]});
    fireEvent.touchEnd(stage,{changedTouches:[{clientX:100,clientY:110}]});
    assert.equal(view.getByRole('button',{name:'Crispy chicken'}).getAttribute('aria-pressed'),'true');
  });
  test('Reduced motion disables autoplay and keeps manual navigation', () => {
    reducedPreference=true;
    const view=renderComponent(AnimatedHero);
    assert.equal(view.container.querySelector('.motion-experience').dataset.playing,'false');
    assert.equal(view.getByRole('button',{name:'Animations disabled by your motion preference'}).disabled,true);
    fireEvent.keyDown(view.getByRole('region',{name:'Discover BRIM favourites'}),{key:'ArrowLeft'});
    assert.equal(view.getByRole('button',{name:'Shakes'}).getAttribute('aria-pressed'),'true');
    reducedPreference=false;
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

  test('Location deep link and branch selection update details and URL', () => {
    setUrl('/locations/?branch=uk-edinburgh');
    const view = renderComponent(LocationExplorer);
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
    assert.ok(view.getByText('99 Nicolson Street, Edinburgh, EH8 9BY'));
    fireEvent.click(view.getByRole('button', { name: /^Luton/ }));
    assert.ok(view.getByRole('heading', { name: 'Luton', level: 2 }));
    assert.ok(view.getByText('32 Kimpton Rd, Luton, LU2 0SX'));
    assert.equal(new URL(dom.window.location.href).searchParams.get('branch'), 'uk-luton');
    const directions = view.getByRole('link', { name: /^Get directions/ });
    assert.match(directions.href, /destination=51\.8749,-0\.3982/);
  });

  test('Coming-soon restaurants do not offer misleading directions', () => {
    setUrl('/locations/');
    const view = renderComponent(LocationExplorer);
    fireEvent.click(view.getByRole('button', { name: /^Ilford Lane/ }));
    assert.ok(view.getByRole('heading', { name: 'Ilford Lane', level: 2 }));
    assert.equal(view.queryByRole('link', { name: /^Get directions/ }), null);
    assert.ok(view.getByText(/Opening details will be announced soon/));
  });

  test('Location selection follows a valid browser-history query change', () => {
    setUrl('/locations/?branch=uk-luton');
    const view = renderComponent(LocationExplorer);
    act(() => {
      dom.window.history.replaceState(dom.window.history.state, '', '/locations/?branch=uk-edinburgh');
      dom.window.dispatchEvent(new dom.window.PopStateEvent('popstate'));
    });
    assert.ok(view.getByRole('heading', { name: 'Edinburgh', level: 2 }));
  });

  test('Whitespace-only name/message show validation and create no draft', () => {
    setUrl('/contact/');
    const view = renderComponent(EnquiryForm);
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
    const view = renderComponent(EnquiryForm);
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
    const view = renderComponent(EnquiryForm);
    const enquiryType = view.getByLabelText('What’s it about?');
    fireEvent.change(enquiryType, { target: { value: 'Franchising' } });
    assert.equal(view.getByLabelText(/Proposed location/).tagName, 'INPUT');
    assert.ok(view.getByLabelText(/A little about your experience/));
    assert.equal(view.queryByLabelText(/^Restaurant/), null);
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
