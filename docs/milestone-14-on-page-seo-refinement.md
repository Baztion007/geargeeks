# Milestone 14 — On-page SEO refinement

## Scope

This change addresses the first OpenSEO crawl's clear title and description findings while preserving the existing URL structure, design, affiliate disclosures, and editorial positioning.

## Changes

- Shortened the blog index title to avoid repeating the site name in the global title template.
- Shortened category page titles to concise category-plus-buying-guide labels.
- Shortened brand page titles to concise brand-plus-products-and-guides labels.
- Kept buying-guide titles free of a redundant trailing site-name suffix before the global template is applied.
- Expanded all eight category descriptions so they communicate the page topic more clearly in search snippets.
- Reworked the short Peak Design and Garmin brand descriptions and refreshed other brand descriptions for consistency.
- Trimmed the Monos Carry-On Plus excerpt below the audit's 160-character threshold and removed an unsupported antibacterial-interior claim.

## Heading audit follow-up

OpenSEO reported heading-level skips on 32 URLs. The affected pages include category, product, brand, and guide templates. The crawler summary does not identify the exact element sequence or whether the skipped levels occur in repeated card components, so this PR does not blindly change heading tags across shared UI. A targeted rendered-DOM review is required before changing heading semantics; preserving accessible page structure is preferable to changing tags solely to silence a heuristic warning.

## Validation

Run the repository CI workflow: ESLint, TypeScript, and Cloudflare build. After merge and deployment, rerun the OpenSEO crawl and compare title/description findings. This audit previously crawled 50 pages and stopped with 13 additional URLs remaining, so a follow-up crawl should use a higher page limit if available.

## Notes

- No URLs or slugs changed.
- No product prices, ratings, review counts, awards, or testing claims were added.
- No affiliate-link destinations or disclosure placement were changed.
- This work improves snippet wording; it does not guarantee rankings or indexing.
