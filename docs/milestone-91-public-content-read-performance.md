# Milestone 91 — Remove database initialization from public content reads

## Problem

A fresh external crawl on 2 January 2027 measured approximately 9.2 seconds for both `/blog` and `/products`, while other sampled hubs responded in tens of milliseconds. Code inspection found that these two public read paths invoked `ensureSeeded()`.

That helper does much more than read content: on a fresh Worker isolate it checks entity counts, creates tables, applies migrations, runs editorial/product evidence backfills, seeds records and performs a legacy product refresh. Running initialization as part of anonymous page rendering creates avoidable latency and couples crawler access to write-side maintenance.

## Changes

- Remove `ensureSeeded()` from the public blog archive read path.
- Remove `ensureSeeded()` from the shared server catalogue snapshot used by product, category and brand routes.
- Keep database reads and curated static fallback records; when database reads fail or are empty, public pages remain available using the existing fallback data.
- Keep database initialization, migrations and explicit seeding in the existing administrative/maintenance path rather than triggering them as a side effect of a public GET.
- Add regression coverage for static fallback and live-record precedence.

## Safety

- No records are deleted, rewritten or migrated by this change.
- No product facts, ratings, prices, affiliate links, canonical URLs or indexability policy are changed.
- The explicit seed/maintenance endpoint remains available for an authorized administrator.
- This targets a measured slow-request cause; confirm the improvement with a post-deployment crawl. It does not claim or guarantee Google indexing.
