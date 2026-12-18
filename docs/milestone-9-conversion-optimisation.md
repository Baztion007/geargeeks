# Milestone 9 — Conversion clarity and affiliate trust

## Scope

This milestone improves the trustworthiness and clarity of product discovery and comparison without changing the GearGeekz logo, site-wide visual identity, product prices, editorial content, affiliate destinations, Pinterest verification or domain configuration.

## Changes

- Removed star ratings and numeric score badges from product cards, including horizontal cards, because the catalogue does not have verified third-party rating evidence.
- Removed rating-based labels and rating tie-breakers from product comparison. The comparison highlight now relies on supplied product features/specifications rather than unverified star ratings.
- Kept product titles, best-for tags, excerpts, compare and quick-view controls, and retailer CTA buttons intact.
- Kept existing affiliate disclosure components and affiliate link destinations intact.
- No product prices, fabricated reviews, review counts or testing claims were added.

## Conversion measurement limitation

The current `POST /api/affiliate` click tracking writes to an in-memory array in the Worker isolate. It is not durable or globally shared and must not be treated as reliable affiliate conversion analytics. This milestone does not claim to fix that infrastructure.

A subsequent measurement milestone should implement persistent click-event storage in Turso (or a Cloudflare-supported analytics store), with minimal event fields, deduplication/abuse controls, privacy-aware retention, and reporting by product, merchant, page and campaign. Avoid storing full IP addresses or unnecessary personal data.

## Manual checks after deployment

1. Product cards show no star ratings or numeric score badges.
2. Product comparison no longer calls any item "Top Rated" based on catalogue rating fields.
3. Comparison highlights, when present, are based on explicit feature/spec differences only.
4. Product detail pages still show working retailer links and the required affiliate disclosure before affiliate links.
5. Compare, quick view, wishlist and bookmark interactions still work.
6. No prices are displayed.
7. Test desktop and mobile layouts for product cards and comparison tables.
8. Verify all affiliate URLs use the expected current affiliate tags before promoting pins or publishing new campaigns.
