# Content persistence and product research release

## Database upgrades
The application uses Turso/libSQL directly at runtime. `CREATE TABLE IF NOT EXISTS` creates missing tables but does not upgrade an existing table. The shared additive migration runner is used by automatic seeding and the authenticated manual seed endpoint so older databases receive missing columns before content writes. Duplicate-column responses are safe no-ops; other migration errors are surfaced and prevent automatic seeding from being marked complete.

The Prisma schema now includes the persisted `BlogPost` model and its JSON-encoded `sources` field. Existing blog posts with an empty source list are backfilled from the matching static editorial record without overwriting source references that are already present. The runtime migration remains authoritative for existing Turso databases; no destructive table rebuild or data reset is performed.

## Product research and affiliate links
Product detail, quick-view, and product-card CTAs use one saved-destination resolver. It prefers a valid `priceUrl`, then a valid legacy `affiliateUrl`; unsafe Amazon URLs are ignored and the canonical title/ASIN fallback remains in effect. This prevents different CTA placements on the same product page from sending visitors to different destinations.

Product pages use research-led labels rather than implying physical testing. Unverified ratings remain hidden. The catalogue health report now flags missing research summaries, body content, audience guidance, specifications, and gallery media.

## Known product enrichment safeguards
Regression tests cover the existing B00CH9QWOU Breville Barista Express enrichment and the Tripped Travel Gear 7-piece compression packing-cube image fallback. Enrichment preserves product identity and does not invent ratings or replace already-present product media.
