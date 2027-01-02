# Milestone 94: Search metadata integrity

## Audit evidence

The January 2, 2027 post-database-reliability crawl completed 50 pages successfully. The OpenSEO free-plan cap limited the crawl to 50 of the 94 discovered URLs, so this is a sampled audit rather than complete domain coverage.

The completed sample contained no HTTP errors. It surfaced eight metadata-quality warnings:
- Two page titles repeated the GearGeekz site suffix because the root Next.js title template appended a second brand suffix.
- One product title exceeded 60 characters.
- One product meta description exceeded 160 characters.
- Six short meta descriptions appeared across one brand and five category pages.

The remaining warning was the crawler's 50-page cap, not a site response error.

## Changes

- Add shared title normalization that removes existing repeated brand suffixes and reserves room for the root title template.
- Add shared description normalization that supplements short descriptions with useful context and trims long descriptions at word boundaries.
- Apply the helpers to product, category, brand, blog and buying-guide detail metadata.
- Remove manually repeated brand suffixes from the affected static index-page titles.
- Extend the rendered SEO audit to fail on titles over 60 characters, descriptions outside 70–160 characters, and repeated GearGeekz suffixes.
- Add regression tests and run them in PR CI.

## Safety

- No product facts, prices, ratings, affiliate destinations, disclosures, editorial claims, robots policies, canonical paths or sitemap URL eligibility are changed.
- No database writes or schema changes are introduced.
- PR CI remains validation-only and does not deploy.
- The metadata length thresholds are quality guardrails, not a guarantee of Google snippet display or indexing.
