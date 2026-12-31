# Milestone 66 — Product research evidence and rating integrity

## Purpose

Make product research more transparent and prevent GearGeekz from implying physical testing or displaying scores without a documented basis.

## Changes

- Add optional structured product research sources: descriptive label, HTTPS URL, what the source supports, and optional access date.
- Add a plain-language rating methodology field. Non-zero ratings without a methodology are surfaced as catalogue-health warnings and are not shown in the product detail mobile CTA or admin product list.
- Add additive, idempotent Turso/SQLite migrations for product research sources and rating methodology. Existing product records are preserved; no sources or scores are fabricated.
- Extend the admin product editor so an editor can record sources in a simple one-per-line format: `Label | HTTPS URL | claim supported | YYYY-MM-DD`.
- Show recorded source links and their claim context in the public product-page Research Transparency section. Products without recorded sources explicitly say so and advise shoppers to verify detailed specifications.
- Audit missing/limited source coverage, invalid URLs, duplicate references, missing claim context, malformed access dates, undocumented ratings, and language that implies hands-on testing.
- Add unit coverage for valid source records, incomplete evidence, unsafe URLs, duplicates, undocumented scores, and unsupported hands-on claims.
- Extend PR-only CI with the research evidence test and editorial claim guard.

## Editorial safeguards

- Research references are not treated as proof that every claim is correct; source notes identify what each reference is intended to support.
- No source, test result, product specification, reviewer credential, or rating methodology is invented.
- GearGeekz desk research is not described as hands-on testing.
- Existing product affiliate destinations, disclosure placement, and retailer links are unchanged.

## Validation boundaries

- Catalogue-health warnings identify products that need editorial work; the audit does not auto-create source references.
- The content validator blocks explicit hands-on testing language in product copy.
- PR CI validates only. Production deployment remains a separate post-merge workflow.
