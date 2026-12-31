# Milestone 70 — Organic Growth Content Cluster System

## Objective
Strengthen the site's existing organic discovery and shopping journey by connecting real catalogue products, buying guides, blog articles and category hubs through one tested relationship engine.

## Scope
- Replaces manually curated blog-to-guide slug maps with contextual recommendations derived from category relationships and tags on products explicitly included in each guide.
- Replaces guide-to-blog slug maps with the same product-evidence relationship model.
- Adds product-to-article contextual links based on recorded category and product tags.
- Adds a reusable category coverage summary for products, guides and articles.
- Adds a CI audit for articles without category hubs and guides with missing or cross-category product references.
- Preserves existing guide and article copy; does not mass-generate thin SEO pages.
- Keeps the sitemap and canonical route architecture unchanged because guide content is statically authored and already included in the sitemap.

## Ranking safeguards
- Links require an actual category match or shared recorded product tags.
- Guide relationships use products explicitly listed by that guide.
- No fuzzy slug guesses, fabricated products, claims, or research sources.
- Deterministic tie-breaking and bounded result counts prevent unstable link blocks.

## Validation
- Unit tests cover reciprocal guide/article discovery, product/article discovery, category coverage, and disconnected content.
- PR-only CI runs the new tests and content graph audit.
- Production deployment remains separate after merge.
