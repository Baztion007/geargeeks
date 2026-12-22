# Milestone 33: crawlable internal navigation

## Purpose

Make important editorial and catalogue relationships discoverable through standard HTML links, rather than relying only on client-side click handlers.

## Changes

- Product cards expose their product detail and category destinations as ordinary anchors.
- Brand pages link to their category hubs, related brand pages, and matching buying guides with ordinary anchors.
- Category pages link to related categories, brands, matching buying guides, and matching editorial articles with ordinary anchors.
- Existing visual styling and interactive controls remain in place where they serve a separate purpose.

## Why this matters

A link with a real `href` can be followed by crawlers, opened in a new tab, copied, and used when JavaScript navigation is unavailable. A button or clickable card that only calls a client-side router does not provide the same discoverable URL relationship in the HTML.

The recent site crawl found many category and brand pages with only one detected internal link. This package addresses a concrete part of that issue. It does not guarantee Google indexing or ranking changes.

## Validation

- The existing content-integrity validator checks the referenced category, product, guide, and brand slugs used by these links.
- Pull-request CI must pass content validation, ESLint, TypeScript, and the Cloudflare build before merge.
- After deployment, recrawl the category and brand page families and compare their detected internal-link counts.

## Editorial and affiliate safeguards

No product claims, ratings, prices, affiliate destinations, disclosures, logos, credentials, or tracking behaviour are changed.
