# Milestone 39: server-rendered database content

## Goal

Avoid relying solely on client-side store hydration to display database-managed detail pages. The route now passes its already-fetched record into the client view as an initial content fallback.

## Changes

- Product, category, brand, and blog detail routes pass their database-resolved record to the corresponding view.
- Detail views prefer the current live Zustand-store record when available and otherwise render the server-provided initial record.
- Existing static catalogue data remains the fallback for database failures and known built-in slugs.
- Unknown slugs continue to use Next.js not-found handling.
- Each detail route reuses its record lookup rather than issuing a second identical lookup during the page render.

## Expected benefit

A database-created detail page can render its main record immediately from the server response instead of showing a temporary client-side not-found state while the browser fetches the API. Metadata and visible page content are now based on the same database record.

This does not guarantee search indexing or ranking. Google must still crawl and process the resulting page.

## Scope and safeguards

- No database schema changes or migrations.
- No changes to affiliate links, disclosure placement, prices, ratings, product claims, or editorial content.
- No logo, brand styling, domain, secret, or deployment configuration changes.
- Existing client-side API hydration remains in place so the rest of the catalogue and related content can load normally.
