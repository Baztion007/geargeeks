# Milestone 54: Effective Amazon destination review queue

## Problem

The admin dashboard previously counted every Amazon product with a missing or placeholder ASIN as unresolved. That over-counted products whose effective CTA was already safe because GearGeekz had supplied a title-specific verified ASIN or an Amazon Associates short link. The dashboard also showed only a count, while the product table did not identify which records needed destination research.

## Changes

- Add one shared `needsAmazonDestinationReview` helper that evaluates the effective outbound CTA using the same URL builder used by product links.
- Count only products whose effective destination is still a tagged Amazon search fallback. Valid ASINs, the verified LifeStraw title mapping, the supplied Peak Design short link, and the supplied Anker Laptop Power Bank short link are treated as resolved.
- Add a dedicated “Needs Amazon destination review” filter to the admin Products table.
- Mark unresolved rows with a visible “Needs destination review” label.
- Keep the dashboard's catalogue warning count aligned with the effective outbound destination rather than raw ASIN shape.
- Add regression coverage for the expected 14 unresolved catalogue entries and the known resolved exceptions.

## Data-integrity policy

No ASIN is inferred from a similar product, model family, or search snippet. A replacement identifier must be verified against the exact product and variant before it is saved. Until then, the existing tagged Amazon search fallback remains in place; no broken `/dp/` destination is generated.

## Validation

The existing PR-only workflow runs `bun test src/lib/affiliate-url.test.ts`, editorial content validation, ESLint, TypeScript, and the Cloudflare OpenNext build. This change does not deploy. Merge remains under the repository owner's control.
