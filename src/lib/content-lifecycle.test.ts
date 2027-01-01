import { describe, expect, test } from 'bun:test';
import { buildContentRefreshQueue } from './content-lifecycle';
import type { BlogPost, BuyingGuide, Product } from './types';

const product = (overrides: Partial<Product> = {}) => ({
  id:'p1', slug:'travel-backpack', title:'Travel Backpack', image:'/bag.png', gallery:[], excerpt:'A useful travel backpack with practical organization and durable materials.', category:'Travel', categorySlug:'travel', subcategory:'Bags', brand:'Example', brandSlug:'example', features:{Capacity:'40L'}, pros:[], cons:[], rating:0, ratingBreakdown:{overall:0,performance:0,easeOfUse:0,value:0,buildQuality:0,features:0}, asin:'', merchant:'amazon' as const, tags:[], updatedAt:'2024-01-01', publishedAt:'2023-01-01', authorSlug:'editor', reviewStatus:'updated' as const, bestFor:[], summary:'A practical backpack overview.', fullReview:'Research overview with useful details.', whoIsItFor:'Travelers', whoShouldSkip:'Anyone needing a small day bag.', specifications:{Capacity:'40L'}, relatedProducts:[], ...overrides,
}) as Product;
const guide = (overrides: Partial<BuyingGuide> = {}) => ({
  id:'g1', slug:'travel-guide', title:'Travel Gear Guide', excerpt:'A helpful guide to choosing travel gear for different trips.', image:'/guide.png', category:'Travel', categorySlug:'travel', guideType:'category-guide' as const, introduction:'A detailed introduction to travel gear choices.', recommendedProducts:[], comparisonData:[], decisionGuide:[], faq:[], updatedAt:'2026-01-01', authorSlug:'editor', readingTime:5, ...overrides,
}) as BuyingGuide;
const post = (overrides: Partial<BlogPost> = {}) => ({
  id:'a1', slug:'packing-list', title:'Travel Packing List', excerpt:'A practical packing list for organized travel.', image:'/post.png', category:'Travel', content:'Useful travel advice.', publishedAt:'2026-01-01', updatedAt:'2026-01-01', authorSlug:'editor', tags:[], readingTime:4, ...overrides,
}) as BlogPost;

describe('content lifecycle refresh intelligence', () => {
  test('prioritizes old content and stale source references without changing content', () => {
    const result = buildContentRefreshQueue({
      products:[product({researchSources:[{label:'Maker',url:'https://example.com/specs',accessedAt:'2024-01-01'}]})],
      guides:[guide({sources:[{label:'Guide source',url:'https://example.com/guide',accessedAt:'2026-12-01'}]})],
      posts:[post({sources:[{label:'Article source',url:'https://example.com/article',accessedAt:'2026-12-01'}]})],
      generatedAt:'2027-01-01T00:00:00.000Z',
    });
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe('/products/travel-backpack');
    expect(result[0].reason).toContain('not been reviewed');
    expect(result[0].reason).toContain('source reference(s)');
    expect(product().updatedAt).toBe('2024-01-01');
  });
  test('flags missing and invalid update dates and unsafe source URLs', () => {
    const result = buildContentRefreshQueue({
      products:[product({updatedAt:'2025-02-30',researchSources:[{label:'Bad',url:'http://example.com',accessedAt:'not-a-date'}]})],
      guides:[], posts:[], generatedAt:'2027-01-01T00:00:00.000Z',
    });
    expect(result).toHaveLength(1);
    expect(result[0].reason).toContain('missing or invalid');
    expect(result[0].reason).toContain('need URL');
  });
  test('does not create refresh tasks for recently reviewed content with current sources', () => {
    const result = buildContentRefreshQueue({
      products:[product({updatedAt:'2026-12-01',researchSources:[{label:'Manufacturer',url:'https://example.com/specs',accessedAt:'2026-12-01'}]})],
      guides:[guide({sources:[{label:'Source',url:'https://example.com/guide',accessedAt:'2026-12-01'}]})],
      posts:[post({sources:[{label:'Source',url:'https://example.com/article',accessedAt:'2026-12-01'}]})],
      generatedAt:'2027-01-01T00:00:00.000Z',
    });
    expect(result).toHaveLength(0);
  });
});
