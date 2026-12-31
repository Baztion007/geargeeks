# Milestone 65 — Live catalogue category integrity

## Scope
- Recalculate category product totals from the same product collection rendered by the homepage, rather than trusting stale counts stored in category records.
- Use live totals in both the Popular Categories cards and the full Browse All Categories grid.
- Use the actual filtered product inventory count on each category hub hero, including database-backed category records.
- Rename the product-card Quick View action to the clearer “Show product overview” label and accessible name so the action describes the product-information panel rather than implying a retailer purchase.
- Add an authenticated admin product-table destination column that opens the same effective retailer URL selected by customer-facing CTA resolution, and clearly distinguishes resolved retailer destinations from Amazon title-search fallbacks.
- Extend the catalogue category regression test to compare every published category total with the current bundled product records and ensure every product resolves to a real category.
- Explicitly guard against exposing an empty Kitchen & Dining category until real products are assigned to it.

## Conversion and editorial safeguards
- Category navigation remains linked to real category slugs and product records.
- No empty category, product, brand, ASIN, affiliate destination, price, rating, or editorial claim is fabricated.
- Existing Amazon CTA resolution, affiliate tags, disclosures, and supplied Peak Design / Anker destinations are unchanged.
- Product overview and research content remain separate from retailer purchase actions.

## Validation
- The existing catalogue category unit test covers stale stored counts, zero-product categories, input immutability, real catalogue counts, and product-to-category relationships.
- PR CI remains validation-only; production deployment remains a separate post-merge workflow.
