# Milestone 67 — Product identity and research evidence rollout

## Purpose

Move GearGeekz from a research-evidence framework toward product-level source transparency and exact-variant discipline.

## Included

- Add an optional manufacturer model / SKU / variant identifier to the product model, additive database migration, product API, data hydration, admin editor and public research transparency panel.
- Classify research references as manufacturer, official support, independent or retailer sources.
- Expand research integrity checks for missing model identity, missing primary documentation, limited source coverage, missing independent corroboration, unclassified source types, invalid source types and impossible calendar dates.
- Populate the static catalogue with official manufacturer/support references for eleven products where the product family or variant could be matched to official documentation.
- Backfill newly recorded static research references into existing Turso product rows without replacing editorially maintained sources or model identifiers.
- Correct the Away standard Packing Cubes Set: remove unsupported compression claims, use the manufacturer's stated set weight and clarify that the separate Compression Packing Cubes are a different product.
- Preserve all supplied affiliate destinations, Amazon disclosure placement, tracking and no-price policy.

## Research coverage added

Official sources were recorded for Peak Design Travel Backpack 45L, Away Packing Cubes Set, Cabeau Evolution S3, Anker A1695 power bank, EPICKA TA-105+, first-generation Apple AirTag, GlocalMe G4 Pro, Sony WF-1000XM5, Herman Miller Aeron, Keychron Q1 Pro and BowFlex SelectTech 552. Each record states the facts it is intended to support and its source class.

## Editorial safeguards

- Source records do not imply independent testing or validate claims outside their stated scope.
- Products with only one source remain flagged for corroboration.
- No missing ASIN, rating, reviewer credential or hands-on test result is invented.
- Where a product has multiple sizes or configurations, the page calls out variant dependence instead of implying one universal specification.
- The Anker record identifies the cited A1695 model; it does not silently relabel it as a different Anker model.
- Existing database records are preserved by additive migration and non-destructive evidence backfill.

## Validation

- Extend evidence unit tests for model identity, source classification, primary-source coverage, independent corroboration and real calendar dates.
- Add regression tests proving backfills preserve existing references, deduplicate URLs and do not overwrite model identifiers.
- Extend migration tests for safe application and duplicate-column no-op behavior.
- PR CI remains validation-only; production deployment remains the separate post-merge workflow.