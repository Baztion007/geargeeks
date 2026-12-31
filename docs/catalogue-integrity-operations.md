# Catalogue media and integrity operations

The pull-request workflow runs two complementary checks:

- `validate:content` checks editorial data, canonical slugs, relationships, dates, and effective Amazon destinations.
- `audit:catalogue-assets` checks every product image and gallery item, category image, brand logo, buying-guide image, and blog image.

The media audit fails on empty or unsafe paths and non-HTTPS remote URLs. Missing local files and remote assets are reported as warnings so existing catalogue gaps are visible without hiding unrelated code validation failures. It does not fetch remote images or claim that a remote image is available; those require a separate runtime or scheduled network check.

The protected admin catalogue-health report additionally checks duplicate product IDs, category and brand image URL safety, and stored category/brand product counts against the records currently loaded by the report. Findings are advisory: verify the exact product, model, and variant before changing product copy, imagery, or affiliate destinations.

Do not replace missing product imagery with invented product photos or generic placeholders. Use verified product-specific media and retain the no-price-on-site policy.
