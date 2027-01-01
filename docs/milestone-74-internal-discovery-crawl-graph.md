# Milestone 74 — Internal discovery and crawl graph

## Purpose
Model the site's known internal discovery paths across eligible products, categories, brands, buying guides and articles. Identify unreachable pages, pages deeper than the configured click-depth threshold, unresolved product references and duplicate relationships.

## Implementation
- Shared deterministic graph builder uses the same search-indexability eligibility policy as the sitemap.
- Models homepage and directory hubs, category and brand listings, guide recommendations, product relationships and contextual editorial links.
- Calculates inbound/outbound links, shortest modeled click depth, reachability and depth buckets.
- Protected admin endpoint: `/api/admin/internal-discovery`.
- Admin dashboard panel exposes graph totals and prioritized issues.
- Regression tests cover reachable graph, unresolved references and isolated editorial pages.
- Content validation runs a graph integrity audit in PR CI.

## Interpretation and safeguards
This is a relationship-based internal discovery model, not a browser crawl of rendered HTML and not Google Search Console crawl telemetry. It does not claim to know Google's actual crawl paths. It does not generate thin pages, alter editorial copy, modify database records, change canonical URLs, or change affiliate destinations. Recommendations must be reviewed before editorial links are added.
