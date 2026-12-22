# Milestone 24: content integrity and crawl-path safeguards

## Purpose

Add a repeatable pre-merge check for the static editorial catalogue. The check catches broken content relationships and malformed publication metadata before they reach the live site.

## Validation coverage

- Unique, non-empty slugs across products, categories, brands, buying guides, and blog posts.
- Required editorial fields for each content type.
- Product-to-category, product-to-brand, and product-to-author references.
- Related-product links and buying-guide recommended-product references.
- Brand-to-category and guide-to-category references.
- Buying-guide and blog-post author references.
- Valid publication/update date formats and blog-post update chronology.
- HTTPS and syntactically valid external source URLs when article sources are provided.

## CI integration

The pull-request workflow runs `bun run validate:content` after dependency installation and before lint, TypeScript, and Cloudflare build checks. The workflow remains validation-only: it does not deploy and does not need Cloudflare credentials.

## Safeguards

This check does not modify editorial copy, infer product ratings, add product prices, generate affiliate links, or claim hands-on testing. It does not change the production domain, database, secrets, logo, or affiliate disclosure placement.

## Operational note

A successful validation confirms internal catalogue references and metadata shape; it does not independently verify current manufacturer specifications, external source contents, merchant availability, Google indexing, or affiliate conversions. Those still require editorial review and live reporting.
