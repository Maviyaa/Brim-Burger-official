#!/usr/bin/env node
// This process uses only synthetic credentials and a fake fetch implementation.
const assert = require('node:assert/strict');
const path = require('node:path');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '..');
const outfile = path.join(root, 'tmp', 'test-google-reviews.cjs');
buildSync({
  entryPoints: [path.join(root, 'src/app/api/google-reviews/route.ts')],
  outfile, bundle: true, platform: 'node', logLevel: 'error',
});

delete process.env.GOOGLE_PLACES_API_KEY;
delete process.env.GOOGLE_PLACES_HEMEL_ID;
const key = 'test-key-never-send-to-client';
const id = 'ChIJ_hemel-test';
const calls = [];
let upstream;
globalThis.fetch = async (url, options) => {
  calls.push({ url, options });
  return upstream();
};
const { GET } = require(outfile);
const review = {
  googleMapsUri: 'https://www.google.com/maps/reviews/data=first',
  originalText: { text: 'Original test text' }, text: { text: 'Translation' },
  authorAttribution: {
    displayName: 'Sample Author', uri: 'https://www.google.com/maps/contrib/123',
    photoUri: 'https://lh3.googleusercontent.com/a/test',
  },
  rating: 2, relativePublishTimeDescription: 'a month ago',
};
const place = {
  id, displayName: { text: 'BRIM Burgers' }, formattedAddress: '30 Lawn Ln, Hemel Hempstead HP3 9HL, UK',
  googleMapsUri: 'https://maps.google.com/?cid=123',
  reviews: [review], ignored: key,
};
const request = (suffix = '', init) => new Request('https://brim.test/api/google-reviews/' + suffix, init);
async function check(status, req = request()) {
  const response = await GET(req);
  assert.equal(response.status, status);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const body = await response.text();
  assert.ok(!body.includes(key));
  if (status === 429) assert.ok(Number(response.headers.get('retry-after')) > 0);
  return JSON.parse(body);
}

async function run() {
  await check(503);
  process.env.GOOGLE_PLACES_API_KEY = key;
  await check(503);
  process.env.GOOGLE_PLACES_HEMEL_ID = '../places/untrusted';
  await check(503);
  process.env.GOOGLE_PLACES_HEMEL_ID = id;
  await check(400, request('?placeId=other'));
  await check(403, request('', { headers: { 'Sec-Fetch-Site': 'cross-site' } }));
  await check(405, request('', { method: 'HEAD' }));
  assert.equal(calls.length, 0);

  upstream = () => Response.json(place);
  assert.deepEqual(await check(200), {
    mapsUrl: place.googleMapsUri,
    reviews: [{
      author: 'Sample Author', authorUrl: review.authorAttribution.uri, photoUrl: review.authorAttribution.photoUri,
      text: review.originalText.text, url: review.googleMapsUri, rating: 2, published: 'a month ago',
    }],
  });
  const { url, options } = calls[0];
  assert.equal(url, 'https://places.googleapis.com/v1/places/' + id + '?languageCode=en-GB');
  assert.equal(options.headers['X-Goog-Api-Key'], key);
  const mask = options.headers['X-Goog-FieldMask'].split(',');
  for (const field of ['id', 'formattedAddress', 'attributions', 'googleMapsUri', 'reviews.authorAttribution',
    'reviews.googleMapsUri', 'reviews.rating', 'reviews.originalText.text', 'reviews.relativePublishTimeDescription']) {
    assert.ok(mask.includes(field), 'missing ' + field);
  }
  assert.ok(!mask.includes('*'));
  assert.equal(options.cache, 'no-store');
  assert.equal(options.redirect, 'error');
  assert.ok(options.signal instanceof AbortSignal);

  const second = { ...review, rating: 5, googleMapsUri: 'https://maps.app.goo.gl/second',
    authorAttribution: { ...review.authorAttribution, photoUri: 'https://googleusercontent.com.invalid/avatar' } };
  upstream = () => Response.json({ ...place, reviews: [review, null, { ...review, rating: 0 },
    { ...review, authorAttribution: {} }, second] });
  const result = await check(200);
  assert.deepEqual(result.reviews.map(row => row.rating), [2, 5]);
  assert.ok(!Object.hasOwn(result.reviews[1], 'photoUrl'));
  for (const bad of [
    { id: 'another-place' }, { displayName: { text: 'Different Restaurant' } },
    { formattedAddress: '32 Kimpton Road, Luton LU2 0SX' }, { formattedAddress: '32 Lawn Ln, Hemel Hempstead HP3 9HL' },
    { googleMapsUri: 'https://www.google.com.invalid/maps' }, { attributions: [{ provider: 'Another provider' }] },
    { reviews: [] }, { reviews: [{ ...review, originalText: { text: '  ' } }] },
    { reviews: [{ ...review, googleMapsUri: 'javascript:alert(1)' }] },
    { reviews: [{ ...review, authorAttribution: { ...review.authorAttribution, uri: 'https://evil.test/' } }] },
  ]) {
    upstream = () => Response.json({ ...place, ...bad });
    await check(503);
  }
  upstream = () => new Response(key, { status: 403 });
  await check(503);
  upstream = () => { throw new DOMException(key, 'TimeoutError'); };
  await check(503);
  upstream = () => new Response('invalid JSON');
  await check(503);
  upstream = () => Response.json(place);
  for (let i = calls.length; i < 30; i++) await check(200);
  await check(429);
  assert.equal(calls.length, 30);
  const clock = Date.now;
  try {
    Date.now = () => clock() + 61000;
    await check(200);
    assert.equal(calls.length, 31);
  } finally { Date.now = clock; }
  console.log('PASS Google review configuration, branch lock, author links, no-store, quota and failure paths (mocked)');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
