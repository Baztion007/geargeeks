# Milestone 8 — Security hardening

## Scope

This milestone hardens the GearGeekz API and admin session layer without changing public site design, content, routing, affiliate disclosure, Pinterest verification, or database records.

## Required Cloudflare secrets before deploying

Set these as **Worker Secrets** for the production `geargeekz` Worker:

- `ADMIN_PASSWORD`: a new, unique password with at least 12 characters (20+ recommended). Do not reuse the old built-in fallback password.
- `ADMIN_SESSION_SECRET`: a randomly generated value of at least 32 characters.

Generate a session secret locally with:

```bash
openssl rand -base64 48
```

Copy the output directly into the Cloudflare secret field. Do not commit it, put it in a GitHub issue/PR, or share it in chat.

The application now fails closed for admin login if either secret is missing or below the minimum length. Admin sessions issued before the AES-GCM session-token update will no longer validate; sign in again after deployment.

The existing `DATABASE_URL` and `DATABASE_AUTH_TOKEN` settings are not changed by this milestone.

## Changes

- Added a shared server-side admin-session guard using the existing HttpOnly `gs_admin_token` cookie or an Authorization Bearer token. Session tokens are not accepted in query strings.
- Protected product create/update/delete, product auto-fetch, bulk import and re-fetch, affiliate configuration updates/seeding, manual database seeding, detailed diagnostics, audit logs and admin security status.
- Kept public product reads, affiliate click tracking/redirects, contact/newsletter/price-alert and other visitor-facing operations public where appropriate.
- Removed the built-in default admin password and default session secret. Admin login now fails closed unless secure Cloudflare secrets are configured.
- Changed encrypted admin session tokens from AES-CBC to authenticated AES-GCM. Existing sessions must sign in again after deployment.
- Removed the misleading runtime-only password change behavior. The admin password must be changed through the durable Cloudflare `ADMIN_PASSWORD` secret and deployed.
- Removed destructive `DROP TABLE` behavior and automatic table resets from the seed endpoint. Schema migrations add missing columns in place and preserve existing rows.
- Protected the seed endpoint, including its diagnostic GET method.
- Restricted detailed deployment diagnostics and admin audit/security endpoints to authenticated sessions.
- Sanitized public health/database status and product API error responses so they do not expose database host fragments, raw connection errors or runtime configuration.
- Updated admin IP identification to prefer Cloudflare's `CF-Connecting-IP` header for login lockout tracking.

## Operational notes and limitations

- The current login-attempt map and audit log are in-memory and isolate-local on Cloudflare Workers. They provide basic per-isolate throttling/auditing, not globally shared rate limiting or durable audit storage. A future improvement should use Cloudflare Rate Limiting/KV/Durable Objects or another shared store.
- The application still uses its existing admin login flow and local browser token storage for compatibility. Protect the admin UI from XSS and keep dependencies patched.
- Public contact/newsletter/review/price-alert routes remain public by design; they should receive dedicated abuse controls and validation in a separate task if needed.
- No live credentials are included in this repository.

## Manual verification after merge/deploy

1. Confirm `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` are configured as Cloudflare Worker Secrets before deployment.
2. Confirm the admin login works with the new password and a fresh session.
3. Confirm unauthenticated requests to protected routes return HTTP 401:
   - `POST /api/products`
   - `PATCH /api/products`
   - `DELETE /api/products`
   - `POST /api/products/auto-fetch`
   - `POST /api/products/bulk-import`
   - `POST /api/products/refetch`
   - `POST /api/seed`
   - `GET /api/debug`
   - `GET /api/admin/audit-log`
4. Confirm authenticated admin workflows still function.
5. Confirm public product pages, product catalogue, affiliate redirects and click tracking still work.
6. Confirm `/api/seed?reset=true` no longer drops or recreates tables; the reset parameter is ignored and the endpoint requires admin authentication.
7. Confirm no production deployment is triggered until the PR is merged to `main`.
