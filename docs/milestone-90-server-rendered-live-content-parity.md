# Milestone 90: Server-rendered live content parity

## Problem found

The public App Router routes can fetch current database records on the server, but several client components were preferring the Zustand store's bundled static seed data immediately. Because that store starts with non-empty arrays, checking only whether the store contains records incorrectly treated stale bundled content as already hydrated.

This caused the server-fetched version of a blog post/archive or live product/category/brand record to be replaced or hidden by the bundled snapshot before the browser completed a successful API refresh. It also meant category and brand pages did not receive the complete live catalogue snapshot that their server metadata and sitemap eligibility checks could already see.

## Changes

- Add a shared, deterministic server-first hydration resolver.
- Keep server-fetched records authoritative during SSR and while client API hydration is pending.
- Treat the current route's server snapshot as authoritative even if the shared client store was populated on an earlier route.
- Use bundled/client-store records only when the route did not supply a server snapshot.
- Fix the blog archive's non-empty static-store precedence bug.
- Apply the same precedence to article details and product details so current database content is not replaced by stale bundled records.
- Load a shared live catalogue snapshot for category, brand and product detail routes.
- Pass live products, categories, brands and editorial records into category pages; pass live product inventory and brand data into brand pages; pass live taxonomy into product detail pages.
- Add regression tests and run the test in PR CI.

## Expected impact

The initial HTML and hydrated page now use the same server-fetched catalogue/editorial snapshot instead of temporarily rendering older bundled records. This improves consistency between:
- sitemap eligibility and actual page content;
- database-backed metadata and visible page inventory;
- internal links between category, brand, product and editorial pages;
- first response and post-hydration content.

This is a correctness and crawl-quality improvement, not a guarantee that Google will index any URL. Google makes independent crawl and quality decisions.

## Safety and scope

- No product facts, prices, ratings, reviews, affiliate destinations, or editorial claims are invented or changed.
- Existing database-failure fallbacks to bundled content remain.
- The shared client store remains the fallback for routes without server-provided records.
- No automatic Search Console indexing requests or sitemap mutations.
- PR CI remains validation-only and does not deploy.
