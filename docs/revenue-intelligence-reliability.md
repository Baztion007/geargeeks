# Revenue intelligence reliability

## Scope

This release improves the reliability and overhead of GearGeekz first-party affiliate and campaign analytics without changing outbound retailer destinations or the public page experience.

## Changes

- Centralize the AffiliateClickEvent and CampaignPageViewEvent schema setup in one shared helper.
- Cache schema initialization as a single promise per Worker isolate so concurrent requests share initialization and normal subsequent clicks/page views do not repeat table inspection, column checks, and index DDL.
- Retry initialization after a failed attempt instead of retaining a rejected promise.
- Keep the existing additive compatibility path for older AffiliateClickEvent tables by checking for the three attribution columns and adding only missing columns.
- Use the same initializer from affiliate click collection, campaign landing-page view collection, and the protected admin analytics endpoint.
- Rename the admin catalogue metric from “Verified Reviews” to “Research-based product profiles” to avoid suggesting independent customer-review verification. Product-page wording remains research-based.

## Measurement boundaries

- Affiliate events represent outbound clicks, not Amazon orders, commissions, or revenue.
- Campaign landing-page events represent recorded page loads, not unique visitors.
- Click-to-visit ratios are directional because the events are not deduplicated by person or session.
- Tracking remains best-effort and must never block a shopper's retailer navigation.
- Schema initialization is cached per Worker isolate; a new isolate performs a safe schema check once on its first analytics request.

## Verification

- Run the validation-only PR workflow and Cloudflare OpenNext build.
- After merge/deploy, generate a campaign landing-page view and an affiliate click; confirm both appear in the admin analytics panel.
- Confirm the panel remains admin-session protected and that outbound retailer links still navigate immediately.
