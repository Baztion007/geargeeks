# Milestone 87 — Search discovery and sitemap provenance governance

## Live diagnosis (1 January 2027)

The connected Search Console property is `https://geargeekz.ridgepix.workers.dev/`.

- Search Console lists one sitemap: `/sitemap.xml`.
- Last submitted: 29 December 2026.
- Last downloaded: 31 December 2026.
- Sitemap errors: 0; warnings: 0.
- Search Console's sitemap response reports 186 submitted URLs. Its legacy `indexed` field is deprecated and must not be treated as a current indexation count.
- The last 28-day Search Analytics pull returned only two homepage rows (one impression each, zero clicks); it did not show product/article page rows. The connector trial limits older history, so this is not a full 16-month analysis.
- URL Inspection confirmed the homepage is indexed. Exact catalogue URLs (including the Anker 737 product, a valid travel article, a valid travel category and a valid buying guide) were reported as "URL is unknown to Google" and never crawled.
- A sitemap download confirms Google fetched the sitemap file, not that it crawled or indexed each listed URL.

The prior rendered CI crawl covered 82 routes. The newer Search Console count of 186 submitted URLs is a material discrepancy worth explaining. It may reflect database-only catalogue records added to the runtime sitemap; this requires the live database audit before any records are removed or noindexed.

## Changes

- Content sync reports now include database-only Product and BlogPost rows, not just repository-known slugs.
- The protected `GET /api/admin/content-sync` endpoint reports counts by database-only entity, content ownership, and whether those records currently meet sitemap content-quality rules. It lists exclusion reasons for product candidates.
- No legacy/admin content is deleted, overwritten, or automatically removed from the sitemap by this diagnostic.
- Add the canonical `/products` catalogue hub to `sitemap.xml`.
- Add a direct homepage link and site-directory navigation link to the product catalogue hub.
- Merge static and database product/category/brand records in server-rendered catalogue hubs, instead of dropping static records whenever the database contains any rows.
- Merge eligible database-only articles into the human-readable site directory so the directory and dynamic sitemap do not silently disagree.
- Add the product catalogue and site directory as explicit hubs in the internal discovery graph.
- Make Blog and Guides primary navigation entries real canonical HTML links on desktop and mobile.
- Render the homepage-only discovery section only on the homepage, rather than carrying it through every client-side route state.
- Extend rendered SEO CI expectations to include `/products`.

## Interpretation and safeguards

- Google Search Console URL Inspection is authoritative for observed Google crawl/index state; local rendered checks are not.
- No code change can guarantee Google indexing. A sitemap being downloaded is not a crawl or indexing guarantee.
- Do not bulk-delete, noindex or rewrite legacy database-only content based solely on its absence from repository source. Review each record's content, canonical identity and sitemap eligibility first.
- The Search Console connector is read-only; it cannot submit sitemaps or request indexing.
- CI remains PR-only and validation-only; deployment occurs only after the user merges.
