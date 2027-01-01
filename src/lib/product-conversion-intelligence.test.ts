import { describe, expect, test } from 'bun:test';
import { buildProductConversionFindings } from './product-conversion-intelligence';
import type { Product } from './types';

const product = (overrides: Partial<Product> = {}) => ({
  id:'p1', slug:'anker-power-bank', title:'Anker Power Bank', image:'/bag.png', gallery:[], excerpt:'A practical power bank overview.', category:'Travel', categorySlug:'travel', subcategory:'Power', brand:'Anker', brandSlug:'anker', features:{Capacity:'20,000mAh'}, pros:[], cons:[], rating:0, ratingBreakdown:{overall:0,performance:0,easeOfUse:0,value:0,buildQuality:0,features:0}, asin:'B000000001', merchant:'amazon' as const, tags:[], updatedAt:'2026-12-01', publishedAt:'2026-01-01', authorSlug:'editor', reviewStatus:'updated' as const, bestFor:[], summary:'A power bank overview.', fullReview:'Research overview.', whoIsItFor:'Travelers', whoShouldSkip:'Anyone needing a smaller device.', specifications:{Capacity:'20,000mAh'}, relatedProducts:[], ...overrides,
}) as Product;

describe('product conversion intelligence', () => {
  test('matches product page views with ASIN-based affiliate click events', () => {
    const result = buildProductConversionFindings({
      products:[product()],
      pageViews:[{pagePath:'/products/anker-power-bank',pageViews:120}],
      clicks:[{merchant:'amazon',productId:'B000000001',clicks:8}],
    });
    expect(result).toHaveLength(0);
  });
  test('matches title-fallback click events when a product has no ASIN', () => {
    const result = buildProductConversionFindings({
      products:[product({asin:''})],
      pageViews:[{pagePath:'/products/anker-power-bank',pageViews:120}],
      clicks:[{merchant:'amazon',productId:'Anker Power Bank',clicks:8}],
    });
    expect(result).toHaveLength(1);
    expect(result[0].outboundClicks).toBe(8);
    expect(result[0].destinationNeedsReview).toBe(true);
  });
  test('flags high-traffic products with no outbound clicks', () => {
    const result = buildProductConversionFindings({
      products:[product()],
      pageViews:[{pagePath:'/products/anker-power-bank',pageViews:90}],
      clicks:[],
    });
    expect(result).toHaveLength(1);
    expect(result[0].outboundClicks).toBe(0);
    expect(result[0].evidence.some((item) => item.includes('no tracked outbound click'))).toBe(true);
  });
  test('flags Amazon title-search fallback even without page traffic', () => {
    const result = buildProductConversionFindings({
      products:[product({asin:'',title:'Unknown Model Product'})], pageViews:[], clicks:[],
    });
    expect(result).toHaveLength(1);
    expect(result[0].destinationNeedsReview).toBe(true);
    expect(result[0].destinationKind).toBe('search-fallback');
    expect(result[0].recommendedAction).toContain('Do not guess an ASIN');
  });
  test('does not create low-activity tasks for insufficient traffic or a strong click ratio', () => {
    const result = buildProductConversionFindings({
      products:[product()],
      pageViews:[{pagePath:'/products/anker-power-bank',pageViews:15}],
      clicks:[{merchant:'amazon',productId:'B000000001',clicks:2}],
    });
    expect(result).toHaveLength(0);
  });
  test('does not mix clicks from another merchant or product', () => {
    const result = buildProductConversionFindings({
      products:[product()],
      pageViews:[{pagePath:'/products/anker-power-bank',pageViews:100}],
      clicks:[{merchant:'walmart',productId:'B000000001',clicks:50},{merchant:'amazon',productId:'other',clicks:20}],
    });
    expect(result).toHaveLength(1);
    expect(result[0].outboundClicks).toBe(0);
  });
});
