# Milestone 78 — API request boundary and privacy integrity

## Delivered

- Centralized JSON mutation parsing with strict application/json media-type enforcement.
- Rejects cross-site Fetch Metadata and mismatched Origin headers when supplied.
- Enforces declared and actual request-body byte limits before JSON parsing.
- Rejects malformed JSON and non-object payloads with consistent, non-sensitive responses.
- Applied bounded parsing to contact, newsletter, review, price-alert, Gear Finder and authenticated product create/update/delete routes.
- Tightened email, product slug, optional review text and target-price validation.
- Caps public review retrieval at 100 rows and applies short public caching.
- Clamps admin contact-message list limits to 1–100 instead of passing arbitrary values to the database.
- Stops collecting raw client IP addresses in new contact-message records. Existing stored values are not altered; the rate limiter retains only keyed HMAC-derived identities in its own table.
- Added regression coverage and PR-only CI execution.

## Safeguards

- Browser Origin is validated when present; non-browser requests without Origin remain supported.
- Admin product routes still require the existing HttpOnly admin session.
- Product content and existing records are not bulk-modified.
- No email-verification, review approval or unsubscribe workflow is claimed.
- Existing public GET/POST response contracts are retained except for invalid or oversized requests.
- CI remains validation-only; production deployment occurs only after merge.
