# Milestone 51 — Campaign landing-page visit and click funnel

## What changed

- Record privacy-conscious page-view events for campaign landing pages.
- Capture the landing-page path and UTM source, medium, campaign, term and creative content.
- Add an authenticated analytics report grouping campaign visits by page and attribution.
- Show recorded visits alongside outbound affiliate clicks and an indicative click-through ratio.
- Keep existing affiliate click tracking and its event history intact.

## Privacy

The event stores no IP address, user-agent, cookie, session ID, full referrer, email or other direct identifier. It records only the campaign landing-page path, UTM values, timestamp and a random event ID. Page-view tracking is best-effort and does not block page rendering.

## Measurement

A campaign visit is a recorded request from a browser rendering a campaign landing page. Browser privacy settings, blockers, network errors, JavaScript restrictions and bot traffic can affect the count. Outbound clicks remain separate events. The ratio shown is outbound affiliate clicks divided by recorded campaign page views; it is a directional indicator, not a unique-visitor conversion rate. It does not represent Amazon orders, sales or commissions.

## Compatibility

The new table is created additively at runtime. Existing AffiliateClickEvent rows are not modified or deleted. Campaign visit reporting uses the same admin authentication and 7/30/90-day date ranges as affiliate click analytics.
