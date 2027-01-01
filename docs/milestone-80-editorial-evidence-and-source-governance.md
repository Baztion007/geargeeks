# Milestone 80 — Editorial evidence and source governance

## Purpose

Improve the credibility and maintainability of GearGeekz editorial pages by making source provenance visible, validated and reviewable across product research, buying guides and blog articles. This supports quality improvements for search discovery, but does not claim that source links alone guarantee Google indexing or that a source proves every statement on a page.

## Delivered

- Introduced a shared `EditorialSource` model with source label, HTTPS URL, supported claim/specification, access date and source classification.
- Added strict normalization for admin-submitted blog sources: bounded list size, HTTPS-only destinations, no embedded credentials or custom ports, valid calendar dates, supported source types and duplicate URL rejection.
- Hardened blog create/update/delete request parsing with bounded JSON bodies and slug/type validation.
- Added an editorial evidence audit across products, guides and articles. It flags missing references, invalid URLs/dates, stale sources, missing claim context, weak source classification and unsupported hands-on testing claims.
- Added deterministic product source freshness checks and regression coverage.
- Buying guides now surface the documented research references of the products they explicitly recommend. References retain their original labels, source types, access dates and claim context.
- Blog article pages render structured source references with context and dates.
- Admin blog editing now supports adding and maintaining source references in a consistent five-column format.
- SEO health reporting includes evidence coverage and source-integrity metrics; content validation blocks invalid evidence claims while missing-source warnings remain actionable review items rather than blocking all unrelated builds.
- Added dedicated tests to PR-only CI.

## Source-entry format

One reference per line:

Label | HTTPS URL | claim or specification supported | YYYY-MM-DD | manufacturer/support/independent/retailer

Only add sources actually consulted. A source record is provenance metadata, not an automated verification of the destination's current content.

## Guardrails

- Existing editorial copy, product destinations, prices policy, affiliate disclosure, canonical URLs and logo remain unchanged.
- No sources, manufacturer model identifiers, ratings, testing claims or reviewer credentials are fabricated.
- Product references are reused in guides only where those products are explicitly recommended.
- Missing references are surfaced for editorial follow-up; they are not silently invented.
- CI remains validation-only; production deployment remains a separate post-merge workflow.

## Validation

PR CI runs unit tests for source normalization, invalid and duplicate references, stale-source detection, unsupported testing claims, guide source reuse and evidence coverage across content types. Full TypeScript, lint, editorial validation and Cloudflare Worker build remain required.