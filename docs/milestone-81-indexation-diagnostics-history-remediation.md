# Milestone 81 — Indexation diagnosis, policy alignment and recovery history

## Purpose

Turn the existing Search Console inspection queue into an operational diagnosis system. The previous queue showed Google's status and generic actions; this release explains whether the page is intentionally excluded by GearGeekz policy, blocked by a site-controlled directive, affected by a canonical/fetch problem, or waiting on Google's discovery/quality decision.

## Included

- Cross-references every modeled URL with the current search-indexability report. Pages intentionally excluded from the sitemap are labelled as such and deprioritized instead of being treated as broken indexing candidates.
- Adds root-cause diagnoses for robots.txt blocks, noindex directives, soft 404s, fetch failures, canonical conflicts, crawled-not-indexed, discovered-not-indexed and unknown URLs.
- Replaces generic recommendations with targeted remediation steps and a flag indicating whether reinspection is appropriate.
- Adds append-only Search Console inspection history with a bounded 12-snapshot retention per URL, while preserving the existing latest-snapshot table for compatibility.
- Tracks indexed recovery, deterioration and other status changes across imports.
- Extends the admin recovery dashboard with policy eligibility, diagnosis severity, reasons for intentional exclusion, snapshot counts and status transitions.
- Adds deterministic regression coverage and PR-only CI validation.
- Stabilizes the rendered SEO crawl used by CI: it warms the Worker before crawling and serializes requests to avoid SQLite write contention while the local test database is auto-seeded.

## Data and safety boundaries

- Inspection snapshots are imported from genuine Google Search Console URL Inspection results; this application still does not hold Search Console OAuth credentials or fetch Google inspection results itself.
- Only normalized same-origin URLs are persisted.
- Existing latest inspection records remain readable; history is additive.
- The retention limit is 12 snapshots per URL; the latest snapshot remains in the existing table.
- No page content, canonical tags, robots directives, sitemap eligibility rules, affiliate links, prices or branding are changed.
- The system does not request indexing automatically and does not promise Google indexing.
- A page excluded by the site's indexability policy must be improved and made eligible before it is considered for indexing. An intentional noindex is not an indexing bug.

## Validation

- `bun test src/lib/indexation-diagnostics.test.ts`
- `bun test src/lib/indexation-recovery.test.ts`
- Full editorial validation, regression suite, lint, TypeScript and Cloudflare build in PR CI.
- PR CI remains validation-only; production deployment remains the separate post-merge workflow.
