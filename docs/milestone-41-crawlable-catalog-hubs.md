# Milestone 41: crawlable catalogue hubs

## Summary
- Add dedicated server-rendered index pages at /products, /categories, and /brands.
- Load live catalogue records through the existing Turso data layer and auto-seed path.
- Fall back to bundled catalogue data when the database is unavailable or empty.
- Add standard crawlable links from each hub to detail pages and relevant related catalogue items.
- Add canonical and Open Graph metadata to each index page.

## Why
The site already exposes product, category, and brand detail routes. Dedicated index hubs provide a stable HTML discovery path between those detail pages, improve navigation for visitors, and give crawlers clear links to catalogue entities without relying on client-side hash navigation.

## Guardrails
- No product prices, fabricated ratings, testing claims, or unsupported endorsements.
- No affiliate links are added to the catalogue hub pages.
- Existing detail routes, editorial content, logo, database schema, and affiliate disclosure behavior are unchanged.
