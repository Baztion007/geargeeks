# Milestone 47 — Campaign landing pages

## What changed

Added a crawlable `/campaigns` hub and three focused landing pages:

- `/campaigns/travel-tech`
- `/campaigns/home-office`
- `/campaigns/everyday-audio`

Each page groups existing GearGeekz articles, buying guides and relevant category hubs. Pages include unique titles, descriptions, canonical URLs, Open Graph metadata, semantic headings and ordinary internal links. They are generated from a shared typed content source and statically parameterized.

## Distribution destinations

Use the matching campaign landing page as the destination for Pinterest pins and other social posts rather than sending every creative to the homepage. Add campaign-specific UTM parameters to the external destination URL, for example:

- Travel: `?utm_source=pinterest&utm_medium=social&utm_campaign=travel_tech_checklist`
- Home office: `?utm_source=pinterest&utm_medium=social&utm_campaign=home_office_setup`
- Audio: `?utm_source=pinterest&utm_medium=social&utm_campaign=everyday_audio_guide`

The persistent campaign attribution added in Milestone 45 should retain the campaign context as visitors navigate from the landing page to articles and affiliate CTAs. Affiliate clicks are not purchases or commission records.

## Editorial and compliance guardrails

- Landing pages link to existing published content; they do not introduce new product claims, rankings, prices, reviews or testing assertions.
- The pages do not add direct affiliate links, so existing article-level affiliate disclosures remain in place before outbound affiliate links.
- Canonicals exclude UTM parameters; campaign parameters are for measurement, not separate indexable URLs.
- Keep the Workers.dev hostname canonical until the permanent domain is purchased and configured.

## Suggested initial campaign measurement

Compare each campaign by landing sessions/visits where available, engaged visits, article clicks, affiliate CTA clicks and the placement/source/campaign breakdown in the GearGeekz admin analytics. Do not treat social impressions or affiliate clicks as Amazon sales.
