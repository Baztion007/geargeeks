# Milestone 36 — Relevance-led site discovery

## Purpose

Replace arbitrary cross-site recommendations with transparent, deterministic relevance signals so visitors can follow useful paths between products, categories, and brands.

## Changes

- Product detail pages rank related products using explicit product-to-product editorial links first, followed by shared brand, category, and tags. Unrelated products are not used as filler.
- Category pages show only categories with actual shared brand or product-topic signals, ordered by the strength of those signals.
- Brand pages order related brands by the number of shared categories.
- Brand product lists no longer offer a "Top Rated" sort or show an average rating calculated from unverified catalogue rating values. Name and recently updated sorting remain.
- Added focused regression tests for ranking, tie-breaks, and exclusion of unrelated items; the tests run in pull-request CI.

## Safeguards

- No product prices, rating values, fake testing claims, or new review claims are added.
- Existing product and category URLs, affiliate destinations, disclosure placement, and editorial content remain unchanged.
- Ranking is deterministic and based only on existing catalogue relationships; it does not imply a product quality ranking.
- CI remains validation-only and does not deploy to Cloudflare.
