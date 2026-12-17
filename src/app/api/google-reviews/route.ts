// The API key and the branch selection live only in this server route.
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const fields = [
  'id', 'displayName.text', 'formattedAddress', 'googleMapsUri', 'attributions',
  'reviews.authorAttribution', 'reviews.googleMapsUri', 'reviews.originalText.text',
  'reviews.rating', 'reviews.relativePublishTimeDescription',
].join(',');

const recent: number[] = [];
function retryAfter() {
  const now = Date.now();
  while (recent.length && recent[0] <= now - 60_000) recent.shift();
  if (recent.length >= 30) return Math.ceil((recent[0] + 60_000 - now) / 1000);
  recent.push(now);
  return 0;
}

function reply(body: object, status: number, retry = 0) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Robots-Tag': 'noindex, noarchive',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  if (retry) headers.set('Retry-After', String(retry));
  return Response.json(body, { status, headers });
}

const unavailable = () => reply({ error: 'unavailable' }, 503);
const string = (value: unknown) => typeof value === 'string' ? value.trim() : '';

function googleLink(value: unknown, photo = false) {
  const raw = string(value);
  if (!URL.canParse(raw)) return;
  const { protocol, hostname, pathname, port, username, password } = new URL(raw);
  if (protocol !== 'https:' || port || username || password) return;
  if (photo) return /(^|\.)(googleusercontent|ggpht)\.com$/.test(hostname) ? raw : undefined;
  if (['maps.google.com', 'maps.google.co.uk', 'maps.app.goo.gl'].includes(hostname)) return raw;
  if (/^(www\.)?google\.(com|co\.uk)$/.test(hostname) && /^\/maps(\/|$)/.test(pathname)) return raw;
}

type PlaceReview = {
  authorAttribution?: { displayName?: unknown; uri?: unknown; photoUri?: unknown };
  googleMapsUri?: unknown;
  originalText?: { text?: unknown };
  rating?: unknown;
  relativePublishTimeDescription?: unknown;
};

function normalise(review: PlaceReview | null) {
  const author = string(review?.authorAttribution?.displayName);
  const authorUrl = googleLink(review?.authorAttribution?.uri);
  const photoUrl = googleLink(review?.authorAttribution?.photoUri, true);
  const url = googleLink(review?.googleMapsUri);
  const text = string(review?.originalText?.text);
  const published = string(review?.relativePublishTimeDescription);
  const rating = review?.rating;
  if (!author || !authorUrl || !url || !text || !published ||
      typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) return [];
  return [{ author, authorUrl, photoUrl, text, url, rating, published }];
}

export async function GET(request: Request) {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const id = process.env.GOOGLE_PLACES_HEMEL_ID?.trim();
  if (!key || !id || !/^[A-Za-z0-9_-]+$/.test(id)) return unavailable();

  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return reply({ error: 'forbidden' }, 403);
  if (new URL(request.url).search) return reply({ error: 'unexpected_parameters' }, 400);
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405);
  const retry = retryAfter();
  if (retry) return reply({ error: 'rate_limited' }, 429, retry);

  try {
    const result = await fetch(`https://places.googleapis.com/v1/places/${id}?languageCode=en-GB`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': fields },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(4500),
    });
    if (!result.ok) return unavailable();
    const place = await result.json();
    const address = string(place?.formattedAddress);
    const mapsUrl = googleLink(place?.googleMapsUri);
    // Fail closed on a moved listing or extra provider credits the UI cannot display.
    if (place?.id !== id || !/\bbrim\b/i.test(string(place.displayName?.text)) ||
        !/\b30\s+Lawn\s+(?:Lane|Ln)\b/i.test(address) || !/\bHemel\s+Hempstead\b/i.test(address) ||
        !/\bHP3\s*9HL\b/i.test(address) || place.attributions?.length || !mapsUrl ||
        !Array.isArray(place.reviews)) return unavailable();

    const reviews = place.reviews.slice(0, 5).flatMap(normalise);
    if (!reviews.length) return unavailable();
    return reply({ reviews, mapsUrl }, 200);
  } catch {
    // Upstream exceptions and response bodies must never reach the browser.
    return unavailable();
  }
}
