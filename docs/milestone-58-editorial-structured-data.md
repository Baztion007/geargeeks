# Editorial structured data and discovery quality

## Scope
This release improves Article structured data for GearGeekz editorial pages while preserving truthful authorship and product-markup boundaries.

## Changes
- Article JSON-LD now identifies GearGeekz as the publishing organization and uses its canonical site URL and logo.
- Article images are emitted as absolute URLs, including when source records store local asset paths.
- Article mainEntityOfPage is an explicit WebPage object with the canonical URL.
- Publication and modification dates are emitted only when the editorial record provides them.
- Buying-guide pages now pass their existing modification date into the shared Article schema helper.
- Regression tests cover organization authorship, publisher identity, absolute image URLs, optional dates, canonical page identity, and script-safe JSON-LD serialization.

## Editorial and affiliate boundaries
- The site does not invent named reviewers or attribute content to fictional individuals in structured data.
- No product offers, prices, availability, aggregate ratings, or review counts are added to Product schema.
- No hands-on testing claims or new editorial facts are introduced.
- Existing canonical metadata, affiliate destinations, and disclosure placement are unchanged.

## Validation
The existing PR workflow already runs the structured-data helper tests, ESLint, TypeScript, the content-integrity audit, and the Cloudflare build. PR validation remains separate from production deployment.
