import { isAllowedAmazonAffiliateUrl, needsAmazonDestinationReview } from '@/lib/affiliate';
export interface CatalogueProductRecord {
  slug: string; title: string; categorySlug: string; brandSlug: string; merchant: string;
  asin?: string; affiliateUrl?: string; priceUrl?: string; rating?: number;
  ratingBreakdown?: Record<string, number>; image?: string; gallery?: string[];
  relatedProducts?: string[];
}
export interface CatalogueCategoryRecord { slug: string; name: string; productCount?: number; }
export interface CatalogueBrandRecord { slug: string; name: string; categories?: string[]; }
export interface CatalogueQualityIssue {
  code: string; severity: 'error' | 'warning'; entity: string; slug: string; message: string;
}
export interface CatalogueQualityReport {
  generatedAt: string; totals: { products: number; categories: number; brands: number; errors: number; warnings: number; score: number };
  issues: CatalogueQualityIssue[]; byCode: Record<string, number>;
}
const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const validAsset = (value: string) => /^\/(?!\/)[^?#\\\u0000-\u001f]+$/.test(value) || (() => {
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
})();
export function buildCatalogueQualityReport(input: {
  products: CatalogueProductRecord[]; categories: CatalogueCategoryRecord[]; brands: CatalogueBrandRecord[];
  generatedAt?: string;
}): CatalogueQualityReport {
  const { products, categories, brands } = input;
  const issues: CatalogueQualityIssue[] = [];
  const add = (code: string, severity: 'error' | 'warning', entity: string, slug: string, message: string) =>
    issues.push({ code, severity, entity, slug, message });
  const categorySlugs = new Set(categories.map((item) => item.slug));
  const brandSlugs = new Set(brands.map((item) => item.slug));
  const productSlugs = new Set(products.map((item) => item.slug));
  const titleOwners = new Map<string, string>();
  const slugOwners = new Map<string, string>();
  const asinOwners = new Map<string, string>();
  const categoryCounts = new Map<string, number>();
  for (const product of products) {
    if (!product.slug.trim()) add('missing-slug', 'error', 'product', product.slug || '(missing)', 'Product slug is required for stable URLs and internal links.');
    const previousSlug = slugOwners.get(product.slug);
    if (previousSlug) add('duplicate-slug', 'error', 'product', product.slug, `Slug is also assigned to "${previousSlug}".`);
    else if (product.slug) slugOwners.set(product.slug, product.slug);
    if (!product.title.trim()) add('missing-title', 'error', 'product', product.slug || '(missing)', 'Product title is required for accessible links and search discovery.');
    if (!product.image?.trim()) add('missing-image', 'warning', 'product', product.slug, 'Primary product image is missing.');
    const titleKey = normalize(product.title);
    const previousTitle = titleOwners.get(titleKey);
    if (previousTitle) add('duplicate-title', 'warning', 'product', product.slug, `Title duplicates catalogue item "${previousTitle}".`);
    else titleOwners.set(titleKey, product.slug);
    if (!categorySlugs.has(product.categorySlug)) add('missing-category', 'error', 'product', product.slug, `Category "${product.categorySlug}" does not exist.`);
    if (!brandSlugs.has(product.brandSlug)) add('missing-brand', 'warning', 'product', product.slug, `Brand "${product.brandSlug}" does not exist.`);
    categoryCounts.set(product.categorySlug, (categoryCounts.get(product.categorySlug) ?? 0) + 1);
    if (product.merchant === 'amazon' && needsAmazonDestinationReview(product)) add('amazon-search-fallback', 'warning', 'product', product.slug, 'The effective Amazon CTA uses a title search; verify the exact product and variant before replacing it with a product link.');
    if (product.merchant === 'amazon' && [product.affiliateUrl, product.priceUrl].some((value) => !!value?.trim() && !isAllowedAmazonAffiliateUrl(value.trim()))) add('invalid-affiliate-url', 'error', 'product', product.slug, 'Saved Amazon destination is not an approved HTTPS Amazon or Amazon short-link URL.');
    if (product.merchant === 'amazon' && product.asin?.trim() && !/^(?:B0[A-Z0-9]{8}|[A-Z0-9]{10})$/.test(product.asin.trim().toUpperCase())) {
      add('malformed-asin', 'warning', 'product', product.slug, 'Amazon identifier is not a 10-character ASIN; verify the product destination.');
    }
    const asin = product.merchant === 'amazon' ? product.asin?.trim().toUpperCase() : '';
    if (asin && !/EXAMPLE|PLACEHOLDER|DUMMY|TEST|UNKNOWN/.test(asin)) {
      const previous = asinOwners.get(asin);
      if (previous) add('duplicate-asin', 'warning', 'product', product.slug, `ASIN is also assigned to "${previous}". Verify both catalogue records.`);
      else asinOwners.set(asin, product.slug);
    }
    if (typeof product.rating === 'number' && (product.rating < 0 || product.rating > 5)) add('rating-out-of-range', 'error', 'product', product.slug, 'Rating must be between 0 and 5.');
    for (const [key, value] of Object.entries(product.ratingBreakdown ?? {})) {
      if (typeof value !== 'number' || value < 0 || value > 5) add('rating-breakdown-out-of-range', 'error', 'product', product.slug, `Rating component "${key}" must be between 0 and 5.`);
    }
    if (product.image && !validAsset(product.image)) add('invalid-image', 'error', 'product', product.slug, 'Primary image must be a safe local path or HTTPS URL.');
    for (const image of product.gallery ?? []) if (!validAsset(image)) add('invalid-gallery-image', 'error', 'product', product.slug, `Gallery image "${image}" is not a safe local path or HTTPS URL.`);
    for (const related of product.relatedProducts ?? []) if (!productSlugs.has(related)) add('missing-related-product', 'warning', 'product', product.slug, `Related product "${related}" does not exist.`);
  }
  for (const category of categories) {
    const actual = categoryCounts.get(category.slug) ?? 0;
    if (typeof category.productCount === 'number' && category.productCount !== actual) add('stale-category-count', 'warning', 'category', category.slug, `Stored count is ${category.productCount}; catalogue currently contains ${actual}.`);
  }
  for (const brand of brands) for (const category of brand.categories ?? []) {
    if (!categorySlugs.has(category)) add('missing-brand-category', 'warning', 'brand', brand.slug, `Brand references missing category "${category}".`);
  }
  const errors = issues.filter((issue) => issue.severity === 'error').length;
  const warnings = issues.length - errors;
  const score = Math.max(0, Math.round(100 - errors * 8 - warnings * 2));
  const byCode = issues.reduce<Record<string, number>>((result, issue) => {
    result[issue.code] = (result[issue.code] ?? 0) + 1; return result;
  }, {});
  return { generatedAt: input.generatedAt ?? new Date().toISOString(), totals: { products: products.length, categories: categories.length, brands: brands.length, errors, warnings, score }, issues, byCode };
}
