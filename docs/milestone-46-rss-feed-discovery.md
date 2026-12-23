# Milestone 46 — RSS feed discovery and distribution

## Changes

- Correct the footer RSS icon destination to the implemented `/feed.xml` route (the previous link pointed to `/rss.xml`).
- Add RSS alternate-feed metadata to the root document so browsers, feed readers, and crawlers can discover the feed without relying on the footer icon.
- Centralize the feed path and canonical Workers.dev URL in `src/lib/site-feeds.ts` so the footer and metadata use the same source of truth.
- Add a small regression test for the canonical path/URL and include it in pull-request CI.

## Distribution workflow

Use `https://geargeekz.ridgepix.workers.dev/feed.xml` when submitting GearGeekz to RSS readers or editorial aggregators. The feed contains the latest available editorial articles; it does not automatically distribute posts to social platforms. Share article URLs with campaign-specific UTM parameters when promoting them, and review affiliate click reports separately from traffic or sales.

## Guardrails

- No changes to article content, publication dates, affiliate destinations, disclosure language, product claims, or site branding.
- No visitor identifiers or additional tracking are introduced.
- Pull-request CI remains validation-only and does not deploy.
