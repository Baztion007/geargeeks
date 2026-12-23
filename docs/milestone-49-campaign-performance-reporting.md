# Milestone 49 — Campaign landing page performance reporting

## What changed

- Extend the authenticated affiliate analytics endpoint with a breakdown of outbound affiliate clicks grouped by campaign landing page, UTM source, medium and campaign.
- Add a dedicated campaign landing page performance section to the admin dashboard.
- Add a composite index for campaign landing page and event date to support the reporting query.
- Keep existing click totals, merchant/product/page reports, placement reporting, UTM campaign reporting and recent-click history intact.

## How to read the report

The report counts successfully stored outbound affiliate click events where the originating page path begins with `/campaigns/`. It groups results by landing page and available UTM source/medium/campaign values. It does not count landing-page visits, Amazon orders, sales, commissions or conversion rate.

A campaign may have visits but no row here until a visitor follows a tracked affiliate link from that page and the tracking request is successfully stored.

## Privacy and compatibility

- No IP address, user agent, email address or full referrer is added.
- No new tracking cookies or browser storage are introduced.
- Existing event rows and schema remain compatible; the index is additive.
- Admin analytics remain protected by the existing admin-session guard.
- The report uses the currently selected 7/30/90-day date range.
