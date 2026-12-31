# Milestone 68 — Buyer decision and comparison integrity

## Purpose
Turn GearGeekz's Gear Finder and product comparison features into a consistent, transparent research tool. The release removes misleading winner logic and makes recommendation scores explainable from the catalogue fields that actually exist.

## Buyer-fit engine
- Introduces one shared deterministic ranking module used by the browser Gear Finder and the server endpoint.
- Category is an eligibility filter rather than an automatic 40-point award.
- Use-case fit is measured against the product's listed best-for guidance and tags.
- Priority alignment is based on recorded product titles, tags, best-for text, features and specifications.
- Brand preferences are honoured when matching products exist; if the selected brand has no product in that category, alternatives remain available and are described as alternatives.
- Match percentages are explicitly labelled preference fit, not quality ratings, hands-on test results or guarantees.
- Research model/source/specification coverage is shown separately from fit scoring.
- The browser uses the shared local engine directly, so current database-backed catalogue records determine the visible ranking. The API uses the same scoring function for consistent server-side responses.

## Comparison integrity
- Removes automatic overall winners and row winners that previously treated the largest numeric value as best regardless of whether the measure was weight, dimensions, capacity, warranty or another metric.
- Shows recorded feature and specification values as-is, highlights actual differences and explicitly marks missing data.
- Adds model/variant identity and research coverage, including primary manufacturer/support evidence and independent corroboration.
- Adds a cross-category caution so unlike product types and measurement units are not implicitly ranked.
- Rebuilds the compact comparison table with the same neutral comparison rules.

## Validation and safeguards
- Tests category eligibility, exact use-case ranking, preferred-brand handling, low-fit cases, missing values, neutral numeric comparisons and research coverage status.
- PR-only CI runs the new decision-engine tests; deployment remains separate after merge.
- No product ratings, prices, test results, model identifiers, source references or performance claims are invented.
- Existing affiliate destinations, disclosure placement, outbound click tracking and site branding remain unchanged.
