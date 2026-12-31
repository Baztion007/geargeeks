# Milestone 69 — Evidence-aware buying guide discovery

## Purpose
Connect GearGeekz buying guides to the live catalogue without publishing orphaned guide links or presenting stale hand-entered comparison snapshots as current product facts.

## Catalogue integrity
- Audits unique guide slugs, valid update dates, required editorial copy, duplicate product references, unresolved product slugs and guide/category mismatches.
- Category discovery only surfaces guides with at least one currently available catalogue product.
- Product pages link to guides only where the guide explicitly references that exact product; no keyword-only relationships are fabricated.

## Live comparison data
- Buying-guide comparison tables are rebuilt from the current database-backed product records.
- Feature and specification groups are separate; missing values are shown as “Not recorded”.
- Differences are highlighted without declaring a universal winner or treating a larger number as better.
- Existing static comparison snapshots remain in the source for editorial reference but are no longer treated as the live comparison output.

## Validation and safeguards
- Adds tests for broken references, duplicate slugs/products, category mismatches, invalid dates and explicit product-to-guide relationships.
- Adds the suite to PR-only CI. The validation workflow does not deploy.
- Preserves affiliate destinations, disclosure placement, click tracking, no-price policy and current branding.
- Does not invent product facts, research sources, ratings, hands-on testing claims or guide copy.
