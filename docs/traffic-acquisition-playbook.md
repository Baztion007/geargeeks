# GearGeekz — Traffic Acquisition & Measurement Playbook

## Current production identity

- Canonical site: https://geargeekz.ridgepix.workers.dev
- Hosting: Cloudflare Workers
- Keep this hostname canonical until the custom domain is actually purchased, connected, and verified. The root layout emits an explicit absolute canonical URL, and Wrangler's `NEXT_PUBLIC_SITE_URL` defaults match this production hostname.
- Do not publish a sitemap or canonical URL on a domain that is not controlled by GearGeekz.

## 1. Measurement setup

### Cloudflare Web Analytics (optional)

The application now supports the Cloudflare Web Analytics beacon. It is deliberately disabled until a token is configured.

1. In the Cloudflare dashboard, open Web Analytics and add the production site.
2. Copy the site's beacon token.
3. Add `NEXT_PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN` to the build environment used by the Cloudflare deployment workflow.
4. Trigger a new deployment.
5. Visit the site and confirm page views appear in the Cloudflare Web Analytics dashboard.

The token is a public site identifier, not a secret credential. Never put database credentials, API tokens, or admin secrets in a `NEXT_PUBLIC_*` variable.

### Google Search Console

1. Add the current production URL-prefix property: `https://geargeekz.ridgepix.workers.dev`.
2. Verify ownership using one of Google's offered methods. The supplied HTML-tag verification value is included as a public fallback in the site's metadata. It can also be overridden with `GOOGLE_SITE_VERIFICATION` in the Cloudflare build environment.
3. Deploy, then complete verification in Search Console.
4. Submit `https://geargeekz.ridgepix.workers.dev/sitemap.xml`.
5. Inspect the homepage, one category, one product, one guide, and one blog URL. Review indexing status and any page experience or enhancement reports.

The app emits Google's verification metadata only when `GOOGLE_SITE_VERIFICATION` is configured. Do not commit the verification value if you prefer to keep it in deployment configuration.

## 2. Weekly measurement routine

Record these Search Console metrics weekly, using the same date range and comparing the previous period:

- Total clicks and impressions
- Average click-through rate (CTR)
- Average position
- Queries gaining impressions
- Pages gaining or losing clicks
- Indexed pages and indexing exclusions

Use Cloudflare Web Analytics for site visits, top pages, referrers, and broad traffic trends. Treat Search Console as the source for Google Search performance; these tools measure different things.

## 3. Content acquisition priorities

Build topic clusters around the site's actual catalogue and editorial capability. Start with a small number of useful, internally linked pages rather than publishing many thin pages.

Priority clusters to validate against the live product catalogue:

1. **Home and office:** workspace setup, monitor accessories, ergonomic buying considerations.
2. **Audio and technology:** earbuds versus headphones, noise cancellation, charging and connectivity.
3. **Travel gear:** carry-on selection, packing systems, adapters and portable power.
4. **Fitness and recovery:** practical equipment comparisons and buyer considerations, only where products and reliable sources support the advice.

For each cluster:
- One main buying guide that explains how to choose.
- Two or three supporting comparison or problem-solving articles.
- Relevant product/category pages linked contextually from the guide.
- Links back to the main guide from supporting articles.

Before expanding a cluster, check Search Console query data and validate demand with keyword research. Do not assume a topic is valuable solely because it has high estimated search volume.

## 4. Editorial and trust rules

- Clearly distinguish desk research from hands-on testing.
- Do not claim that GearGeekz physically tested products unless that testing actually occurred.
- Do not publish invented reviewer identities, testimonials, ratings, review counts, prices, or stock status as verified facts.
- Cite primary manufacturer documentation for specifications and independent sources for claims that need outside validation.
- Explain who a product may suit and who should consider alternatives.
- Refresh pages when facts change; only publish a modified date when the content was genuinely updated.
- Put the Amazon Associate disclosure immediately before the first affiliate link on every page containing affiliate links.

## 5. Distribution and campaign tagging

When sharing an article in a newsletter or social post, use consistent UTM tags. Example:

`?utm_source=pinterest&utm_medium=social&utm_campaign=home_office_setup`

Use lowercase values and keep the same campaign name across posts belonging to the same campaign. Never add UTM parameters to canonical URLs or sitemap entries.

## 6. 30-day launch sequence

- **Week 1:** verify Search Console; submit sitemap; configure Cloudflare Web Analytics; check canonical URLs and indexing.
- **Week 2:** audit the existing guides and blog posts for accuracy, search intent, internal links, and unsupported testing claims.
- **Week 3:** improve the strongest existing guide and publish one supporting comparison article based on catalogue coverage and validated search demand.
- **Week 4:** distribute the new content through selected social channels; review Search Console queries and top pages; choose the next content update based on evidence.

## 7. Domain acquisition is a separate migration

When `geargeekz.com` is purchased and connected:
- Verify control of the new domain in Search Console.
- Update the site's canonical base URL, metadata, sitemap, and robots sitemap reference in one coordinated release.
- Redirect each old URL to its matching new URL with a permanent redirect.
- Keep the old Workers.dev hostname available for redirects; do not simply remove it.
- Submit the new sitemap and monitor both properties during the migration.

Do not change the canonical domain before the new domain is controlled and serving the production site.
