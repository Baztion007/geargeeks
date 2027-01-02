import { describe, expect, test } from 'bun:test';
import { buildPublicationReadinessReport } from './publication-readiness';
import type { Product } from '@/lib/types';

const product = {
  id: 'p1', slug: 'sample-power-bank', title: 'Sample Power Bank', image: '/sample.png', gallery: ['/sample.png'],
  excerpt: 'A researched portable power option with published specifications and limitations.',
  category: 'Travel Gear', categorySlug: 'travel-gear', subcategory: '', brand: 'Sample', brandSlug: 'sample',
  features: { capacity: '20,000 mAh' }, pros: ['Portable'], cons: ['Heavy'], rating: 0, ratingBreakdown: { overall: 0, performance: 0, easeOfUse: 0, value: 0, buildQuality: 0, features: 0 },
  asin: 'B012345678', merchant: 'amazon', affiliateUrl: '', priceUrl: '', tags: ['travel'],
  updatedAt: '2027-01-01', publishedAt: '2027-01-01', authorSlug: 'alex-rivera', reviewStatus: 'new' as const,
  bestFor: ['Travel'], summary: 'A concise researched summary.', fullReview: 'A research overview with relevant context.',
  whoIsItFor: 'Travelers who need extra capacity.', whoShouldSkip: 'People seeking a very light battery.',
  specifications: { capacity: '20,000 mAh' }, relatedProducts: [], modelIdentifier: 'SPB-20',
  researchSources: [{ label: 'Manufacturer', url: 'https://example.com/product', supports: 'Capacity', accessedAt: '2027-01-01', sourceType: 'manufacturer' as const }],
} as Product;

describe('publication readiness command centre', () => {
  test('aggregates catalogue and editorial issues into one actionable report', () => {
    const report = buildPublicationReadinessReport({
      products: [product], categories: [{ slug: 'travel-gear', name: 'Travel Gear', productCount: 1, image: '/category.png' }],
      brands: [{ slug: 'sample', name: 'Sample', categories: ['travel-gear'], productCount: 1, logo: '/brand.png' }],
      guides: [{ id: 'g', slug: 'travel-guide', title: 'Travel Guide', excerpt: 'A useful travel guide.', image: '/guide.png', category: 'Travel', categorySlug: 'travel-gear', guideType: 'best-products', introduction: 'A practical guide based on desk research.', recommendedProducts: ['sample-power-bank'], comparisonData: [], decisionGuide: [], faq: [], updatedAt: '2027-01-01', authorSlug: 'alex-rivera', readingTime: 5 }],
      posts: [{ id: 'a', slug: 'travel-article', title: 'Travel Article', excerpt: 'Useful travel advice.', image: '/article.png', category: 'Travel', content: 'This article provides helpful travel guidance.', publishedAt: '2027-01-01', updatedAt: '2027-01-01', authorSlug: 'alex-rivera', tags: [], readingTime: 3 }],
      generatedAt: '2027-01-02T00:00:00.000Z',
    });
    expect(report.totals.entities).toBe(5);
    expect(report.totals.products).toBe(1);
    expect(report.totals.guides).toBe(1);
    expect(report.totals.articles).toBe(1);
    expect(report.issues.some((item) => item.entity === 'article' && item.code === 'missing-editorial-sources')).toBe(true);
    expect(report.byEntity.article.affected).toBe(1);
  });
  test('marks serious catalogue or unsupported-testing findings as indexation blockers', () => {
    const bad = { ...product, slug: 'bad-product', title: '', image: 'javascript:alert(1)', fullReview: 'We personally tested this device.' };
    const report = buildPublicationReadinessReport({
      products: [bad], categories: [], brands: [], guides: [], posts: [],
      generatedAt: '2027-01-02T00:00:00.000Z',
    });
    expect(report.totals.indexationBlockers).toBeGreaterThan(0);
    expect(report.issues.some((item) => item.code === 'unsupported-hands-on-testing-claim' && item.blocksIndexation)).toBe(true);
  });
  test('returns a neutral perfect score for an empty catalogue without division errors', () => {
    const report = buildPublicationReadinessReport({ products: [], categories: [], brands: [], guides: [], posts: [] });
    expect(report.score).toBe(100);
    expect(report.totals.entities).toBe(0);
  });
});
