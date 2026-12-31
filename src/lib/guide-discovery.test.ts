import { describe, expect, test } from 'bun:test';
import type { BuyingGuide, Product } from '@/lib/types';
import { auditBuyingGuideCatalogue, getGuidesForCategory, getGuidesForProduct } from './guide-discovery';

const product = (overrides: Partial<Product> = {}): Product => ({
  id: '1', slug: 'travel-pack', title: 'Travel Pack', image: '', gallery: [], excerpt: 'A travel pack',
  category: 'Travel Gear', categorySlug: 'travel-gear', subcategory: 'Bags', brand: 'Example', brandSlug: 'example',
  features: {}, pros: [], cons: [], rating: 0, ratingBreakdown: { overall: 0, performance: 0, easeOfUse: 0, value: 0, buildQuality: 0, features: 0 },
  asin: '', merchant: 'amazon', tags: [], updatedAt: '2026-12-31', publishedAt: '2026-01-01', authorSlug: 'editor',
  reviewStatus: 'new', bestFor: [], summary: 'Research summary', fullReview: '', whoIsItFor: '', whoShouldSkip: '',
  specifications: {}, relatedProducts: [], ...overrides,
});
const guide = (overrides: Partial<BuyingGuide> = {}): BuyingGuide => ({
  id: '1', slug: 'travel-guide', title: 'Travel Gear Guide', excerpt: 'How to compare travel gear',
  image: '', category: 'Travel Gear', categorySlug: 'travel-gear', guideType: 'category-guide',
  introduction: 'A research-led guide.', recommendedProducts: ['travel-pack'], comparisonData: [],
  decisionGuide: [], faq: [], updatedAt: '2026-12-31', authorSlug: 'editor', readingTime: 5, ...overrides,
});

describe('buying guide integrity and discovery', () => {
  test('flags unresolved product references and invalid dates', () => {
    const findings = auditBuyingGuideCatalogue([guide({ recommendedProducts: ['missing'], updatedAt: '2026-02-30' })], [product()]);
    expect(findings.map((finding) => finding.code)).toContain('missing-guide-product');
    expect(findings.map((finding) => finding.code)).toContain('invalid-guide-updated-at');
  });
  test('flags duplicate slugs, duplicate products and category mismatches', () => {
    const item = guide({ recommendedProducts: ['travel-pack', 'travel-pack', 'other'] });
    const findings = auditBuyingGuideCatalogue([item, item], [product(), product({ id: '2', slug: 'other', categorySlug: 'audio' })]);
    const codes = findings.map((finding) => finding.code);
    expect(codes).toContain('duplicate-guide-slug');
    expect(codes).toContain('duplicate-guide-product');
    expect(codes).toContain('guide-product-category-mismatch');
  });
  test('category discovery excludes guides whose product references no longer resolve', () => {
    const guides = [guide(), guide({ id: '2', slug: 'orphan', recommendedProducts: ['missing'] })];
    expect(getGuidesForCategory('travel-gear', guides, [product()]).map((item) => item.slug)).toEqual(['travel-guide']);
  });
  test('product discovery uses explicit guide references and rejects unknown products', () => {
    const guides = [guide(), guide({ id: '2', slug: 'other-guide', recommendedProducts: ['another-product'] })];
    expect(getGuidesForProduct('travel-pack', guides, [product()]).map((item) => item.slug)).toEqual(['travel-guide']);
    expect(getGuidesForProduct('missing', guides, [product()])).toEqual([]);
  });
});
