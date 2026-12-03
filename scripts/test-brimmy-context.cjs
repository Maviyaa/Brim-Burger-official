#!/usr/bin/env node
/* Bounded conversation regressions; runs locally with no API key or network. */
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'tmp', 'test-brimmy-context.cjs');
fs.mkdirSync(path.dirname(output), { recursive: true });
buildSync({ entryPoints: [path.join(root, 'src/lib/brimmy-context.ts')], outfile: output, bundle: true, platform: 'node', format: 'cjs', tsconfig: path.join(root, 'tsconfig.json'), logLevel: 'error' });
global.fetch = () => { throw new Error('Conversation tests must not use the network.'); };
const { getContextualBrimmyReply: reply } = require(output);
const history = (...turns) => turns.map(content => ({ role: 'user', content }));
const titles = answer => (answer.cards || []).map(card => card.title);
const assertCategory = (answer, category) => {
  assert.ok(answer.cards?.length, 'Expected a concrete menu recommendation');
  assert.ok(answer.cards.every(card => new URL(card.href, 'https://brim.test').searchParams.get('category') === category));
};
const assertUnverified = (answer, subject) => {
  assert.equal(answer.cards, undefined, 'Unverified information must not recommend an item');
  assert.match(answer.text, subject);
  assert.ok(answer.links?.some(link => link.href === '/locations/' || link.href === '/contact/'));
};
let passed = 0;
function test(name, run) { run(); passed++; console.log(`PASS ${name}`); }

test('Restaurant quick action opens branch choices', () => assert.equal(reply('Find a BRIM restaurant').actions.length, 6));
test('Branch hours persist across a short follow-up', () => {
  const answer = reply('what time?', history('Luton'));
  assert.match(answer.text, /Brim Luton/); assert.match(answer.text, /12:00.*23:00/);
});
test('Branch phone handles contractions and there', () => {
  assert.match(reply("what's its number?", history('Luton')).text, /01582 958 860/);
  assert.match(reply('what are the opening hours there?', history('Luton')).text, /Brim Luton/);
});
test('A new explicit branch overrides the previous one', () => assert.match(reply('Hemel phone number', history('Luton')).text, /01442 768 200/));
test('Unknown places do not silently reuse a previous branch', () => {
  const answer = reply('what time does Manchester open?', history('Luton'));
  assert.match(answer.text, /Which BRIM/); assert.doesNotMatch(answer.text, /Brim Luton/);
});
test('Assistant text never establishes a branch', () => assert.match(reply('hours?', [{ role: 'assistant', content: 'Visit Brim Luton' }]).text, /Which BRIM/));
test('Choosing another restaurant clears previous branch', () => assert.match(reply('hours?', history('Luton', 'Find a BRIM restaurant')).text, /Which BRIM/));
test('Ambiguous London follow-up keeps only the London choices', () => {
  const answer = reply('phone number?', history('Luton', 'London'));
  assert.deepEqual(answer.actions.map(action => action.label), ['Hammersmith', 'Edgware Road']);
  assert.ok(answer.actions.every(action => /phone number/.test(action.prompt)));
  assert.equal(answer.cards, undefined);
});
test('Missing phone details are stated honestly', () => {
  const answer = reply('phone number?', history('Edinburgh'));
  assert.match(answer.text, /no phone number listed|phone number.*not listed/i); assert.equal((answer.links || []).some(link => link.href.startsWith('tel:')), false);
});
test('High Barnet Friday hours are not invented', () => assert.match(reply('Friday opening hours', history('Barnet')).text, /Friday hours are not listed/));
test('Coming-soon query is not consumed by location matching', () => assert.match(reply('new location').text, /coming soon/));
test('Coming-soon branches do not gain phone or live directions', () => {
  const answer = reply('Ilford Lane phone number');
  assert.match(answer.text, /coming soon/); assert.equal((answer.links || []).some(link => link.href.startsWith('tel:')), false);
});
test('Parking is not answered with irrelevant opening hours', () => assert.match(reply('Does Luton have parking?').text, /not verified/));
test('Contextual facility question keeps the restaurant destination', () => assert.match(reply('wheelchair access?', history('Luton')).links[0].href, /uk-luton/));
test('Chicken spicy follow-up remains within chicken', () => assert.deepEqual(titles(reply('something spicy', history('chicken burgers'))), ['Chipotle Chicken']));
test('Beef spicy follow-up remains within beef', () => assert.deepEqual(titles(reply('something spicy', history('beef burgers'))), ['Fiery BRIMstone']));
test('Explicit new category replaces earlier food context', () => {
  const answer = reply('spicy fries', history('chicken burgers'));
  assert.deepEqual(titles(answer), ['Dynamite Fries']);
});
test('Negation selects the explicitly preferred category', () => {
  const answer = reply("I don't want chicken, show me beef");
  assert.ok(answer.cards.length); assert.ok(answer.cards.every(card => card.href.includes('beef-burgers')));
});
test('Disliked category is remembered for a spicy follow-up', () => assert.ok(reply('something spicy', history('I do not eat beef')).cards.every(card => !card.href.includes('beef-burgers'))));
test('Roman Urdu category exclusion does not recommend it', () => {
  const answer = reply('beef ke baghair kuch dikhao');
  assert.equal(answer.cards, undefined); assert.ok(answer.actions.every(action => !/beef/.test(action.prompt)));
});
test('Named item rejection does not return the rejected item', () => assert.ok(!titles(reply('not The Chicken Run, something else')).includes('The Chicken Run')));
test('Allergy history is retained for food suitability', () => assertUnverified(reply('chicken burgers', history('I am allergic to nuts')), /cannot confirm.*suitability/));
test('Current refund and price intent override inherited allergy context', () => {
  const previous = history('I am allergic to nuts');
  assert.match(reply('refund my chicken order', previous).text, /cannot place, track, change or refund/);
  assertUnverified(reply('how much is a chicken burger?', previous), /prices.*not available/);
});
test('Cheapest comparisons do not invent prices', () => assertUnverified(reply('Is chicken cheaper than beef?'), /prices.*not available/));
test('Ingredient changes are not promised', () => assertUnverified(reply('I want chicken without cheese'), /cannot confirm customisations/));
test('Non-spicy requests do not get spicy recommendations', () => {
  for (const text of ['not spicy', 'no spicy', "I don't like spicy", 'not too spicy']) assert.match(reply(text, history('chicken burgers')).text, /Heat levels/);
});
test('Two named items produce a factual comparison', () => assert.deepEqual(titles(reply('Brim Burger vs Oklahoma')), ['Brim Burger', 'Oklahoma Onion Smash']));
test('Comparison can use one previously named item', () => assert.deepEqual(titles(reply('or Oklahoma?', history('Brim Burger'))), ['Brim Burger', 'Oklahoma Onion Smash']));
test('A category switch clears an old individual item', () => assert.equal(reply('what is in it?', history('The Chicken Run', 'show me beef burgers')).cards, undefined));
test('Roman Urdu branch follow-up returns Roman Urdu and accurate data', () => {
  const answer = reply('uska phone number kya hai', history('Luton'));
  assert.match(answer.text, /ka phone number/); assert.match(answer.text, /01582 958 860/);
});
test('Roman Urdu spicy follow-up uses the previous category', () => assert.deepEqual(titles(reply('kuch teekha chahiye', history('chicken burgers'))), ['Chipotle Chicken']));
test('Explicit English language request resets response language', () => {
  const answer = reply('phone number in English please', history('Luton kahan hai'));
  assert.match(answer.text, /01582 958 860/); assert.doesNotMatch(answer.text, /ka phone|nahi/);
});
test('No history is retained across separate calls', () => { reply('Luton'); assert.match(reply('phone number?').text, /Which BRIM/); });
test('Unknown questions use an honest clarification', () => assert.match(reply('Explain quantum computing').text, /not sure what you mean/));
test('History beyond eight user turns is not reused', () => assert.match(reply('phone number?', history('Luton', ...Array(8).fill('hello'))).text, /Which BRIM/));
test('Generic recommendation uses the selected category directly', () => {
  const answer = reply('recommend something', history('chicken burgers'));
  assertCategory(answer, 'chicken-burgers');
  assert.equal(answer.cards.length, 1); assert.ok(answer.text.includes(answer.cards[0].title));
  assert.ok(answer.text.length < 100);
});
test('Roman Urdu suggestion uses the selected category', () => {
  const answer = reply('kuch suggest karo', history('chicken burgers'));
  assertCategory(answer, 'chicken-burgers'); assert.match(answer.text, /karein/);
});
test('Current explicit food category wins over earlier selection', () => assertCategory(reply('recommend beef instead', history('chicken burgers')), 'beef-burgers'));
test('Current explicit branch request wins over earlier food selection', () => {
  const answer = reply('Luton phone number', history('chicken burgers'));
  assert.match(answer.text, /01582 958 860/); assert.ok(answer.cards.every(card => card.href.includes('/locations/')));
});
test('Explicit food question is not intercepted by an accompanying city', () => assertCategory(reply('London chicken burgers'), 'chicken-burgers'));
test('Recommendation excludes a previously rejected category', () => {
  const answer = reply('recommend something', history('chicken burgers', 'I do not eat chicken'));
  assert.equal(answer.cards, undefined); assert.ok(answer.actions.every(action => !/chicken/.test(action.prompt)));
});
test('Recommendation retains allergy safeguards', () => {
  for (const question of ['recommend something', 'what should I order?', 'choose something', 'pick one']) assertUnverified(reply(question, history('chicken burgers', 'I am allergic to nuts')), /cannot confirm.*suitability/);
});
test('An unknown new recommendation topic does not silently use old food context', () => assert.equal(reply('recommend a laptop', history('chicken burgers')).cards, undefined));
test('Live status is not claimed from static hours', () => {
  const answer = reply('is Luton open now?');
  assert.match(answer.text, /Live opening status is unavailable/); assert.match(answer.text, /12:00.*23:00/);
});
test('Common greetings work without swallowing actual questions', () => {
  for (const greeting of ['hello how are you', 'hi Brimmy']) {
    const answer = reply(greeting);
    assert.equal(answer.cards, undefined); assert.ok(answer.actions.length); assert.doesNotMatch(answer.text, /not sure/);
  }
  assertCategory(reply('hi chicken burgers'), 'chicken-burgers');
});
console.log(`\n${passed} contextual conversation checks passed. No API key or network used.`);
