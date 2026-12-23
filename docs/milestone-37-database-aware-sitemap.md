# Milestone 37: database-aware XML sitemap

## Problem
The sitemap was generated only from bundled TypeScript catalogue data. Content added or updated through the admin/database workflow could therefore be absent from the XML sitemap until a code release.

## Changes
- Generate the sitemap at request time and read current product, category, brand, and blog slugs from the database.
- Keep bundled product, category, brand, buying-guide, and blog entries as a resilient fallback when a database query is unavailable.
- Merge live and fallback entries by canonical URL, with live modification metadata taking precedence.
- Preserve the current Workers.dev canonical host until the permanent domain is configured.
- Add regression tests for deduplication, database-only records, and fallback preservation.

## Safety
- Sitemap output includes only public content routes; no admin, API, subscriber, contact, or analytics URLs are added.
- No private data or affiliate click records are queried.
- The change does not alter page content, affiliate destinations, disclosures, product prices, ratings, or the logo.

## Validation
CI runs the sitemap merge tests, editorial validation, existing tests, ESLint, TypeScript, and the Cloudflare build. The pull-request workflow remains validation-only and does not deploy.
