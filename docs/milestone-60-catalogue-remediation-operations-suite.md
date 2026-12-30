# Milestone 60: Catalogue remediation operations suite

## Scope

This release turns the catalogue-quality API into an actionable admin dashboard and expands the audit rules so data-quality problems are visible before they damage discovery or affiliate conversion.

## Admin dashboard

- Adds a live catalogue health panel to the authenticated admin dashboard.
- Shows the quality score, product count, errors, warnings and a refresh action.
- Supports filtering findings by severity.
- Displays the issue code, affected catalogue slug and remediation guidance.
- Links product findings to the public product page for inspection.
- Keeps the full destination-review workflow in the existing Products admin filter.

## Catalogue and affiliate checks

- Detects missing and duplicate product slugs.
- Detects missing product titles and primary images.
- Detects unsafe saved Amazon custom destinations.
- Flags Amazon CTAs that still resolve to tagged title-search fallbacks.
- Preserves the no-guessing policy: a missing or placeholder ASIN is not replaced unless the exact product and variant have been verified.
- Retains existing checks for category/brand relationships, duplicate titles and ASINs, ratings, image URL safety, related products and stale category counts.

## Safety and data handling

The report endpoint remains protected by the existing admin-session check and returns private, non-cacheable responses. The panel uses same-origin credentials and does not expose database credentials or write catalogue data. It is read-only; remediation is performed through the existing product editor after manual verification.

## Validation

The PR-only CI workflow already runs the catalogue-quality test, editorial validation, ESLint, TypeScript and the Cloudflare OpenNext build. The workflow remains validation-only and does not deploy.