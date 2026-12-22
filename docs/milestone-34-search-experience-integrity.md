# Milestone 34: search experience integrity

## Scope

- Keep search input state and selected result tabs synchronized when the URL query changes.
- Recompute search suggestions and results when catalogue data hydrates or changes.
- Match all meaningful query terms across product, category, brand, guide and article fields, independent of word order.
- Use complete-word matching and normalize accented characters to reduce accidental substring matches.
- Build related topics and empty-query suggestions from the current catalogue and editorial tags instead of hard-coded “popular” or “trending” claims.
- Add focused automated tests for the shared search matcher and run them in pull-request CI.

## Validation

The PR CI runs the search matcher tests, editorial content validation, ESLint, TypeScript checks and a Cloudflare build. This change does not alter affiliate destinations, product claims, ratings, prices, disclosures, admin access or deployment configuration.
