# Google Maps reviews for BRIM Hemel Hempstead

The homepage can show reviews from Google Places API (New) when served by Next.js. The integration is optional. With no credentials, the route returns HTTP 503 without contacting Google. Static exports omit this route entirely. In either case, the homepage can show its separate fallback.

## Enable live reviews

1. Use a Google Cloud project with billing and Places API (New) enabled. Fetching reviews incurs the [Place Details Enterprise + Atmosphere charge](https://developers.google.com/maps/documentation/places/web-service/place-details#get-ratings-review-counts-and-reviews). Set [Google Cloud quotas](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing#adjust_quota) and budget alerts before enabling the integration.
2. Create a separate [restricted server key](https://developers.google.com/maps/api-security-best-practices) for Places API (New). Restrict it to the server’s outbound IP addresses where available.
3. Use the [Place ID finder](https://developers.google.com/maps/documentation/places/web-service/place-id#find-id) to select the business at [30 Lawn Lane, Hemel Hempstead HP3 9HL](https://brimburgers.com/find-hemel/). Check the listing is BRIM and copy the business’s place ID. An address-only ID will fail validation.
4. Set both variables in the server’s secret manager for the build and server runtime. Rebuild and restart Next.js so the pre-rendered homepage enables the feed. For local development, use a private, untracked environment file. Keep keys out of source control, browser code, client-visible variables and logs.

| Server variable | Value |
| --- | --- |
| `GOOGLE_PLACES_API_KEY` | Restricted Google Maps Platform server key |
| `GOOGLE_PLACES_HEMEL_ID` | Place ID of the Hemel Hempstead restaurant |

## Delivery and attribution

Request `GET /api/google-reviews/` when the section becomes visible. The endpoint accepts no query parameters. It requests the configured listing once per allowed request. It checks the returned ID, business name, street number, street, town and postcode. If the business moves, verify the new address and update the check before enabling the new listing.

The response contains `mapsUrl` and up to five `reviews` in Google’s relevance order. Each review contains `author`, `authorUrl`, optional `photoUrl`, original-language `text`, `rating`, `published` as a relative date, and `url` for the individual Google Maps review. The route excludes incomplete entries and applies no rating threshold. See Google’s [Review and AuthorAttribution reference](https://developers.google.com/maps/documentation/places/web-service/reference/rest/v1/places#Review).

Follow the [Places API display and attribution policies](https://developers.google.com/maps/documentation/places/web-service/policies) when changing this section. Keep the Google Maps attribution, linked author, available avatar and direct review link beside the review. Explain how entries are selected and ordered. Keep any separately sourced content visually distinct. Check that the site’s public terms and privacy policy include the required Google references before enabling live reviews.

## Operations

- Responses are marked `no-store`. Do not prefetch, archive, log or cache review content, including in a CDN or service worker. The server retains request timestamps only.
- A rolling limit allows 30 requests per minute per server process. HTTP 429 includes `Retry-After`. Use a shared ingress limit for multiple workers. Google Cloud quotas remain important because independent workers cannot enforce a combined limit.
- HTTP 503 covers incomplete configuration, an unexpected listing, unrenderable third-party credits, no usable reviews, upstream errors and a 4.5-second timeout. Check the configured listing and Cloud console for service issues. Responses omit Google error details and credentials.
- Run `node scripts/test-google-reviews.cjs` to verify the integration against local fixtures. This test uses no real API key and makes no network calls.
