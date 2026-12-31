# Milestone 63: Canonical origin and catalogue integrity

## Canonical domain control
- `NEXT_PUBLIC_SITE_URL` is the single public canonical origin. It must be an HTTPS origin without credentials, a non-standard port, path, query or fragment.
- Invalid or absent values fall back to the current Cloudflare Workers origin, so the site does not silently switch domains before the permanent domain is configured.
- Root metadata, route metadata, Open Graph URLs, structured data, sitemap, robots sitemap reference, RSS discovery and RSS item URLs use the shared origin.
- When `geargeekz.com` is acquired and DNS/Cloudflare are ready, set `NEXT_PUBLIC_SITE_URL=https://geargeekz.com` in the production build environment and verify redirects/canonicalization before submitting the new sitemap in Search Console.

## Catalogue integrity
- Category hub counts are calculated from the exact static/live product collection returned to the page, avoiding stale stored totals.
- Placeholder ASIN values are removed from static product records. Unknown product identifiers stay empty and use the existing tagged Amazon title-search fallback; no ASIN is invented.
- Catalogue health and content validation now flag any non-empty malformed or placeholder ASIN as an error.
- Existing user-supplied Amazon short links and valid product identifiers are unchanged.

## Validation
- Unit tests cover origin normalization, invalid origins, safe path resolution, custom-domain RSS URLs, structured data URLs and category count derivation.
- PR CI runs the new tests alongside the existing editorial validation, affiliate integrity tests, lint, TypeScript and Cloudflare build.
- This change does not purchase or switch the domain, alter the logo, display prices, or change affiliate tags.
