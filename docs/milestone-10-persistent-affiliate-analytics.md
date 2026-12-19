# Milestone 10: Persistent affiliate click analytics

## What changed
- Affiliate CTA components send a best-effort, non-blocking click event to a same-origin endpoint.
- Events are stored in Turso in `AffiliateClickEvent`, not a Worker isolate's memory.
- Events record merchant, product identifier, page path, UTM source/medium/campaign and timestamp. They do not store IP addresses, full referrer URLs, user agents, email addresses or other direct identifiers.
- Admin-only analytics endpoint returns 30-day totals, merchant totals, top products, top pages and recent events.
- The analytics endpoint uses the existing admin session guard.

## Deployment and verification
1. Merge this PR after CI passes; GitHub Actions deploys from main.
2. Open a product page and click an affiliate CTA. The destination should open as before; tracking must not delay navigation.
3. Sign in to the admin session and request `/api/admin/affiliate-analytics`.
4. Confirm the event appears in the totals/recent events. Repeat from a second product/page to verify aggregation.
5. Confirm the endpoint returns 401/403 without an admin session.

The event table is created lazily by the tracking endpoint using `CREATE TABLE IF NOT EXISTS`; no destructive migration or existing table modification is performed.

## Limitations
- This measures outbound clicks, not Amazon purchases or commissions. Sales attribution still comes from the affiliate network's reporting.
- Browser privacy settings, blockers, network failures and navigation timing can prevent an event from being recorded. The click destination remains the priority.
- UTM values are campaign labels, not user identifiers. Keep retention and access limited to business analytics.
