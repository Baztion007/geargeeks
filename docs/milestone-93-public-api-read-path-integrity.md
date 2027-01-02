# Public catalogue API read-path integrity

## Problem

The public GET handlers for products, categories, brands and blog content still invoked first-request initialization. Product/category/brand routes called `ensureSeeded()`, which can inspect tables, seed missing records and run product research backfills. The blog GET handler additionally called `ensureBlogTable()`, which can create/alter the BlogPost table and backfill source metadata.

These operations are unsuitable for crawler-facing read requests. They add database round trips and can turn ordinary anonymous reads into database writes or schema maintenance.

## Changes

- Removed `ensureSeeded()` from public GET handlers for products, categories and brands.
- Removed `ensureSeeded()` and `ensureBlogTable()` from the public blog GET handler.
- Kept authenticated admin mutation paths unchanged. Product admin create/update still use their existing initialization behavior; blog admin create/update/delete retain the explicit table-maintenance helper.
- Added a source-level regression test that checks all four public GET handlers contain no seed calls, DDL execution or create/update/delete operations, and verifies blog schema maintenance remains outside GET.
- Added the regression test to PR CI.

## Operational boundary

Public catalogue GET requests now perform reads only. Initial seeding and schema/content maintenance must be performed through the existing authorized maintenance path (including the protected seed endpoint and admin content operations), not triggered by a visitor or crawler.

If the database is empty or a required table is missing, the public API may return its existing database error/fallback response; it will not silently mutate the database to repair that state during a GET. This is intentional and makes initialization observable and operationally controlled.

## Safety

- No database records, schema, content, prices, ratings, affiliate destinations, or sitemap rules are changed by this PR.
- No admin POST/PATCH/DELETE authorization is weakened.
- Existing response formats and cache policy remain unchanged.
- CI validates the read-only boundary; production deployment remains post-merge only.
