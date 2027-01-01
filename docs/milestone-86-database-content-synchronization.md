# Milestone 86 — Database and repository content synchronization

## Problem
The automatic seed path previously treated row counts as proof of synchronization. Once the Product or BlogPost table contained at least as many rows as the static catalogue, seed routines returned without refreshing existing records. Public sitemap merging then applied database rows after repository content, allowing stale database fields to override improved repository content.

## Ownership model
- `contentOrigin=static`: repository-owned record. Deployment-time reconciliation refreshes its repository-managed fields.
- `contentOrigin=admin`: created or edited through the authenticated product/blog API. Automatic source sync never overwrites it.
- `contentOrigin=legacy`: existing rows predating ownership tracking. They are preserved and reported as conflicts until explicitly reconciled.
- New seed-created rows are marked static. Admin-created or admin-edited rows are marked admin.
- Product affiliateUrl and priceUrl are excluded from repository reconciliation, preserving custom affiliate destinations.

## Operations
- Authenticated GET `/api/admin/content-sync` returns source/database fingerprints, changed fields, ownership, and counts.
- Authenticated POST `/api/admin/content-sync` accepts `productSlugs` and/or `articleSlugs` plus `confirmLegacyOverwrite: true`. Only selected records are reconciled. The explicit confirmation prevents accidental legacy/admin overwrite.
- Existing legacy records are not bulk-overwritten during deployment. Inspect the report and reconcile selected slugs only after reviewing their changes.
- Database migrations are additive and preserve existing rows.

## Validation
The source-sync policy tests cover drift detection, ownership protection, selective patch generation, stable fingerprints, and report ordering. The standard PR CI remains validation-only and does not deploy.
