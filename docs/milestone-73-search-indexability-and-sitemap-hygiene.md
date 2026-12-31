# Milestone 73 — Search indexability and sitemap hygiene

## Why this change exists

The connected Google Search Console property is the production Workers origin. Its sitemap was downloaded successfully on 2026-12-31 with zero reported errors and warnings, while URL Inspection samples showed the homepage indexed but many catalogue and editorial URLs still unknown to Google or discovered but not indexed.

A code review found that the sitemap previously included every database product, category and brand row whenever it had a slug. That allowed duplicate/test-like product records, placeholder brands and categories without useful inventory to enter the sitemap. The same route handlers could still emit indexable metadata for empty category and brand pages.

## Changes

- Added one shared search-indexability policy for products, categories, brands, buying guides and articles.
- Product eligibility now requires a canonical slug, a meaningful title and summary, a substantive research overview, useful page-specific detail, a primary image, a valid category, and a non-placeholder brand identity.
- Duplicate product identities are reduced to one canonical sitemap URL (valid ASIN first, otherwise normalized title + brand).
- Categories and brands enter the sitemap only when they have eligible product inventory.
- Buying guides enter the sitemap only when their editorial introduction is substantive and at least one recommended product is eligible.
- Database and static records are merged by canonical slug; live records enrich static fallback records without producing duplicate URL entries.
- Thin or incomplete product pages and empty category/brand pages receive noindex,follow metadata until their content is ready. Thin articles and guides without eligible product references are treated the same way. This does not delete catalogue records or break visitor access.
- Added an authenticated admin endpoint and panel that show the records included and excluded by the current sitemap policy, with reasons.
- Added regression tests and PR-only CI coverage.

## Guardrails

- No catalogue records are deleted or rewritten.
- No prices, ratings, testing claims, reviewer credentials, product facts or sources are invented.
- The policy does not guarantee Google indexing. It only controls which URLs GearGeekz presents as eligible for search discovery.
- The campaign landing pages and primary site hubs remain available.
- The existing canonical origin, affiliate destinations, affiliate disclosure and privacy controls are unchanged.
- The workflow validates the PR only; production deployment remains the separate post-merge workflow.

## Validation

Run:

- bun test src/lib/search-indexability.test.ts
- bun test src/lib/sitemap-utils.test.ts
- bun run validate:content
- bun run lint
- bunx tsc --noEmit
- bun run cf:build

After merge and deployment, confirm that /sitemap.xml contains only eligible canonical pages, submit the sitemap in Search Console if the sitemap URL changed (it should not), and inspect representative product/category/brand URLs. Use Search Console's Page indexing report to monitor Google's actual index decisions separately from the admin eligibility report.
