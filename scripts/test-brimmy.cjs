#!/usr/bin/env node
/* Brimmy's factual replies and chat interactions. No browser or network requests. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'tmp', 'test-brimmy.cjs');
fs.mkdirSync(path.dirname(output), { recursive: true });
buildSync({
  stdin: {
    contents: [
      "export { Brimmy } from './src/components/brimmy';",
      "export { getBrimmyReply, brimmyQuickActions } from './src/lib/brimmy';",
      "export { getContextualBrimmyReply } from './src/lib/brimmy-context';",
      "export { menuCategories } from './src/data/menu';",
      "export { locations } from './src/data/locations';",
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

const domErrors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => domErrors.push(error));
const dom = new JSDOM('<!doctype html><html><body><main id="main-content"></main></body></html>', {
  url: 'https://brim.test/',
  pretendToBeVisual: true,
  virtualConsole,
});
for (const key of [
  'window', 'document', 'navigator', 'Window', 'Element', 'HTMLElement', 'HTMLInputElement',
  'HTMLDialogElement', 'HTMLAnchorElement', 'HTMLTextAreaElement', 'HTMLFormElement', 'Node',
  'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent', 'FormData', 'MutationObserver', 'getComputedStyle',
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
let networkAttempts = 0;
globalThis.fetch = dom.window.fetch = () => {
  networkAttempts += 1;
  throw new Error('Brimmy must not make network requests.');
};
let reducedMotion = true;
dom.window.matchMedia = query => ({
  media: query, matches: query.includes('reduced-motion') && reducedMotion,
  addEventListener() {}, removeEventListener() {},
});
dom.window.HTMLElement.prototype.scrollTo = function (options) { this.scrollTop = options?.top || 0; };
dom.window.HTMLElement.prototype.scrollIntoView = function () {};

// jsdom has dialog elements but no top layer, showModal, focus management or Escape default action.
dom.window.HTMLDialogElement.prototype.showModal = function () {
  this._returnFocus = document.activeElement;
  this.setAttribute('open', '');
  const first = this.querySelector('[autofocus], button, input, [tabindex]');
  (first || this).focus();
};
dom.window.HTMLDialogElement.prototype.close = function () {
  if (!this.open) return;
  this.removeAttribute('open');
  this.dispatchEvent(new dom.window.Event('close'));
  this._returnFocus?.focus();
};

const React = require('react');
const { render, fireEvent, cleanup, act, within, waitFor } = require('@testing-library/react');
const { Brimmy, getBrimmyReply, getContextualBrimmyReply, brimmyQuickActions, menuCategories, locations } = require(output);
const menuItems = menuCategories.flatMap(category => category.items);
let passed = 0;

async function test(name, run) {
  cleanup();
  try {
    await run();
    assert.equal(domErrors.length, 0, domErrors.map(error => error.message).join('\n'));
    assert.equal(networkAttempts, 0, 'Local chat must never attempt network access');
    console.log(`PASS ${name}`);
    passed += 1;
  } finally {
    cleanup();
    reducedMotion = true;
  }
}
function replyText(reply) {
  return [reply.text, ...(reply.cards || []).map(card => `${card.title} ${card.detail} ${card.meta || ''}`)].join('\n');
}
function openChat() {
  const view = render(React.createElement(Brimmy));
  const launcher = view.getByRole('button', { name: 'Ask Brimmy' });
  launcher.focus();
  fireEvent.click(launcher);
  return { view, launcher, dialog: view.getByRole('dialog', { name: 'Brimmy' }) };
}
function submitMessage(view, message) {
  fireEvent.change(view.getByLabelText('Your message'), { target: { value: message } });
  fireEvent.submit(view.getByLabelText('Your message').closest('form'));
}
async function finishReply(view) {
  await waitFor(() => {
    assert.equal(Boolean(view.queryByRole('status', { name: 'Brimmy is typing' })), false);
  }, { timeout: 6000, interval: 25 });
}
async function send(view, message) {
  submitMessage(view, message);
  await finishReply(view);
}
function latestAnswer(view) {
  const answers = view.container.querySelectorAll('.brimmy-message--assistant');
  return answers[answers.length - 1];
}
function answerText(view) {
  return latestAnswer(view)?.querySelector('.brimmy-bubble > p')?.textContent || '';
}
async function allowTimers(milliseconds) {
  await act(async () => { await new Promise(resolve => setTimeout(resolve, milliseconds)); });
}
async function withReplyClock(run) {
  const originalSetTimeout = dom.window.setTimeout;
  const originalClearTimeout = dom.window.clearTimeout;
  const originalNow = Object.getOwnPropertyDescriptor(dom.window.performance, 'now');
  const timers = new Map();
  let now = 0;
  let nextTimer = 0;
  let callbacks = 0;
  dom.window.setTimeout = (callback, delay = 0, ...args) => {
    const id = ++nextTimer;
    timers.set(id, { at: now + Math.max(0, Number(delay)), callback, args });
    return id;
  };
  dom.window.clearTimeout = id => timers.delete(id);
  Object.defineProperty(dom.window.performance, 'now', { configurable: true, value: () => now });
  function advance(milliseconds, late) {
    const target = now + milliseconds;
    act(() => {
      if (late) now = target;
      let iterations = 0;
      while (true) {
        const next = [...timers.entries()].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        assert.ok(iterations++ < 1000, 'A timer must not reschedule indefinitely');
        const [id, timer] = next;
        timers.delete(id);
        if (!late) now = timer.at;
        callbacks += 1;
        timer.callback(...timer.args);
      }
      now = target;
    });
  }
  try {
    await run({
      advance: milliseconds => advance(milliseconds, false),
      deliverLate: milliseconds => advance(milliseconds, true),
      get pending() { return timers.size; },
      get callbacks() { return callbacks; },
    });
  } finally {
    cleanup();
    dom.window.setTimeout = originalSetTimeout;
    dom.window.clearTimeout = originalClearTimeout;
    if (originalNow) Object.defineProperty(dom.window.performance, 'now', originalNow);
    else delete dom.window.performance.now;
  }
}

async function main() {
try {
  await test('Blank and unrelated questions offer help without unrelated product recommendations', async () => {
    for (const prompt of ['', '   ', 'Explain quantum mechanics']) {
      const reply = getBrimmyReply(prompt);
      assert.ok(reply.text.trim());
      assert.equal((reply.cards || []).length, 0);
      assert.ok((reply.actions || []).length || (reply.links || []).length);
    }
  });

  await test('Menu replies use real products, existing photographs and valid category links', async () => {
    for (const prompt of ['Recommend a beef burger', 'Chicken burgers', 'Fries', 'Shakes']) {
      const reply = getBrimmyReply(prompt);
      assert.ok(reply.cards?.length, `No recommendations for ${prompt}`);
      assert.ok(reply.cards.length <= 3, 'Keep product recommendations concise');
      for (const card of reply.cards) {
        const item = menuItems.find(entry => entry.name === card.title);
        assert.ok(item, `Unknown product ${card.title}`);
        const destination = new URL(card.href, 'https://brim.test');
        assert.equal(destination.pathname, '/menu/');
        assert.equal(destination.searchParams.get('category'), item.categoryId);
        assert.ok(card.image?.startsWith('/images/'));
        assert.ok(fs.existsSync(path.join(root, 'public', card.image)), `Missing photo ${card.image}`);
      }
    }
  });

  await test('Hours reflect published branch data and missing hours remain explicit', async () => {
    const luton = locations.find(location => location.id === 'uk-luton');
    assert.ok(replyText(getBrimmyReply('Luton opening hours')).includes(luton.hours));
    const edinburgh = replyText(getBrimmyReply('Edinburgh opening hours'));
    assert.match(edinburgh, /Edinburgh/);
    assert.match(edinburgh, /confirm|check|contact|not (?:listed|available)|restaurant/i);
    assert.doesNotMatch(edinburgh, /\b\d{1,2}:\d{2}\b/);
    assert.match(replyText(getBrimmyReply('Barnet opening hours')), /Friday/i);
  });

  await test('Coming-soon branches are not presented as open restaurants with directions', async () => {
    const reply = getBrimmyReply('Leicester opening hours');
    assert.match(replyText(reply), /coming soon|not (?:yet )?open/i);
    assert.ok(!(reply.links || []).some(link => /directions|maps\/dir/i.test(`${link.label} ${link.href}`)));
  });

  await test('Allergy and dietary questions refer to the restaurant team without unverified assurances', async () => {
    for (const prompt of ['I have a peanut allergy', 'Is the veggie burger vegan?', 'Is the chicken halal?']) {
      const reply = getBrimmyReply(prompt);
      assert.match(reply.text, /confirm|check|speak|contact|restaurant team/i);
      assert.equal((reply.cards || []).length, 0);
      assert.doesNotMatch(reply.text, /guaranteed|allergen.free|100% halal|safe for (?:you|your)/i);
      assert.ok(reply.links?.length || reply.actions?.length);
    }
  });

  await test('Order problems take priority over matching food names', async () => {
    for (const prompt of ['Refund my chicken burger order', 'Where is my burger delivery?']) {
      const reply = getBrimmyReply(prompt);
      assert.equal((reply.cards || []).length, 0);
      assert.match(reply.text, /order|delivery|refund/i);
      assert.match(reply.text, /contact|restaurant|team|provider|platform/i);
    }
  });

  await test('All initial quick actions lead to useful replies and valid local destinations', async () => {
    assert.equal(brimmyQuickActions.length, 4);
    for (const action of brimmyQuickActions) {
      const reply = getBrimmyReply(action.prompt);
      assert.ok(reply.text.trim());
      assert.ok(reply.actions?.length || reply.links?.length || reply.cards?.length);
      for (const target of [...(reply.links || []), ...(reply.cards || [])]) {
        if (!target.href.startsWith('/')) continue;
        const destination = new URL(target.href, 'https://brim.test');
        const route = destination.pathname.replace(/^\/+|\/+$/g, '');
        assert.ok(fs.existsSync(path.join(root, 'src', 'app', route, 'page.tsx')), `Unknown route ${target.href}`);
      }
    }
  });

  await test('Chat starts closed, opens accessibly, and dismisses through the native Escape path', async () => {
    const view = render(React.createElement(Brimmy));
    assert.equal(view.queryByRole('dialog', { name: 'Brimmy' }), null);
    const launcher = view.getByRole('button', { name: 'Ask Brimmy' });
    assert.equal(launcher.getAttribute('aria-expanded'), 'false');
    launcher.focus();
    fireEvent.click(launcher);
    const dialog = view.getByRole('dialog', { name: 'Brimmy' });
    assert.equal(dialog.open, true);
    assert.equal(launcher.getAttribute('aria-expanded'), 'true');
    act(() => {
      const cancel = new dom.window.Event('cancel', { cancelable: true });
      if (dialog.dispatchEvent(cancel)) dialog.close();
    });
    assert.equal(view.queryByRole('dialog', { name: 'Brimmy' }), null);
    assert.equal(launcher.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, launcher);
  });

  await test('Modal scrolling restores the previous page overflow on close and unmount', async () => {
    const previousOverflow = document.body.style.overflow;
    try {
      document.body.style.overflow = 'scroll';
      const { view, launcher } = openChat();
      assert.equal(document.body.style.overflow, 'hidden');
      fireEvent.click(view.getByRole('button', { name: 'Close chat' }));
      assert.equal(document.body.style.overflow, 'scroll');
      assert.equal(document.activeElement, launcher);

      document.body.style.overflow = 'clip';
      fireEvent.click(launcher);
      assert.equal(document.body.style.overflow, 'hidden');
      view.unmount();
      assert.equal(document.body.style.overflow, 'clip');

      document.body.style.overflow = 'hidden';
      const alreadyLocked = openChat();
      fireEvent.click(alreadyLocked.view.getByRole('button', { name: 'Close chat' }));
      assert.equal(document.body.style.overflow, 'hidden', 'Do not clear a pre-existing page lock');
    } finally {
      cleanup();
      document.body.style.overflow = previousOverflow;
    }
  });

  await test('Long replies reveal their beginning rather than scrolling past the answer to its bottom', async () => {
    const originalRect = dom.window.HTMLElement.prototype.getBoundingClientRect;
    function rect(top, height) {
      return { top, bottom: top + height, left: 0, right: 400, width: 400, height, x: 0, y: top, toJSON() {} };
    }
    try {
      const { view } = openChat();
      const scroller = view.container.querySelector('.brimmy-conversation');
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 3600 });
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 360 });
      scroller.scrollTop = 120;
      dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
        if (this === scroller) return rect(100, 360);
        if (this.matches('.brimmy-message--assistant')) {
          const replies = [...scroller.querySelectorAll('.brimmy-message--assistant')];
          const contentTop = 650 + replies.indexOf(this) * 1400;
          return rect(100 + contentTop - scroller.scrollTop, 950);
        }
        return originalRect.call(this);
      };

      for (const question of ['Recommend a beef burger', 'Show me shakes']) {
        await send(view, question);
        const replies = scroller.querySelectorAll('.brimmy-message--assistant');
        const latest = replies[replies.length - 1];
        const visible = scroller.getBoundingClientRect();
        const answer = latest.getBoundingClientRect();
        assert.ok(answer.top >= visible.top, 'The beginning of the newest answer must remain visible');
        assert.ok(answer.top <= visible.top + 32, 'Start near the answer heading');
        assert.ok(answer.bottom > visible.bottom, 'This regression scenario must contain a reply taller than the viewport');
      }
    } finally {
      dom.window.HTMLElement.prototype.getBoundingClientRect = originalRect;
    }
  });

  await test('Whitespace cannot be sent; a menu quick reply produces navigable product suggestions', async () => {
    const { view, dialog } = openChat();
    assert.equal(view.getByRole('button', { name: 'Send' }).disabled, true);
    fireEvent.change(view.getByLabelText('Your message'), { target: { value: '   ' } });
    assert.equal(view.getByRole('button', { name: 'Send' }).disabled, true);
    const menuAction = brimmyQuickActions.find(action => /menu|burger/i.test(action.prompt));
    assert.ok(menuAction);
    fireEvent.click(within(dialog).getByRole('button', { name: menuAction.label }));
    await finishReply(view);
    assert.equal(document.activeElement, view.container.querySelector('.brimmy-message--assistant'), 'Focus follows the answer when the welcome topics disappear');
    assert.ok(within(dialog).getAllByRole('link').some(link => link.getAttribute('href')?.startsWith('/menu/')));
  });

  await test('Conversation replaces the welcome screen; reopen retains it and reset restores welcome and focus', async () => {
    const { view, launcher } = openChat();
    const welcomeTitle = /GOOD TASTE.*GREAT CHAT/i;
    assert.ok(view.getByRole('heading', { name: welcomeTitle }));
    assert.equal(within(view.getByRole('group', { name: 'Quick questions' })).getAllByRole('button').length, 4);
    const question = 'Can you tell me about Luton opening hours?';
    await send(view, question);
    assert.ok(view.getByText(question));
    assert.equal(view.queryByRole('heading', { name: welcomeTitle }), null);
    assert.equal(view.queryByRole('group', { name: 'Quick questions' }), null);
    assert.equal(view.getByLabelText('Your message').value, '');
    fireEvent.click(view.getByRole('button', { name: 'Close chat' }));
    assert.equal(document.activeElement, launcher);
    fireEvent.click(launcher);
    assert.ok(view.getByText(question));
    assert.equal(view.queryByRole('heading', { name: welcomeTitle }), null);
    fireEvent.click(view.getByRole('button', { name: 'Start a new chat' }));
    assert.equal(view.queryByText(question), null);
    assert.equal(view.getByLabelText('Your message').value, '');
    assert.equal(document.activeElement, view.getByRole('heading', { name: welcomeTitle }));
    assert.equal(within(view.getByRole('group', { name: 'Quick questions' })).getAllByRole('button').length, 4);
    assert.equal(view.getByRole('log', { name: 'Chat messages' }).textContent, '');
  });

  await test('Replies show useful words immediately, progress without scroll jumps, and finish within 480ms', async () => {
    reducedMotion = false;
    await withReplyClock(clock => {
      const { view } = openChat();
      const question = 'Hemel Hempstead opening hours';
      const expected = getContextualBrimmyReply(question, []);
      submitMessage(view, question);
      const firstText = answerText(view);
      assert.equal(firstText.trim().split(/\s+/).length, 6);
      assert.ok(expected.text.startsWith(firstText));
      assert.ok(firstText.length < expected.text.length);
      assert.equal(clock.callbacks, 0, 'Useful content must appear without waiting for a timer');
      assert.ok(view.getByRole('status', { name: 'Brimmy is typing' }));
      assert.ok(view.getByRole('button', { name: 'Stop response' }));
      assert.equal(view.getByRole('button', { name: 'Send' }).disabled, true);
      assert.equal(within(latestAnswer(view)).queryAllByRole('link').length, 0);

      const scroller = view.container.querySelector('.brimmy-conversation');
      scroller.scrollTop = 141;
      clock.advance(72);
      const progressedText = answerText(view);
      assert.ok(progressedText.length > firstText.length && progressedText.length < expected.text.length);
      assert.ok(expected.text.startsWith(progressedText));
      assert.equal(scroller.scrollTop, 141, 'Text updates must not override the visitor’s scroll position');
      assert.equal(within(latestAnswer(view)).queryAllByRole('link').length, 0);

      clock.advance(408);
      assert.equal(answerText(view), expected.text);
      assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
      assert.equal(view.queryByRole('button', { name: 'Stop response' }), null);
      assert.ok(within(latestAnswer(view)).getAllByRole('link').length >= expected.cards.length);
      assert.equal(clock.pending, 0);
    });
  });

  await test('A delayed reveal callback catches up immediately instead of replaying missed typing steps', async () => {
    reducedMotion = false;
    await withReplyClock(clock => {
      const { view } = openChat();
      const question = 'I have a peanut allergy';
      const expected = getContextualBrimmyReply(question, []);
      submitMessage(view, question);
      assert.ok(answerText(view).length < expected.text.length);
      assert.equal(clock.pending, 1);
      clock.deliverLate(800);
      assert.equal(clock.callbacks, 1, 'One late callback should finish the answer');
      assert.equal(answerText(view), expected.text);
      assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
      assert.equal(clock.pending, 0);
    });
  });

  await test('Reduced motion and short replies are complete immediately without scheduling typing', async () => {
    await withReplyClock(clock => {
      const { view } = openChat();
      const question = 'Hemel Hempstead opening hours';
      submitMessage(view, question);
      assert.equal(answerText(view), getContextualBrimmyReply(question, []).text);
      assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
      assert.equal(clock.pending, 0);

      reducedMotion = false;
      fireEvent.click(view.getByRole('button', { name: 'Start a new chat' }));
      submitMessage(view, 'Thanks');
      assert.equal(answerText(view), getContextualBrimmyReply('Thanks', []).text);
      assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
      assert.equal(clock.pending, 0);
      assert.equal(clock.callbacks, 0);
    });
  });

  await test('An active reply disables suggestions and rejects duplicate submissions', async () => {
    reducedMotion = false;
    const { view } = openChat();
    await send(view, 'Show me the menu');
    const suggestions = view.getByRole('group', { name: 'Suggested replies' });
    fireEvent.click(within(suggestions).getAllByRole('button')[0]);
    assert.ok(view.getByRole('status', { name: 'Brimmy is typing' }));
    assert.ok(within(suggestions).getAllByRole('button').every(button => button.disabled));
    submitMessage(view, 'This duplicate message must not be sent');
    assert.equal(view.queryByText('This duplicate message must not be sent'), null);
    assert.equal(view.container.querySelectorAll('.brimmy-message--user').length, 2);
    await finishReply(view);
    assert.equal(view.container.querySelectorAll('.brimmy-message--assistant').length, 2);
  });

  await test('Stop preserves partial text and new chat cancels delayed replies without stale messages', async () => {
    reducedMotion = false;
    const { view } = openChat();
    submitMessage(view, 'Show me chicken burgers');
    await waitFor(() => assert.ok(answerText(view).length > 0), { timeout: 3000, interval: 20 });
    fireEvent.click(view.getByRole('button', { name: 'Stop response' }));
    const stoppedText = answerText(view);
    assert.ok(stoppedText);
    assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
    await allowTimers(120);
    assert.equal(answerText(view), stoppedText);

    submitMessage(view, 'Show me shakes');
    assert.ok(view.getByRole('status', { name: 'Brimmy is typing' }));
    fireEvent.click(view.getByRole('button', { name: 'Start a new chat' }));
    assert.equal(view.getByRole('log', { name: 'Chat messages' }).textContent, '');
    assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
    await allowTimers(600);
    assert.equal(view.getByRole('log', { name: 'Chat messages' }).textContent, '');
    assert.ok(view.getByRole('group', { name: 'Quick questions' }));
  });

  await test('Closing finishes the pending reply so reopening shows complete content without background typing', async () => {
    reducedMotion = false;
    const { view, launcher } = openChat();
    const question = 'Show me fries';
    submitMessage(view, question);
    assert.ok(view.getByRole('status', { name: 'Brimmy is typing' }));
    fireEvent.click(view.getByRole('button', { name: 'Close chat' }));
    fireEvent.click(launcher);
    assert.equal(view.queryByRole('status', { name: 'Brimmy is typing' }), null);
    assert.equal(answerText(view), getContextualBrimmyReply(question, []).text);
    assert.ok(within(latestAnswer(view)).getAllByRole('link').length > 0);
    await allowTimers(600);
    assert.equal(answerText(view), getContextualBrimmyReply(question, []).text);
  });

  await test('A branch follow-up uses conversation history and New chat removes that context', async () => {
    const { view } = openChat();
    const luton = locations.find(location => location.id === 'uk-luton');
    await send(view, 'Luton');
    await send(view, 'uska number?');
    assert.ok(answerText(view).includes(luton.phone));
    assert.ok(latestAnswer(view).querySelector(`a[href="tel:${luton.phone.replace(/\s/g, '')}"]`));

    fireEvent.click(view.getByRole('button', { name: 'Start a new chat' }));
    await send(view, 'uska number?');
    assert.equal(answerText(view).includes(luton.phone), false);
    assert.equal(latestAnswer(view).querySelectorAll('a[href^="tel:"]').length, 0);
    const choices = within(latestAnswer(view)).getByRole('group', { name: 'Suggested replies' });
    assert.ok(within(choices).getAllByRole('button').length > 1, 'An ambiguous follow-up should ask which branch');
  });

  await test('Unmounting a typing chat cancels its pending callback', async () => {
    reducedMotion = false;
    const originalSetTimeout = dom.window.setTimeout;
    const originalClearTimeout = dom.window.clearTimeout;
    const pendingTimers = new Set();
    let unmounted = false;
    let callbacksAfterUnmount = 0;
    let view;
    dom.window.setTimeout = function (callback, delay, ...args) {
      const id = originalSetTimeout.call(dom.window, (...callbackArgs) => {
        pendingTimers.delete(id);
        if (unmounted) callbacksAfterUnmount += 1;
        callback(...callbackArgs);
      }, delay, ...args);
      pendingTimers.add(id);
      return id;
    };
    dom.window.clearTimeout = function (id) {
      pendingTimers.delete(id);
      return originalClearTimeout.call(dom.window, id);
    };
    try {
      ({ view } = openChat());
      submitMessage(view, 'Show me chicken burgers');
      assert.ok(view.getByRole('status', { name: 'Brimmy is typing' }));
      assert.ok(pendingTimers.size > 0);
      view.unmount();
      unmounted = true;
      assert.equal(pendingTimers.size, 0, 'Unmount must clear the delayed reveal callback');
      await allowTimers(600);
      assert.equal(callbacksAfterUnmount, 0);
    } finally {
      view?.unmount();
      dom.window.setTimeout = originalSetTimeout;
      dom.window.clearTimeout = originalClearTimeout;
    }
  });

  await test('Visitor text remains literal content instead of executable HTML', async () => {
    const { view, dialog } = openChat();
    const message = '<img src=x onerror="window.brimmyInjected=true">';
    await send(view, message);
    assert.ok(view.getByText(message));
    assert.equal(dialog.querySelector('[onerror]'), null);
    assert.equal(dom.window.brimmyInjected, undefined);
  });

  console.log(`\n${passed} Brimmy checks passed. No network requests or messages sent.`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  cleanup();
  dom.window.close();
}
}
main();
