# Milestone 77 — Edge performance and runtime resilience

## Purpose
Reduce repeated database reads for public catalogue traffic while preserving immediate freshness for authenticated administration. Improve image decode scheduling and respect reduced-motion preferences without changing the GearGeekz visual identity.

## Public API edge caching
- Public GET responses from products, categories, brands and blog endpoints use the Cloudflare Workers Cache API.
- Cache keys include the complete request URL, so category, pagination and slug variants remain isolated.
- Free-text product-search requests bypass shared caching so user-entered search terms are not retained as cache keys.
- Successful anonymous responses use a 60-second TTL with stale-while-revalidate metadata.
- Failed responses are never stored.
- Requests carrying the `gs_admin_token` session cookie bypass cache reads and writes, and receive private/no-store headers.
- Unrelated analytics or preference cookies do not disable public caching.
- Cache API errors are non-fatal; the endpoint falls back to its normal database response.
- Local development environments without the Workers Cache API continue to use the route normally.

## Frontend image and motion safeguards
- Product-card images use asynchronous decoding and low fetch priority because they are below-the-fold catalogue media.
- LQIP images use asynchronous decoding and choose fetch priority from their eager/lazy loading mode.
- Cached image failures are not incorrectly marked as successful loads; source changes reset the image state.
- Users requesting reduced motion receive near-zero animation/transition durations and non-smooth scrolling.

## Validation
- Tests cover anonymous cache hits, full-URL cache key isolation, admin bypass, non-admin cookies, failed response handling and cache headers.
- PR-only CI runs the new cache tests alongside the full existing regression, editorial, lint, TypeScript and Cloudflare build checks.

## Safety and scope
- No database schema or content changes.
- No changes to product images, image URLs, affiliate destinations, tracking semantics, canonical URLs, prices, ratings, disclosure or logo.
- Admin session responses are never shared through the public cache.
- This is a performance/resilience release, not a claim that Lighthouse or Core Web Vitals have improved; those require measurements from real devices and traffic after deployment.
- CI remains validation-only. Production deployment is separate and happens after merge.
