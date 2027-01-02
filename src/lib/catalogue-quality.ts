import { isAllowedAmazonAffiliateUrl, isUsableAmazonAsin, needsAmazonDestinationReview } from '@/lib/affiliate';
import { auditProductResearch, type ProductResearchSource } from '@/lib/product-research-evidence';
import type { RatingBreakdown } from '@/lib/types';

export interface CatalogueProductRecord {
  id?: string; slug: string; title: string; categorySlug: string; brandSlug: string; merchant: string;
  excerpt?: string; summary?: string; fullReview?: string; whoIsItFor?: string; whoShouldSkip?: string;
  features?: string[] | Record<string, string>; specifications?: Record<string, string>;
  pros?: string[]; cons?: string[]; tags?: string[];
  asin?: string; affiliateUrl?: string; priceUrl?: string; rating?: number;
  ratingBreakdown?: RatingBreakdown; image?: string; gallery?: string[];
  relatedProducts?: string[]; modelIdentifier?: string; researchSources?: ProductResearchSource[]; ratingMethod?: string;
}
export interface CatalogueCategoryRecord { slug: string; name: string; productCount?: number; image?: string; }
export interface CatalogueBrandRecord { slug: string; name: string; categories?: string[]; productCount?: number; logo?: string; }
export interface CatalogueQualityIssue { code: string; severity: 'error' | 'warning'; entity: string; slug: string; message: string; }
export interface CatalogueQualityReport {
  generatedAt: string;
  totals: { products: number; categories: number; brands: number; errors: number; warnings: number; score: number };
  issues: CatalogueQualityIssue[];
  byCode: Record<string, number>;
}
const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const validSlug = (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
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
  const productSlugs = new Set(products.map((item) => item.slug).filter(Boolean));
  const titleOwners = new Map<string, string>();
  const idOwners = new Map<string, string>();
  const brandCounts = new Map<string, number>();
  const slugOwners = new Map<string, string>();
  const asinOwners = new Map<string, string>();
  const categoryCounts = new Map<string, number>();

  for (const product of products) {
    const slug = product.slug.trim();
    const productId = product.id?.trim();
    if (productId) {
      const previousId = idOwners.get(productId);
      if (previousId) add('duplicate-product-id', 'error', 'product', slug || '(missing)', 'Product ID is also assigned to ' + previousId + '.');
      else idOwners.set(productId, slug || productId);
    }
    if (!slug) add('missing-slug', 'error', 'product', '(missing)', 'Product slug is required for stable URLs and internal links.');
    else if (!validSlug(slug)) add('invalid-slug-format', 'error', 'product', slug, 'Use lowercase letters, numbers and single hyphens; avoid spaces, uppercase characters and reserved URL punctuation.');
    const previousSlug = slugOwners.get(slug);
    if (slug && previousSlug) add('duplicate-slug', 'error', 'product', slug, `Slug is also assigned to "${previousSlug}".`);
    else if (slug) slugOwners.set(slug, slug);

    const titleKey = normalize(product.title);
    if (!titleKey) add('missing-title', 'error', 'product', slug || '(missing)', 'Product title is required for accessible links and search discovery.');
    else {
      const previousTitle = titleOwners.get(titleKey);
      if (previousTitle) add('duplicate-title', 'warning', 'product', slug, `Title duplicates catalogue item "${previousTitle}".`);
      else titleOwners.set(titleKey, slug);
      if (product.title.trim().length > 180) add('long-product-title', 'warning', 'product', slug, 'Product title exceeds 180 characters; review SERP and card readability.');
    }
    if (!product.excerpt?.trim()) add('missing-excerpt', 'warning', 'product', slug, 'Add a concise product summary to support useful product-page content and search snippets.');
    else if (product.excerpt.trim().length < 40) add('short-excerpt', 'warning', 'product', slug, 'Product summary is under 40 characters; add useful context rather than keyword repetition.');
    const featureValues = Array.isArray(product.features) ? product.features : Object.values(product.features ?? {});
    if (!featureValues.some((value) => typeof value === 'string' && value.trim())) add('missing-features', 'warning', 'product', slug, 'Add meaningful product features to make the overview useful.');
    if (!product.summary?.trim()) add('missing-summary', 'warning', 'product', slug, 'Add a concise research summary so shoppers can understand the product at a glance.');
    if (!product.fullReview?.trim()) add('missing-research-body', 'warning', 'product', slug, 'Add the research overview or remove the product from editorial discovery until it is ready.');
    if (!product.whoIsItFor?.trim() || !product.whoShouldSkip?.trim()) add('missing-audience-guidance', 'warning', 'product', slug, 'Explain who the product may suit and who should consider another option.');
    if (!Object.values(product.specifications ?? {}).some((value) => typeof value === 'string' && value.trim())) add('missing-specifications', 'warning', 'product', slug, 'Add model-specific specifications or clearly state when details are unavailable.');
    if (!product.gallery?.some((value) => typeof value === 'string' && value.trim())) add('missing-gallery', 'warning', 'product', slug, 'Add at least one usable gallery image reference.');
    if (!product.pros?.some((value) => value.trim())) add('missing-pros', 'warning', 'product', slug, 'Add evidence-based strengths or remove the empty pros section.');
    if (!product.cons?.some((value) => value.trim())) add('missing-cons', 'warning', 'product', slug, 'Add balanced limitations or remove the empty cons section.');
    const tagValues = (product.tags ?? []).map(normalize).filter(Boolean);
    if (new Set(tagValues).size !== tagValues.length) add('duplicate-tags', 'warning', 'product', slug, 'Product tags contain duplicates after case and whitespace normalization.');
    if (!tagValues.length) add('missing-tags', 'warning', 'product', slug, 'Add relevant discovery tags for related content and internal navigation.');

    if (!product.image?.trim()) add('missing-image', 'warning', 'product', slug, 'Primary product image is missing.');
    if (product.image && !validAsset(product.image)) add('invalid-image', 'error', 'product', slug, 'Primary image must be a safe local path or HTTPS URL.');
    for (const image of product.gallery ?? []) if (!validAsset(image)) add('invalid-gallery-image', 'error', 'product', slug, 'A gallery image is not a safe local path or HTTPS URL.');
    if (product.gallery?.length && !product.image?.trim()) add('gallery-without-primary-image', 'warning', 'product', slug, 'Gallery images exist but the primary image is empty; choose a reliable listing image.');

    if (!categorySlugs.has(product.categorySlug)) add('missing-category', 'error', 'product', slug, `Category "${product.categorySlug}" does not exist.`);
    if (!brandSlugs.has(product.brandSlug)) add('missing-brand', 'warning', 'product', slug, `Brand "${product.brandSlug}" does not exist.`);
    categoryCounts.set(product.categorySlug, (categoryCounts.get(product.categorySlug) ?? 0) + 1);
    brandCounts.set(product.brandSlug, (brandCounts.get(product.brandSlug) ?? 0) + 1);

    if (!['amazon', 'walmart', 'bestbuy', 'target', 'rei', 'bhphoto'].includes(product.merchant)) add('unknown-merchant', 'error', 'product', slug, `Merchant "${product.merchant || '(empty)'}" is not supported by the affiliate configuration.`);
    for (const finding of auditProductResearch({ ...product, slug })) add(finding.code, finding.severity, 'product', slug, finding.message);
    if (product.merchant === 'amazon' && needsAmazonDestinationReview(product)) add('amazon-search-fallback', 'warning', 'product', slug, 'The effective Amazon CTA uses a title search; verify the exact product and variant before replacing it with a product link.');
    if (product.merchant === 'amazon' && [product.affiliateUrl, product.priceUrl].some((value) => !!value?.trim() && !isAllowedAmazonAffiliateUrl(value.trim()))) add('invalid-affiliate-url', 'error', 'product', slug, 'Saved Amazon destination is not an approved HTTPS Amazon or Amazon short-link URL.');
    if (product.merchant === 'amazon' && product.asin?.trim() && !isUsableAmazonAsin(product.asin)) add('invalid-asin', 'error', 'product', slug, 'Amazon identifier is malformed or contains a placeholder marker; remove it until the exact product identifier is verified.');
    const asin = product.merchant === 'amazon' ? product.asin?.trim().toUpperCase() : '';
    if (asin && !/EXAMPLE|PLACEHOLDER|DUMMY|TEST|UNKNOWN/.test(asin)) {
      const previous = asinOwners.get(asin);
      if (previous) add('duplicate-asin', 'warning', 'product', slug, `ASIN is also assigned to "${previous}". Verify both catalogue records.`);
      else asinOwners.set(asin, slug);
    }
    if (typeof product.rating === 'number' && (!Number.isFinite(product.rating) || product.rating < 0 || product.rating > 5)) add('rating-out-of-range', 'error', 'product', slug, 'Rating must be between 0 and 5.');
    for (const [key, value] of Object.entries(product.ratingBreakdown ?? {})) if (!Number.isFinite(value) || value < 0 || value > 5) add('rating-breakdown-out-of-range', 'error', 'product', slug, `Rating component "${key}" must be between 0 and 5.`);
    const related = product.relatedProducts ?? [];
    if (new Set(related).size !== related.length) add('duplicate-related-product', 'warning', 'product', slug, 'Related products contain duplicate references.');
    for (const item of related) if (!productSlugs.has(item)) add('missing-related-product', 'warning', 'product', slug, `Related product "${item}" does not exist.`);
  }

  const categoryOwners = new Set<string>();
  for (const category of categories) {
    if (!category.slug.trim()) add('missing-category-slug', 'error', 'category', '(missing)', 'Category slug is required.');
    else if (!validSlug(category.slug)) add('invalid-category-slug', 'error', 'category', category.slug, 'Category slug must use lowercase letters, numbers and single hyphens.');
    if (categoryOwners.has(category.slug)) add('duplicate-category-slug', 'error', 'category', category.slug, 'Category slug is duplicated.');
    categoryOwners.add(category.slug);
    if (!category.name.trim()) add('missing-category-name', 'error', 'category', category.slug || '(missing)', 'Category name is required.');
    const actual = categoryCounts.get(category.slug) ?? 0;
    if (typeof category.productCount === 'number' && category.productCount !== actual) add('stale-category-count', 'warning', 'category', category.slug, `Stored count is ${category.productCount}; catalogue currently contains ${actual}.`);
    if (category.image && !validAsset(category.image)) add('invalid-category-image', 'error', 'category', category.slug, 'Category image must be a safe local path or HTTPS URL.');
    if (!category.image?.trim()) add('missing-category-image', 'warning', 'category', category.slug, 'Category artwork is missing.');
  }
  const brandOwners = new Set<string>();
  for (const brand of brands) {
    if (!brand.slug.trim()) add('missing-brand-slug', 'error', 'brand', '(missing)', 'Brand slug is required.');
    else if (!validSlug(brand.slug)) add('invalid-brand-slug', 'error', 'brand', brand.slug, 'Brand slug must use lowercase letters, numbers and single hyphens.');
    if (brandOwners.has(brand.slug)) add('duplicate-brand-slug', 'error', 'brand', brand.slug, 'Brand slug is duplicated.');
    brandOwners.add(brand.slug);
    if (!brand.name.trim()) add('missing-brand-name', 'warning', 'brand', brand.slug || '(missing)', 'Brand name is missing.');
    const actualProducts = brandCounts.get(brand.slug) ?? 0;
    if (typeof brand.productCount === 'number' && brand.productCount !== actualProducts) add('stale-brand-count', 'warning', 'brand', brand.slug, `Stored count is ${brand.productCount}; catalogue currently contains ${actualProducts}.`);
    if (brand.logo && !validAsset(brand.logo)) add('invalid-brand-image', 'error', 'brand', brand.slug, 'Brand image must be a safe local path or HTTPS URL.');
    if (!brand.logo?.trim()) add('missing-brand-image', 'warning', 'brand', brand.slug, 'Brand artwork is missing.');
    for (const category of brand.categories ?? []) if (!categorySlugs.has(category)) add('missing-brand-category', 'warning', 'brand', brand.slug, `Brand references missing category "${category}".`);
  }

  const errors = issues.filter((issue) => issue.severity === 'error').length;
  const warnings = issues.length - errors;
  const score = Math.max(0, Math.round(100 - errors * 8 - warnings * 2));
  const byCode = issues.reduce<Record<string, number>>((result, issue) => { result[issue.code] = (result[issue.code] ?? 0) + 1; return result; }, {});
  return { generatedAt: input.generatedAt ?? new Date().toISOString(), totals: { products: products.length, categories: categories.length, brands: brands.length, errors, warnings, score }, issues, byCode };
}
