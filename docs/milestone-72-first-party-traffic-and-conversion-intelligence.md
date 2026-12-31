# Milestone 72 — First-Party Traffic and Affiliate Conversion Intelligence

## Objective
Measure the complete public-page journey using GearGeekz-owned event records, without depending on GA4 being connected and without claiming retailer order or commission data.

## Included
- Adds an additive `SitePageViewEvent` table with indexes for date, page and source reporting.
- Tracks public page views across crawlable App Router routes and legacy hash-router views.
- Captures UTM source, medium, campaign, term and content plus the referring domain only.
- Omits IP addresses, visitor/account IDs, cookies, full referrer URLs and free-text site-search terms from first-party page-view event records.
- Excludes admin and API paths and reuses same-origin JSON request validation and UUID idempotency.
- Extends authenticated admin analytics with total page views, previous-period comparison, top pages, traffic sources, and page-level outbound clicks per 100 page views.
- Adds an admin dashboard panel with 7/30/90-day windows.
- Aligns hash-route page paths between page-view and affiliate-click events to avoid misattributing legacy route clicks to the homepage.
- Updates the privacy policy and adds unit tests for attribution, path safety, referrer minimization and search-term suppression.

## Metric definitions
- Page views are recorded page-view events, not unique visitors or sessions.
- Outbound affiliate clicks are clicks recorded by GearGeekz, not Amazon orders, sales or commissions.
- Clicks per 100 page views is a directional page-level ratio; repeated clicks by one visitor can make it exceed 100.
- Referrer reporting stores only the referring hostname. UTM fields are campaign tags supplied in the page URL.

## Guardrails
- No visitor fingerprinting, IP persistence, identity stitching, or new third-party analytics dependency.
- No automatic GA4 integration changes or Google account/property changes.
- No product prices, Amazon order data, revenue estimates or fabricated traffic.
- Existing affiliate destinations, disclosure, campaign attribution, canonical URLs and production deployment separation remain intact.
- Database evolution is additive and preserves existing event records.

## Validation
- Unit tests cover page-path normalization, hash-route consistency, admin/API exclusion, UTM capture, referrer minimization and search-term suppression.
- PR-only CI runs the new tests and existing analytics regression suite.
- Production deployment remains a separate post-merge workflow.
