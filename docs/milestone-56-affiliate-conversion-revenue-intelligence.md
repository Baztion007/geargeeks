# Affiliate conversion and revenue intelligence

## Purpose
Improve the reliability and usefulness of GearGeekz first-party affiliate analytics. The site records outbound clicks, not Amazon orders, revenue, or commissions; those require merchant reporting and are not inferred here.

## Event integrity
- Browser-generated UUID event IDs are used as primary event keys for affiliate clicks and campaign page views.
- The original campaign landing page is retained with session attribution so later product-page clicks can still be credited to the campaign that introduced the visit.
- Inserts use conflict-ignore behavior so a retried event with the same ID is not counted twice.
- Tracking endpoints validate same-origin browser requests when Origin is present, reject cross-site Fetch Metadata, cap request bodies, and normalize page paths and campaign values.
- Older clients without event IDs remain compatible through server-generated IDs.
- No visitor IP, email, account identifier, or other direct personal identifier is added to analytics records.
- Analytics remains best-effort and never blocks a retailer link.

## Reporting
- Admin analytics compares the selected period with the immediately preceding period of equal length.
- Daily outbound click totals provide a trend view.
- Campaign funnel rows combine landing-page views and attributed outbound clicks by landing page and UTM source, medium, and campaign.
- Click-through ratio is an aggregate directional ratio, not a unique-user conversion rate.
- Existing merchant, product, page, CTA placement, campaign, and recent-click breakdowns remain available.

## Compatibility and limitations
- Existing analytics tables are reused without destructive schema changes.
- Existing clients without event IDs continue to be accepted.
- Existing GA4 affiliate_click event parameters are unchanged.
- First-party click records do not confirm completed purchases or commissions.
- Pull-request CI remains validation-only; production deployment remains tied to the main branch workflow.
