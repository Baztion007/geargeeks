# Milestone 79 — Rendered SEO and crawl-readiness verification

## Why this exists

Search Console URL Inspection for the current Workers property showed a mixture of URLs unknown to Google and URLs discovered through the sitemap but not yet crawled. The previous internal-discovery graph was a modeled relationship graph, not a crawl of the HTML actually served to search engines. This milestone adds a production-build runtime audit so future changes cannot silently publish an inconsistent sitemap or break rendered discovery signals.

## What is checked

- Run the built Cloudflare Worker locally in PR CI; no production deployment or Cloudflare credentials are used.
- Fetch the rendered sitemap and every static catalogue/editorial route plus any sitemap-only route.
- Verify HTTP 200 HTML responses, self-canonical URLs, title and meta description, one H1, robots directives, and valid JSON-LD where present.
- Ensure the rendered robots directive agrees with the shared search-indexability policy.
- Ensure every eligible static route is in the sitemap and excluded static routes are not.
- Build a link graph from actual rendered anchor tags and fail when a sitemap URL cannot be reached from the homepage through those links.
- Detect duplicate titles among indexable rendered pages.
- Keep dynamic database-backed sitemap entries in scope by crawling every URL the runtime sitemap actually emits.

## Limits and interpretation

- A successful local crawl verifies the built application's output; it does not prove Google has crawled or indexed the live site.
- Search Console inspection remains authoritative for Google's observed indexing state.
- This audit does not call Google's indexing API, request indexing, or claim that technical correctness guarantees inclusion.
- The current workers.dev canonical origin remains unchanged until the permanent domain is acquired and deliberately configured.
- PR CI is validation-only. Production deployment remains the separate post-merge workflow.
