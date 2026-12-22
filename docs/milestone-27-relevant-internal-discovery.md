# Milestone 27: relevant internal discovery

## What changed

- Related-article recommendations now rank by shared topic tags and category alignment.
- Articles with no meaningful topical relationship are excluded instead of being added only to fill the three-item display limit.
- Related-product recommendations now use normalized tag matching and category alignment.
- The article page no longer falls back to the first products in the catalogue when no relevant product match exists.
- Existing curated article-to-buying-guide links remain in place; no guide is linked to an article solely to increase link volume.

## Why

Internal links should help visitors continue a task and help crawlers understand topical relationships. A generic fallback can send a reader from an article to unrelated products or articles, weakening relevance and trust.

## Editorial and affiliate safeguards

- No new product recommendations, prices, ratings, review counts, testing claims, or performance claims were added.
- Existing affiliate links, disclosure placement, and click tracking are unchanged.
- Related products appear only when their existing tags or category match the article.
- A shorter or empty related-products module is preferable to an unrelated recommendation.

## Validation

Run the pull-request CI workflow:
- Content integrity validation
- ESLint
- TypeScript
- Cloudflare Workers build

After merge, spot-check travel, home-office, audio, and fitness articles. Confirm that related articles and products are topically relevant, and that articles without a valid product match do not show arbitrary catalogue items.
