# Milestone 35 — Editorial freshness and navigation quality

## Purpose

Make editorial pages easier to scan, keep update information visible, and improve article discovery without introducing unsupported product claims or changing affiliate destinations.

## Changes

- Blog archive search now uses the shared search matcher: all meaningful terms must match, word order is irrelevant, and matching is based on complete normalized words.
- Article tables of contents are generated from actual bold-led section headings rather than the first paragraphs. Every entry uses the same paragraph index as its rendered target, and all real headings are included.
- Article pages visibly show a last-updated date when it differs from the publication date, with semantic `time` markup and the `dateModified` property.
- Editorial validation checks that reading-time values are positive whole minutes, source labels are non-empty, source URLs are not duplicated within an article, and section headings are not duplicated.
- Added focused tests for article section extraction and included them in pull-request CI.

## Safeguards

- Existing article URLs, publication dates, content, source links, product recommendations, affiliate links, disclosures, and logo are unchanged.
- No dates are automatically refreshed; an update date remains editorial metadata and should only change when the content is genuinely reviewed or revised.
- No hands-on testing, real reviewer identities, product ratings, prices, or sales claims are added.
- CI remains validation-only and does not deploy to Cloudflare.

## Validation

The pull-request workflow runs content integrity validation, search tests, editorial section tests, ESLint, TypeScript, and the Cloudflare build.
