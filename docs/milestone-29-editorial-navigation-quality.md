# Milestone 29 — Editorial navigation and discovery quality

## Scope

This release makes the editorial library easier to browse and improves the relationship between articles, product-category hubs, and buying guides.

## Changes

- Blog category filters are derived from the categories actually present in the published article data. Adding a new editorial category no longer requires maintaining a second hard-coded category list.
- The blog index links each article category to its matching product-category hub when an exact category-name match exists.
- Blog articles retain curated buying-guide links and can now supplement them with additional guides that share an exact category or a meaningful article-tag match. Arbitrary guides are not used to fill empty slots; the final list is capped at three.
- Existing category and guide relationships remain data-driven and are not inferred from vague keyword similarity.

## Editorial safeguards

- No new product claims, ratings, prices, fabricated testing, or review counts.
- No changes to affiliate link destinations, disclosures, or click tracking.
- No changes to the site logo, secrets, or deployment configuration.
- New category links are shown only when there is an exact match to an existing category hub.

## Validation

```bash
bun run validate:content
bun run lint
bunx tsc --noEmit
bun run cf:build
```

Production deployment remains triggered by merges into `main`; this PR workflow is validation-only.
