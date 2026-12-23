# Milestone 44 — RSS editorial distribution

## What changed

- Adds a public RSS 2.0 feed at `/feed.xml` for GearGeekz blog articles.
- Includes up to 50 latest articles, with title, canonical URL, excerpt, publication date when valid, and category when available.
- Merges database-managed posts with the static editorial fallback by slug, preserving static content when the database is unavailable.
- Escapes XML text fields and omits invalid publication dates.
- Uses an RSS-specific content type and cache headers.
- Adds standalone tests for XML escaping, feed structure, canonical article links, categories, and invalid dates.

## Editorial and technical guardrails

- The feed includes existing editorial titles and excerpts only; it does not add ratings, prices, awards, testing claims, or promotional copy.
- The feed does not change article URLs, metadata, publication dates, affiliate links, or disclosures.
- Database content is additive and deduplicated by slug; existing static posts remain available during database errors.
- The feed is public and contains only already-public editorial content.

## Validation

CI runs `bun test src/lib/rss-feed.test.ts` alongside the existing content, search, discovery, sitemap, and structured-data checks.
