# Milestone 45: persistent campaign attribution

## Summary

Preserve campaign attribution for the current browser tab when a visitor lands on a tagged GearGeekz URL and navigates to another page before clicking an affiliate link.

## Behaviour

- Captures the five supported UTM fields on the first tagged landing page.
- Stores only those campaign fields in session storage for the current tab.
- Reuses the stored values for later affiliate clicks when the current URL has no UTM parameters.
- A new non-empty UTM value on a later URL overrides that field while other stored fields remain available.
- Limits each field to 120 characters and ignores malformed or unavailable browser storage.

## Privacy and reliability

No email, name, IP address, user agent, full referrer, or persistent cross-session identifier is stored. Attribution is tab-scoped and ends with the browser session. Storage is best-effort; affiliate navigation and click tracking continue if storage is unavailable. The existing endpoint remains best-effort and does not delay outbound links.

## Interpretation

This improves attribution continuity; it does not prove a sale, order, commission, or conversion. UTM values are visitor-provided campaign labels and should be treated as reporting metadata, not verified traffic-source identity.
