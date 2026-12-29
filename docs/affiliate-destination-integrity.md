# Affiliate destination integrity and catalogue QA

## Audit findings

- Amazon product CTAs accepted a `customUrl` prop, but the Amazon branch of the shared URL builder did not use it. Saved product-level affiliate destinations could therefore be silently replaced by a generated ASIN or search URL.
- The catalogue intentionally contains missing and placeholder ASIN values. The admin overview counted only empty ASINs, so placeholder values were not visible in the quality indicator.
- Click tracking used the ASIN as its product identifier. Products without an ASIN were grouped under an empty identifier in first-party analytics and GA4, reducing the usefulness of product-level reporting.

## Changes in this release

- Honour saved HTTPS Amazon destinations, including the Amazon short-link hosts already used by GearGeekz, while rejecting insecure or unrelated hosts.
- Preserve existing title-specific affiliate destinations as fallbacks when no valid saved destination exists.
- Keep invalid or missing ASINs on the safe tagged Amazon-search fallback rather than generating a dead product URL.
- Count both missing and placeholder ASINs in the admin catalogue-quality indicator.
- Use a readable product title as the analytics identifier only when the ASIN is absent; valid ASINs remain the primary identifier.
- Add regression coverage for saved destinations, invalid destinations, placeholder ASIN fallback, and readable analytics identifiers.

## Verification

Run the repository validation workflow. After merge and deployment, verify representative product CTAs in a browser and check that admin affiliate analytics shows readable product identifiers for products without ASINs. No order, revenue, or commission data is inferred from outbound click events.
