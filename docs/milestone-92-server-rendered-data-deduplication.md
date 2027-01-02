# Server-rendered data deduplication

## Problem

The same server request could independently fetch a product/article/category/brand in `generateMetadata` and again in the page body. Category and brand metadata also loaded the full product table to determine whether indexable inventory existed, while the rendered page separately loaded the merged catalogue snapshot. Catalogue detail pages repeated four full-table reads through the shared catalogue loader.

On a remote Turso database, these duplicate reads add avoidable network round trips to crawler-facing HTML responses.

## Changes

- Wrap product, category, brand and article slug lookups in React's request-scoped `cache()`, allowing metadata and the page body to share the same promise/result for a slug.
- Wrap the shared catalogue snapshot in request-scoped `cache()`, so metadata and page rendering share the same four concurrent table reads.
- Derive category and brand indexability from the already-loaded merged catalogue snapshot instead of issuing a second full Product-table query.
- Keep the existing live database precedence, curated static fallbacks, product enrichment, canonical metadata, and indexability rules.
- Add focused tests for shared category/brand inventory decisions and include them in PR CI.

## Cache boundary and freshness

This is request-scoped deduplication, not a cross-request or persistent cache. A subsequent request can observe newly saved admin content. No Cloudflare Cache API, stale-while-revalidate policy, or shared Worker-global data cache is introduced.

## Expected impact

For a product detail request, the product slug lookup can be shared between metadata and page rendering, and the catalogue snapshot can be loaded once. Category/brand metadata no longer performs a separate full Product-table scan; it reuses the catalogue snapshot. Blog article metadata and body similarly share one slug lookup.

Actual latency improvements must be measured after deployment. This change does not claim a specific millisecond reduction.

## Safety

- No database writes, migrations, seed calls, or data deletion.
- No changes to product facts, prices, ratings, affiliate destinations, disclosure, canonical URLs, sitemap entries, or robots/indexability policy.
- Static fallback remains available on database errors.
- Admin edits are not hidden behind a persistent cache.
- PR CI remains validation-only; deployment continues only through the existing post-merge workflow.
