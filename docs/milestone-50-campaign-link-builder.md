# Milestone 50 — Campaign link builder and publishing attribution

## What changed

- Add a campaign-link builder to the authenticated admin dashboard.
- Generate canonical GearGeekz campaign URLs for the three published campaign landing pages.
- Add consistent UTM source, medium and campaign tags, plus optional content tags for individual pins or creative variants.
- Normalize tags into URL-safe lowercase values and validate campaign slugs before building links.
- Add focused tests for URL construction, normalization and invalid inputs.

## Publishing convention

Use one consistent campaign name across all creative in the same campaign window. Recommended source values include `pinterest`, `instagram`, `tiktok`, `youtube` and `facebook`. Use `social` as the medium for organic social posts. Set `utm_content` to a unique creative identifier such as `pin-01-travel-checklist` or `video-02-desk-setup`.

Example:

`https://geargeekz.ridgepix.workers.dev/campaigns/travel-tech?utm_source=pinterest&utm_medium=social&utm_campaign=geargeekz-december-launch&utm_content=pin-01-travel-checklist`

Use the generated URL as the destination link in the post or pin. Do not add UTM parameters to Amazon destination URLs; attribution belongs on the GearGeekz landing page.

## Measurement limits

The existing dashboard records outbound affiliate click events and their campaign attribution. A generated link does not itself record a visit. The report will show activity only when a visitor arrives through the tagged landing-page URL, follows a tracked affiliate link, and the tracking request is successfully stored. It does not measure impressions, landing-page visits, orders or commissions.

## Canonical host

The builder intentionally uses the current production Workers.dev hostname. Update the shared site origin only after the permanent GearGeekz domain is purchased, configured and deployed as the canonical host.
