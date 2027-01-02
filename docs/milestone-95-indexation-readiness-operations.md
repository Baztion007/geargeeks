# Milestone 95 — Evidence-led indexation readiness operations

## Purpose

Extend the existing Google indexation recovery queue with page-level quality and internal-discovery evidence. Google inspection state remains the source of truth for whether Google reports a URL indexed; the new readiness layer explains what GearGeekz can improve before asking Google to revisit it.

## Included

- Combine the existing SEO quality report with the current indexation queue by canonical route path.
- Show quality score, usable word count, quality band and the page-specific quality findings alongside Google inspection status.
- Produce targeted actions for thin content, duplicate metadata, missing affiliate destinations, stale evidence/dates, deep pages and weak internal discovery.
- Keep intentional sitemap exclusions separate from weak or unscored pages.
- Do not interpret a site quality score as a Google ranking factor or an indexing guarantee.
- Add regression tests for exact path mapping, excluded/unscored separation and remediation recommendations.

## Operational boundaries

- Google status remains based only on genuine Search Console inspection imports.
- This does not add OAuth credentials, scrape Search Console or automatically request indexing.
- It does not change canonical tags, robots directives, sitemap membership, product facts, affiliate destinations, prices or editorial claims.
- Content recommendations require source verification; dates must not be refreshed without a material content update.
- The admin endpoint remains protected and private/no-store.

## Validation

Run the new readiness tests with the existing indexation recovery, SEO quality, discovery graph, rendered SEO, lint, TypeScript and Cloudflare build checks. PR CI remains validation-only; deployment stays in the separate post-merge workflow.
