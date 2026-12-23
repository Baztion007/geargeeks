# Milestone 40: server-rendered blog archive

## Summary
- Load blog archive records in the server route before rendering the archive view.
- Pass the initial records into the client view so article titles, excerpts, categories, and links are present in the first server-rendered response.
- Prefer the hydrated client store once it has records, preserving existing interactive filtering and search.
- Fall back to the statically authored blog catalogue if the database is empty or unavailable.

## Why
The blog index is a primary editorial discovery page. Previously, its client view depended entirely on the client-side data store, so database-managed posts could appear only after hydration. Supplying initial server data reduces that gap and makes the archive more consistently available to crawlers and visitors.

## Guardrails
- No article copy, slugs, publication dates, affiliate links, disclosure text, product prices, ratings, or logo changes.
- No database schema or migration changes.
- Existing client-side search and category filtering remain in place.
- Server data loading uses the existing auto-seed and database layers; static content remains the fallback.
