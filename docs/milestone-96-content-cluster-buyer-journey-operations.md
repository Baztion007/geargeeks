# Milestone 96 — Evidence-led content cluster and buyer-journey operations

## Purpose

Extend the persistent Growth Operations workspace with category-level content coverage opportunities. This identifies categories with enough eligible catalogue inventory to support useful buyer education but missing a relevant buying-guide or supporting-article layer.

## Included

- Evaluate only products, categories, guides and articles that meet the existing search-indexability rules.
- Detect category clusters with at least two eligible products and missing guide/article coverage.
- Rank missing-both, missing-guide and missing-article opportunities deterministically.
- Add the opportunities to the persistent Growth Operations queue with evidence counts and actionable editorial guidance.
- Preserve task status through the existing GrowthActionState mechanism.
- Add regression tests for missing coverage, complete clusters, and task queue integration.

## Editorial safeguards

- No content is generated or published automatically.
- No thin page is recommended for a category with fewer than two eligible products.
- A buying guide must use verified product relationships and meaningful decision criteria.
- Supporting articles must answer a distinct reader question rather than duplicate a guide.
- The opportunity count is an editorial coverage signal, not a ranking or indexing prediction.

## Validation

The change adds focused content-cluster tests and extends the existing Growth Operations test suite. PR CI remains validation-only; deployment stays in the separate post-merge workflow.
