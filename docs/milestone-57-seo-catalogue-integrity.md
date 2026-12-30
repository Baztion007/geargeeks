# SEO, catalogue integrity, and affiliate destination safeguards

## Scope
This release extends the existing SEO and affiliate QA baseline with automated checks for canonical catalogue identifiers, image references, effective Amazon destinations, and sitemap URL integrity.

## Changes
- Static catalogue slugs must use canonical lowercase alphanumeric segments separated by single hyphens. This prevents malformed paths from being promoted into canonical URLs.
- Product, category, brand, guide, and article image references are checked for valid local paths or HTTPS URLs.
- Every static Amazon product is checked using its effective CTA destination, including title-specific and saved short-link overrides. The audit verifies that the resolved destination remains HTTPS and within the approved Amazon destination host allowlist.
- Sitemap generation now rejects off-origin, non-HTTPS, query-bearing, fragment-bearing, credential-bearing, malformed, and encoded traversal/separator URLs before emitting entries.
- Campaign sitemap entries are limited to canonical campaign slugs.
- Static fallback entries remain available and database-only entries remain discoverable. Duplicate URLs continue to merge, with valid live modification dates enriching static entries.

## Validation
The pull-request workflow runs the expanded content integrity audit and sitemap URL safety regression suite, in addition to existing tests, lint, TypeScript, and the Cloudflare build.

## Reporting and editorial boundaries
- Amazon search fallbacks remain valid destinations when an ASIN is absent or placeholder; this audit does not invent product identifiers.
- The audit verifies destination shape and affiliate attribution parameters, not whether Amazon currently lists or stocks a product.
- No product prices, ratings, review counts, stock claims, or hands-on testing claims are added.
- No production database records, affiliate tags, secrets, site logo, or deployment settings are changed.
- PR CI remains validation-only. Production deployment remains tied to the main-branch workflow after the user merges.
