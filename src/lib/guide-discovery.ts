import type { BuyingGuide, Product } from '@/lib/types';

export interface GuideIntegrityFinding {
  code: string;
  severity: 'error' | 'warning';
  guideSlug: string;
  message: string;
}

function validDate(value: string): boolean {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Audit guide-to-catalogue references without inventing replacement products or claims. */
export function auditBuyingGuideCatalogue(guides: BuyingGuide[], products: Product[]): GuideIntegrityFinding[] {
  const findings: GuideIntegrityFinding[] = [];
  const productBySlug = new Map(products.map((product) => [product.slug, product]));
  const seenGuideSlugs = new Set<string>();
  for (const guide of guides) {
    if (seenGuideSlugs.has(guide.slug)) findings.push({ code: 'duplicate-guide-slug', severity: 'error', guideSlug: guide.slug, message: 'Guide slugs must be unique.' });
    seenGuideSlugs.add(guide.slug);
    if (!validDate(guide.updatedAt)) findings.push({ code: 'invalid-guide-updated-at', severity: 'error', guideSlug: guide.slug, message: 'Guide updatedAt must be a real YYYY-MM-DD calendar date.' });
    if (!guide.title.trim() || !guide.excerpt.trim() || !guide.introduction.trim()) findings.push({ code: 'incomplete-guide-copy', severity: 'error', guideSlug: guide.slug, message: 'Guide title, excerpt and introduction are required.' });
    if (guide.recommendedProducts.length === 0) findings.push({ code: 'guide-without-products', severity: 'warning', guideSlug: guide.slug, message: 'Guide has no recommended product references.' });
    const seenProducts = new Set<string>();
    for (const slug of guide.recommendedProducts) {
      if (seenProducts.has(slug)) findings.push({ code: 'duplicate-guide-product', severity: 'warning', guideSlug: guide.slug, message: 'A product is referenced more than once.' });
      seenProducts.add(slug);
      const product = productBySlug.get(slug);
      if (!product) findings.push({ code: 'missing-guide-product', severity: 'error', guideSlug: guide.slug, message: 'A recommended product slug does not resolve to a catalogue product: ' + slug });
      else if (product.categorySlug !== guide.categorySlug) findings.push({ code: 'guide-product-category-mismatch', severity: 'warning', guideSlug: guide.slug, message: 'A recommended product belongs to a different category: ' + slug });
    }
  }
  return findings;
}

/** Return only guides that resolve to at least one current catalogue product. */
export function getGuidesForCategory(categorySlug: string, guides: BuyingGuide[], products: Product[]): BuyingGuide[] {
  const available = new Set(products.map((product) => product.slug));
  return guides.filter((guide) => guide.categorySlug === categorySlug && guide.recommendedProducts.some((slug) => available.has(slug)));
}

/** Product-to-guide links are derived from explicit guide references, never guessed from keywords. */
export function getGuidesForProduct(productSlug: string, guides: BuyingGuide[], products: Product[]): BuyingGuide[] {
  if (!products.some((product) => product.slug === productSlug)) return [];
  return guides.filter((guide) => guide.recommendedProducts.includes(productSlug));
}
