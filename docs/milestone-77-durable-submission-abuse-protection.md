# Milestone 77 — Durable submission abuse protection

## Why this release

Several public submission endpoints had no rate limit, while the contact form used an in-memory counter. Cloudflare Workers isolate memory is not a shared, durable enforcement boundary: requests routed to different isolates can each receive a fresh counter. Admin login also relied on isolate-local failed-attempt tracking.

## Delivered

- Added a shared Turso/SQLite fixed-window rate limiter using atomic upsert and `RETURNING`.
- Hashes client identities with HMAC-SHA-256 before storing bucket keys; the limiter table does not retain raw IP addresses.
- Uses Cloudflare's `cf-connecting-ip` header first and avoids trusting arbitrary `X-Forwarded-For` chains.
- Applies durable limits to admin login, contact submissions, newsletter subscriptions, public review submissions, review helpful votes, and price-alert creation.
- Returns `429` with `Retry-After` for exhausted limits and `503` when durable request protection cannot be reached (fail closed).
- Periodically removes expired limiter rows.
- Adds regression tests for limit boundaries, retry timing and invalid policy values.
- Adds the new tests to PR-only CI.

## Default limits

| Endpoint | Limit | Window |
| --- | ---: | --- |
| Admin login | 5 | 15 minutes |
| Contact form | 3 | 1 hour |
| Newsletter signup | 5 | 1 hour |
| Review submission | 3 | 24 hours |
| Review helpful vote | 20 | 1 hour |
| Price-alert creation | 5 | 1 hour |

## Safeguards

- The new table is created additively at runtime; existing records and tables are untouched.
- Only a namespace and keyed HMAC-SHA-256 identity are stored in rate-limit keys; the HMAC uses RATE_LIMIT_SECRET, ADMIN_SESSION_SECRET or DATABASE_AUTH_TOKEN.
- This application-level protection complements rather than replaces Cloudflare WAF / platform DDoS controls.
- No email verification, review moderation, or subscription-confirmation flow is claimed.
- No product content, ratings, affiliate URLs, disclosure, canonical URLs, analytics semantics, or branding are changed.
- PR CI remains validation-only; deployment remains the existing post-merge workflow.
