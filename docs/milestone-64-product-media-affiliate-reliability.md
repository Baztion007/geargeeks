# Milestone 64 — Product media and affiliate journey reliability

## Scope
- Establish one canonical image source for the Anker 737 / A1695 product across static catalogue data and database-backed records.
- Normalize legacy database image and gallery fields before rendering so a stale image cannot flash before the current product image.
- Remount the product detail gallery when navigation changes the product, clearing image-error and selected-thumbnail state.
- Reset product-card loading/error state when a card instance is reused for a different image.
- Preserve the existing Amazon affiliate destination selection and tracking contract. This package does not change the supplied Peak Design or Anker affiliate URLs.

## Existing catalogue enrichment
The repository already includes targeted enrichment for the Breville Barista Express (ASIN B00CH9QWOU) and Tripped Travel Gear 7-piece packing cubes. This milestone preserves those enrichments and their existing non-destructive behaviour; it does not invent replacement ASINs, product claims, or media.

## Editorial and verification boundaries
Product descriptions remain research/specification-led. The site does not claim physical testing, and unverified ratings remain hidden. This change does not claim that outbound click analytics represent Amazon orders or commissions.

## Validation
- Product enrichment tests cover canonical Anker image normalization, preservation of product identity/title, and the existing Breville and Tripped enrichment safeguards.
- Existing affiliate URL tests continue to cover saved Amazon destinations, title-search fallbacks, supplied short links, and mandatory outbound link attributes.
- PR CI remains validation-only; production deployment is still handled by the separate post-merge workflow.
