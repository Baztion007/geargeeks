# Organic growth platform hardening

## Scope

This release bundles public API resilience and content-discovery guardrails into one coordinated change. It is intended to reduce avoidable database work as the catalogue and editorial archive grow, while preserving the existing response fields used by the storefront.

## Public catalogue API

- Product and blog list endpoints now use one shared pagination parser.
- Page sizes are constrained to 1–100 records; offsets are constrained to 0–100,000.
- Missing or malformed pagination values use safe defaults, and negative or extreme values are clamped before reaching the database.
- Product search text is trimmed and capped at 120 characters; category and brand filters are capped at 80 characters.
- Blog category and slug filters are trimmed and capped before database queries.
- Both list endpoints expose `total`, `limit`, `offset`, and `hasMore` metadata while retaining their existing `products` and `posts` arrays.
- Single-blog-post lookup remains unchanged.

## Brand discovery and crawl coverage

The catalogue contained product brand slugs without matching curated brand records. Product pages could therefore link to brand routes that returned a not-found page, and the sitemap could omit those brand hubs. The release now derives a minimal brand hub from existing product records when a curated brand entry is absent, and includes those product-referenced brand URLs in the sitemap and brand directory.

Derived brand profiles contain only catalogue-supported facts: the brand name, linked category slugs, product count, and a neutral description that says the products are listed in the GearGeekz catalogue. The implementation deliberately does not invent a logo, official website, founding date, headquarters, or brand history. Curated brand records always take precedence.

## Compatibility

- Existing clients that only read `products` or `posts` continue to work.
- Product pagination retains its prior default of 100 records.
- Blog listing now defaults to a bounded 100-record page instead of requesting every row in one query. Clients can request subsequent pages with `offset`.
- Admin write endpoints and database schemas are unchanged.

## Verification

- Add unit coverage for missing, malformed, negative, fractional, and oversized pagination parameters.
- Run the editorial content validator, affiliate destination tests, the full PR CI suite, ESLint, TypeScript, and the Cloudflare OpenNext build.
- The PR workflow remains validation-only and does not deploy or require Cloudflare secrets.

## Deliberate non-changes

- No affiliate destination, tag, product price, rating, or review claim is modified.
- No GA4 measurement ID, Cloudflare secret, domain, logo, or production data is changed.
- Google controls crawl scheduling and indexing; this release does not claim to force indexing.
