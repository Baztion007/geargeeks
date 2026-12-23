# Milestone 53 — Amazon affiliate CTA destination audit

## Findings

A source-level audit of the 25 bundled product records found that 14 use obvious placeholder ASINs containing `EXAMPLE`. The shared URL builder already rejects those ASINs, but several call sites did not provide the product title or bypassed the safe builder:

- Product cards and quick-view CTAs omitted `productTitle`, so a placeholder ASIN could become the Amazon search query.
- Comparison-table CTAs omitted `productTitle`.
- Buying-guide retailer buttons and the product-detail retailer URL used the lower-level URL builder, which could generate a dead `/dp/PLACEHOLDER` destination.
- Retailer deal links could use the first product's ASIN without supplying its title.

## Changes

- Pass the actual product title through ProductCard, QuickViewModal, and ComparisonTable.
- Use the safe Amazon URL builder for product detail, buying-guide Amazon links, and the Amazon retailer-deal card.
- Preserve existing non-Amazon retailer URL handling.
- Recognize LifeStraw title variants and consistently use the confirmed ASIN `B006QF3TW4`.
- Extend affiliate URL tests across all bundled Amazon product records. Placeholder ASINs must resolve to a tagged Amazon search for the actual product title; usable ASINs resolve to tagged product URLs.

## Validation scope and limitations

This is a source-level destination audit with automated URL-generation tests. A syntactically valid 10-character ASIN is not proof that Amazon currently lists the intended product. Amazon availability, regional redirects, and Associates attribution must still be confirmed against the live Amazon account and storefront. The default tracking ID in source is `productreview0b-20`; verify that it is the tracking ID registered to the GearGeekz Associates account.
