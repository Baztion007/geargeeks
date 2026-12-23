# Milestone 48 — Campaign SEO discoverability

## What changed

- Added the three published campaign landing pages to the XML sitemap:
  - `/campaigns/travel-tech`
  - `/campaigns/home-office`
  - `/campaigns/everyday-audio`
- Added the `/campaigns` collection index to the sitemap.
- Campaign sitemap entries use the canonical Workers.dev origin, omit UTM parameters, and use a conservative monthly change frequency.
- Added BreadcrumbList structured data to each campaign detail page using the shared, HTML-safe JSON-LD serializer.
- Extended sitemap tests to cover campaign URL generation, canonical URL shape, tracking-parameter exclusion, and metadata.

## Why it matters

The campaign pages created in Milestone 47 can now be discovered through the XML sitemap as well as internal links. Breadcrumb structured data makes the hierarchy explicit to search engines and keeps campaign pages consistent with the site's existing structured-data approach.

## Guardrails

- No new product claims, prices, ratings, reviews, or testing assertions.
- No affiliate destinations or affiliate disclosure placement changed.
- No UTM parameters are added to canonical URLs or sitemap entries.
- The Workers.dev hostname remains canonical until the custom domain is purchased and configured.
- PR CI validates only; deployment remains controlled by the existing main-branch workflow.
