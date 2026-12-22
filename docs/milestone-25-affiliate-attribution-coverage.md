# Milestone 25 — Affiliate attribution coverage

## Goal

Make outbound affiliate click reporting more complete and more useful for campaign decisions, while keeping tracking best-effort and privacy-conscious.

## Changes

- Track the three shared affiliate CTA variants consistently: standard affiliate links, Check Price buttons, and View Latest Deal buttons.
- Capture the full standard UTM set used by campaign links: source, medium, campaign, term, and content.
- Record a controlled CTA placement value so the admin dashboard can distinguish link types.
- Upgrade existing `AffiliateClickEvent` tables in place with additive SQLite columns. Existing click rows remain intact and receive safe defaults for the new fields.
- Make schema upgrades tolerant of concurrent requests attempting the same additive column migration.
- Add a placement index and expose placement and full UTM breakdowns through the authenticated admin analytics endpoint.
- Extend the admin dashboard with click placement reporting, expanded campaign details, and CTA placement in recent click rows.

## Privacy and reliability

- No IP address, email, account identifier, full referrer URL, user-agent, or cross-site tracking identifier is collected.
- UTM values are length-limited before persistence.
- Merchant and CTA placement values are allowlisted.
- Tracking remains best-effort: a failed analytics request must not prevent a visitor from opening the retailer destination.
- Existing analytics remain outbound click counts only. They are not Amazon orders, conversions, commissions, or revenue.

## Validation

The pull-request workflow runs content integrity validation, ESLint, TypeScript, and the Cloudflare Workers build. No deployment is performed by the PR validation workflow.
