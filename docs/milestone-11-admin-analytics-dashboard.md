# Milestone 11: Admin Affiliate Analytics Dashboard

## What changed
- Added a persistent affiliate click analytics panel to the authenticated admin dashboard.
- Supports 7-, 30-, and 90-day reporting windows.
- Displays total outbound clicks, merchants with clicks, top products, top pages, UTM campaign activity, and recent outbound clicks.
- Calls the existing protected analytics endpoint with the admin session in an Authorization bearer header. No session token is placed in the URL.
- Includes loading, refresh, empty, and error states and responsive layouts.

## Measurement notes
- Counts are outbound affiliate link clicks recorded by the GearGeekz tracking endpoint.
- These figures are not Amazon orders, conversion rates, or commission earnings.
- Clicks may be missed when browsers, privacy tools, network conditions, or navigation timing block the tracking request.
- UTM campaign reporting only includes events where a source or campaign value was recorded.

## Verification
- Sign in at the admin route and open the dashboard.
- Switch between 7, 30, and 90 days and refresh the panel.
- Generate a test affiliate click on the public site and confirm it appears after the tracking request has been stored.
- Confirm the panel shows an empty state before any clicks exist and does not expose analytics to unauthenticated visitors.
