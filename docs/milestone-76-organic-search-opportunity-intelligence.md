# Milestone 76 — Organic search opportunity intelligence

## Purpose
Turn genuine Google Search Console query-to-page performance into a prioritized editorial and technical SEO action queue. The engine uses observed query impressions, clicks, CTR and average position, then adds the site's modeled internal discovery depth and inbound-link context.

## Included
- Additive storage for query + page performance snapshots, keyed by reporting window, query and canonical page path.
- Admin-only JSON import endpoint with same-origin checks, JSON content-type enforcement, 1 MB body cap, strict same-site URL normalization and parameterized batched upserts.
- Query/page validation and deduplication; invalid, off-site, malformed or incomplete rows are rejected.
- Opportunity types for striking-distance rankings, low CTR, page-one opportunities, content relevance reviews and queries appearing across multiple pages.
- Priority scoring that combines observed impressions, average position and CTR signals with modeled page depth and inbound links.
- Top-query reporting and an admin dashboard panel with import feedback and page-level recommended review actions.
- Equal-length, non-overlapping period comparisons for gaining, declining, new and lost query + page pairs; mismatched date windows are not compared.
- Regression tests and PR-only CI integration.

## Data-source boundary
OpenSEO's connected Search Console property is the source of the underlying first-party data. The website does not have a direct Search Console OAuth/API connection, so this release imports query + page rows from a Search Console performance export. The latest imported date window drives the queue; earlier windows remain stored for future comparisons. No missing query, metric, ranking or click is inferred.

## Scoring and interpretation
- The position/CTR reference curve is a broad heuristic used only to rank review candidates. It is not a GearGeekz-specific forecast or a promise of traffic gains.
- Trend comparisons require two consecutive, non-overlapping windows of equal length; otherwise the dashboard explains why comparison is unavailable.
- Multiple pages appearing for one query are labeled as a review signal, not automatically called keyword cannibalization.
- Content relevance opportunities are prompts to review intent and usefulness, not instructions to create thin pages.
- Low data volume is represented honestly; no opportunity is manufactured when evidence thresholds are not met.

## Safety
- No content, product claims, prices, ratings, reviews, affiliate links, canonical URLs or robots directives are modified.
- No keyword research credits are spent and no external indexing actions are triggered.
- Stored data contains aggregate query/page performance only; email-like and phone-like queries are rejected before storage. No visitor identifiers are imported.
- Additive schema only. PR CI is validation-only; deployment remains post-merge.
