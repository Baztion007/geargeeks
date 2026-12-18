# Milestone 6 — Content Trust Audit

Audit date: 18 December 2026  
Production hostname: https://geargeekz.ridgepix.workers.dev

## Purpose

Improve the accuracy and credibility of existing content before increasing publishing volume or promoting articles through Pinterest. This is an editorial review of the repository, not a claim that every product specification has been independently re-verified.

## Changes in this pull request

- Replaced unsupported first-person product testing, personal-use, and travel-experience claims in the existing buying-guide copy with clear desk-research descriptions.
- Removed unsupported claims that noise-cancelling headphones have been shown to reduce travel stress or improve sleep.
- Removed unsubstantiated superlative language from selected guide descriptions and decision copy.
- Suppressed unverified catalogue star ratings and numerical score breakdowns; removed rating-based product sorting.
- Replaced unsupported “Best Sellers” and “Trending” labels with editorial selection and update-date language because verified sales and engagement data are not available.
- Reworded identified first-person product-use and hands-on testing claims in catalogue copy.
- Changed three year-specific guide titles to more durable, evergreen titles.
- Added a visible research-method note to buying guides.
- Added the Amazon Associate statement to the full affiliate disclosure and placed a disclosure immediately before the buying-guide multi-retailer CTA links.
- Updated the Privacy Policy to identify the current Workers.dev production address and use the on-site contact form rather than an email address at a domain that has not been acquired.
- Updated the Privacy Policy revision date to reflect this content change.

## Remaining editorial review queue

These items should be checked before the affected pages are actively promoted:

1. **Product specifications and compatibility:** validate every capacity, output, weight, dimension, battery, warranty, and compatibility statement against current manufacturer documentation. Pay particular attention to portable batteries and airline rules.
2. **Subjective comparisons:** replace any unsupported numerical scores, rankings, or absolute statements with transparent criteria and source-backed comparisons.
3. **Health and ergonomics content:** verify claims in the fitness recovery and home-office articles against reputable primary or clinical sources; avoid medical promises.
4. **Article dates:** confirm original publication dates and only change modified dates when substantive editorial changes are made.
5. **Images and rights:** verify that product and editorial images are licensed or otherwise authorized for use, including Pinterest distribution.
6. **Affiliate destinations:** test every retailer link, confirm the correct destination/product, and confirm the affiliate relationship and tracking configuration.
7. **Contact and data handling:** test the contact and newsletter forms in production and ensure the Privacy Policy accurately describes the deployed storage, analytics, and third-party services.
8. **Author transparency:** individual author records are currently unpublished because contributor identities and biographies are not verified. Keep them unpublished until real contributors are confirmed.

## Pinterest candidates — provisional, not keyword-validated

The first content candidates are:

| Article | Why it is a candidate | Editorial work required before promotion |
|---|---|---|
| How to Build the Perfect Home Office Setup | Evergreen problem-solving topic with multiple visual angles | Source-check ergonomic and health statements; add clear setup criteria |
| Wireless Earbuds vs Headphones: What's Right for You? | Clear comparison intent and strong visual split-screen concept | Validate model-specific comparisons and avoid unsubstantiated performance rankings |
| The Ultimate Travel Tech Packing List for 2026 | Strong checklist/packing visual format | Confirm current device availability/specifications and update the year-specific framing |

These are creative candidates only. Search demand, Pinterest trend data, and actual engagement have not yet been validated. Do not describe them as proven high-traffic topics.

## Acceptance checks

- [ ] ESLint passes.
- [ ] TypeScript check passes.
- [ ] Cloudflare build passes.
- [ ] Preview pages render and affiliate disclosures are visible before outbound affiliate CTAs.
- [ ] Privacy Policy contact links/wording match the current deployed contact workflow.
- [ ] Confirm no product prices were added to the site.
- [ ] User reviews and merges the pull request before production deployment.
