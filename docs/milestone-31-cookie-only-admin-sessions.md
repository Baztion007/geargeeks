# Milestone 31: cookie-only admin sessions

## What changed

- Admin login returns only a success result to the browser and stores the session exclusively in the `HttpOnly`, `Secure` (in production), `SameSite=Strict` cookie.
- The browser no longer writes admin session credentials to localStorage or exposes them in application state.
- Session validation and logout use the cookie; request bodies no longer carry session tokens.
- Admin API authorization accepts the session cookie only. Bearer-token and query-string session credentials are no longer accepted.
- Admin analytics, audit-log, contact-message, and password-change UI requests rely on same-origin cookie handling.
- The idle timeout now removes the exact event listeners it registered.

## Security rationale

A browser-readable token can be exposed by client-side script execution and can leak through URLs, browser history, referrer data, logs, or copied links. Keeping the credential in an HttpOnly cookie prevents ordinary client-side JavaScript from reading it and avoids putting it in URLs, request bodies, or authorization headers.

The cookie uses SameSite=Strict and is scoped to the site root. Existing server-side session validation and password checks remain in place.

## Compatibility

- Admins may need to sign in again after deployment because legacy localStorage tokens are no longer used.
- The admin login URL and password configuration are unchanged.
- Public site APIs and public forms are unchanged.
- No database schema, product content, prices, affiliate destinations, disclosures, tracking, logo, or deployment secrets are changed.

## Validation

The pull-request workflow should run content validation, ESLint, TypeScript, and the Cloudflare build. Production deployment remains tied to merges into `main`.
