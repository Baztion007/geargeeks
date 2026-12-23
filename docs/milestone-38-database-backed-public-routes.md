# Milestone 38: Database-backed public content routes

## Goal

Make admin-managed products, categories, brands, and blog posts addressable through their public Next.js routes, matching the database-aware sitemap introduced in Milestone 37.

## Changes

- Enable dynamic route parameters for product, category, brand, and blog detail routes while retaining static parameter generation for the built-in catalogue.
- Resolve route existence against the database, with static catalogue fallback when the database has no matching record or is temporarily unavailable.
- Build page metadata from database records when present, including canonical URL, title, description, Open Graph image, and Twitter image.
- Preserve existing static content metadata and not-found behavior for unknown slugs.

## Why this matters

The sitemap can now include content created through the admin APIs. Without database-aware detail routes, those sitemap URLs could resolve to 404 even though their records exist. This milestone aligns route resolution and metadata with the live content store.

## Safety and scope

- No database schema or migration changes.
- No public API access changes.
- No affiliate URL, disclosure, price, rating, editorial claim, or product-copy changes.
- No logo, brand styling, domain, or deployment configuration changes.
- Database lookup failures fall back to existing static content; unknown slugs remain not found.
- This PR does not claim that Google has indexed any URL.
