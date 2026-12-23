# Milestone 43 — Structured data integrity

## Changes
- Add shared, tested builders for Article and BreadcrumbList JSON-LD.
- Add Article structured data to blog articles using existing title, excerpt, image, published date, and updated date fields.
- Standardize buying-guide Article structured data through the shared helper. Only its existing updated date is included; no unverified publication date or author is invented.
- Add BreadcrumbList structured data to blog, buying-guide, product, category, and brand detail routes.
- Escape less-than characters during JSON-LD serialization to prevent embedded content from terminating script elements.
- Run helper tests in the existing CI workflow.

## Guardrails
- No Product, AggregateRating, Offer, price, stock, or review markup is added.
- No fictional reviewer/author claims, fabricated dates, testing claims, or new content.
- No URL, canonical, affiliate link, disclosure, logo, or database changes.

## Validation
- CI runs structured-data helper tests alongside existing type-check, lint, content validation, and Cloudflare build checks.
