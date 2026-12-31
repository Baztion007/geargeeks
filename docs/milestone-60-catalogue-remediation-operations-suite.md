# Milestone 60: Catalogue remediation operations suite

## Scope
This PR expands the read-only catalogue audit into an operational quality workflow. It combines catalogue integrity checks, affiliate destination safety, searchable findings and CSV export in the authenticated admin area.

## Catalogue integrity checks
- Detects missing, duplicate and malformed product slugs.
- Detects missing product titles and primary images, unsafe image URLs and galleries without a primary image.
- Detects missing category/brand relationships, malformed or duplicate taxonomy slugs, missing taxonomy names and stale category product counts.
- Detects unsupported merchants, malformed or duplicate Amazon identifiers, unsafe saved Amazon destinations and title-search fallbacks.
- Detects invalid rating values, missing related products and duplicate related-product references.
- Keeps the scoring model deterministic and exposes issue counts by code.

## Admin operations
- Adds a live health panel to the authenticated admin dashboard.
- Supports severity filtering and text search across issue codes, entities, slugs and remediation messages.
- Supports expanding the complete finding list and exporting the currently filtered findings to CSV.
- Keeps the endpoint read-only, admin-session protected and non-cacheable. No catalogue records or affiliate URLs are automatically modified.

## Affiliate safety
- Retains exact supplied short links and existing destination resolution behavior.
- Never guesses an ASIN or automatically replaces a destination. Search fallbacks remain explicit manual-review findings.
- Does not expose destination credentials or database secrets in the report.

## Validation
The existing PR-only CI workflow remains validation-only. It runs the project lint, TypeScript, editorial validation, Cloudflare build and test scripts. No deployment is added to the PR validation workflow.
