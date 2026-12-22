# Milestone 26 — API access hardening

## Purpose

Ensure content-management and subscriber-data endpoints consistently use the server-side admin session before reading or changing protected records.

## Protected routes

The following write operations now require `requireAdminSession`:

- `/api/blog`: POST, PATCH, DELETE
- `/api/brands`: POST, PATCH, DELETE
- `/api/categories`: POST, PATCH, DELETE

Additional protections:

- `/api/contact`: GET, PATCH, DELETE use the shared admin-session guard. The legacy GET query-string token path has been removed; session tokens must not be sent in URLs.
- `/api/price-alert`: GET requires an admin session because it returns subscriber alert records associated with email addresses. Public POST subscription remains available.

## Public actions retained

Public visitor features remain public where they need to be:

- Contact form POST
- Newsletter signup POST
- Price alert signup POST
- Review submission POST
- Review helpfulness PATCH

Product create/update/delete and product import/refetch operations already used the shared admin-session guard and remain protected.

## Security properties

- The shared guard accepts the HttpOnly admin session cookie or an Authorization Bearer token for trusted API clients.
- URL query-string session tokens are not accepted.
- Unauthorized requests return HTTP 401 before protected database operations.
- No credentials, tokens, or secrets are added to source control.

## Verification checklist

For each protected route, verify an unauthenticated request returns HTTP 401 and does not mutate or return protected records. Verify an authenticated admin session can still use the admin UI workflows. Public signup and submission endpoints should continue to work as designed.

This change does not replace a broader penetration test, edge-level rate limiting, or a review of all third-party integrations.
