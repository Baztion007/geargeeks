# Catalogue quality operations

## Purpose
Provide an authenticated, repeatable quality report for the live product catalogue, category hubs, and brand relationships. This report is an operational diagnostic, not a claim that a product has been independently tested or that a retailer destination has been manually verified.

## Coverage
- Duplicate product titles and duplicate non-placeholder Amazon ASINs.
- Missing category and brand references, related-product references, and brand category references.
- Rating and rating-breakdown bounds.
- Unsafe image paths and non-HTTPS remote image URLs.
- Category product-count drift between stored metadata and actual catalogue records.
- A deterministic quality score and issue counts grouped by code.

## Access
The report is available at `GET /api/admin/catalogue-health` and requires the existing HttpOnly admin session. Responses are private and never cached. The endpoint reads live database records, falling back to bundled catalogue data only when a corresponding table is empty.

## Interpretation
Warnings identify records that need review; they do not automatically rewrite catalogue content. In particular, duplicate ASINs, title duplicates, and category-count drift require editorial or catalogue-owner judgement. The score is a triage indicator, not a search-engine ranking metric.

## Validation
The standalone audit helper has regression tests for all issue families. Pull-request CI runs the helper tests alongside the existing content integrity checks, lint, TypeScript, and Cloudflare build. The PR workflow remains validation-only.
