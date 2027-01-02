# Milestone 61 — Analytics integrity and conversion observability

## Scope
This release hardens the first-party affiliate-click and campaign-pageview telemetry pipeline end to end. It improves request validation, event idempotency, path and attribution normalization, campaign aggregation, and query performance without changing affiliate destinations or collecting additional personal information.

## Ingestion and security
- Requires a verifiable matching same-origin browser Origin, JSON content type and bounded request bodies.
- Validates merchant, product identifier, UUID event ID, page path and campaign landing path.
- Rejects encoded path separators, malformed escapes, dot-segment traversal, control characters, query strings and fragment-bearing page paths.
- Rejects malformed supplied event IDs instead of silently replacing them, preserving client-side idempotency semantics.
- Returns 400/403/413 for malformed or disallowed requests and 503 for persistence failures; responses are non-cacheable.
- Keeps the telemetry endpoints public only for same-origin browser requests and leaves reporting endpoints behind the existing admin-session guard.

## Attribution and reporting
- Normalizes UTM values consistently using Unicode compatibility normalization and control-character removal.
- Canonicalizes campaign pageviews to exact campaign landing paths.
- Corrects campaign funnel aggregation to sum repeated visit and click rows rather than overwrite them.
- Adds composite attribution/time indexes to support campaign and landing-page reporting.

## Scope boundaries
- This reports first-party outbound affiliate clicks and campaign pageviews, not Amazon orders, sales or commissions.
- It does not modify product affiliate URLs, affiliate tags or retailer routing.
- PR CI remains validation-only. Production deployment remains the existing post-merge workflow.

## Validation
Regression coverage includes malformed and encoded paths, invalid identifiers, same-origin policy, attribution normalization, duplicate funnel aggregation and bounded reporting windows.
