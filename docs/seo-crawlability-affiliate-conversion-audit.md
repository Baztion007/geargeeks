# SEO crawlability and affiliate conversion audit

## Verified baseline

- Google Search Console reports the submitted `/sitemap.xml` as downloaded, with zero errors and warnings.
- The sitemap is generated from static catalogue fallbacks plus live database products, categories, brands, and blog posts.
- Public robots rules allow crawling and disallow only `/api/`.
- Product and category App Router routes render server-side shells, canonical metadata, and structured data.
- The site directory provides crawlable links to the static editorial library and live catalogue hubs.
- Affiliate click events are already persisted to the first-party database with page path, placement, and UTM attribution.

## Confirmed conversion measurement gap addressed in this change

First-party click events were persisted to the GearGeekz database, but the shared affiliate-click helper did not emit a GA4 event. This change adds a GA4 `affiliate_click` event for shared affiliate links and buttons, including merchant, product ID, placement, destination URL/host, page path, and UTM attribution. The event is queued if the visitor clicks before the analytics library is ready. The existing first-party endpoint remains best-effort and is not allowed to block navigation.

The GA4 loader now initializes after `gtag.js` is ready and sends the initial page view at that point. Client-side route changes continue to send page views, with duplicate suppression. This avoids depending on a race between React effects and the asynchronous analytics script.

## Crawlability findings and limits

The inspected `/site-map`, `/categories/travel-gear`, and `/products/anker-737-power-bank` URLs were reported by Search Console as unknown to Google and never crawled at the time of the audit. That verdict does not establish a robots block or a server error. The sitemap itself was processed without reported errors, and the routes have canonical metadata and server-rendered route components in the repository.

Google controls crawl scheduling and indexing. A code change cannot force indexing, and this project has no supported Search Console request-indexing action. After deployment, monitor URL Inspection for crawl dates, canonical selection, and fetch state rather than treating sitemap acceptance as proof of indexing.

## Manual post-merge verification

1. In GA4 Realtime or DebugView, click a GearGeekz Amazon CTA and confirm an `affiliate_click` event with `merchant`, `product_id`, `link_placement`, `link_url`, `page_path`, and UTM parameters where present.
2. In the GearGeekz admin affiliate analytics, confirm the matching first-party click is recorded.
3. Test a normal product ASIN and a placeholder-ASIN Amazon search fallback; verify both destinations remain Amazon URLs and the affiliate tag is retained.
4. Recheck the sitemap in Search Console and inspect the priority product/category URLs after Google next crawls them.
5. Validate the rendered canonical URL and server HTML for one product, one category, one buying guide, and one blog article.

## Not changed

- No product prices, ratings, stock status, or review counts were invented.
- No Amazon destinations or affiliate tags were changed.
- No site logo, domain, or Cloudflare secret was changed.
- This PR contains validation/build workflow changes only; it does not deploy.
