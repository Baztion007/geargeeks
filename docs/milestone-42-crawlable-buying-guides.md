# Milestone 42 — Crawlable buying-guide discovery

## Changes
- Convert buying-guide cards on the `/guides` archive into standard, descriptive links to each `/guides/[slug]` page. This preserves the existing card presentation while allowing crawlers and users without client-side navigation to follow the links.
- Convert topic cards into standard links to their matching `/categories/[slug]` pages.
- Add conservative Schema.org `Article` JSON-LD to each buying-guide detail route, using only fields present in the guide record: headline, excerpt, image, update date, canonical page URL, and GearGeekz publisher.
- Escape less-than characters in serialized JSON-LD before embedding it in the page.

## Guardrails
- No fabricated author identities, publication dates, product ratings, prices, tests, or endorsements.
- No changes to guide content, URLs, affiliate destinations, disclosure text, logo, or database schema.
- Existing category/type/search filters remain client-side and unchanged.

## Validation
- Run TypeScript, ESLint, content validation, tests, and Cloudflare build through the existing PR CI workflow.
