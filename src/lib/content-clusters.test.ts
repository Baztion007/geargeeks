import { describe, expect, test } from 'bun:test';
import type { BlogPost, BuyingGuide, Category, Product } from '@/lib/types';
import { auditContentClusterGraph, buildContentClusterSummaries, getRelatedBlogPostsForCategory, getRelatedBlogPostsForGuide, getRelatedBlogPostsForProduct, getRelatedGuidesForBlogPost } from './content-clusters';

const category: Category = { id: '1', slug: 'travel-gear', name: 'Travel Gear', description: 'Travel', image: '', productCount: 1 };
const product: Product = {
  id: 'p1', slug: 'travel-pack', title: 'Travel Pack', image: '', gallery: [], excerpt: 'Pack', category: 'Travel Gear',
  categorySlug: 'travel-gear', subcategory: 'Bags', brand: 'Example', brandSlug: 'example', features: {}, pros: [], cons: [],
  rating: 0, ratingBreakdown: { overall: 0, performance: 0, easeOfUse: 0, value: 0, buildQuality: 0, features: 0 },
  asin: '', merchant: 'amazon', tags: ['carry-on', 'packing'], updatedAt: '2026-12-31', publishedAt: '2026-01-01',
  authorSlug: 'editor', reviewStatus: 'new', bestFor: ['weekend travel'], summary: 'Pack summary', fullReview: '',
  whoIsItFor: '', whoShouldSkip: '', specifications: {}, relatedProducts: [],
};
const guide: BuyingGuide = {
  id: 'g1', slug: 'travel-guide', title: 'Travel Packing Guide', excerpt: 'Choose travel packing gear', image: '',
  category: 'Travel Gear', categorySlug: 'travel-gear', guideType: 'category-guide', introduction: 'Research-led guide.',
  recommendedProducts: ['travel-pack'], comparisonData: [], decisionGuide: [], faq: [], updatedAt: '2026-12-31',
  authorSlug: 'editor', readingTime: 5,
};
const post = (overrides: Partial<BlogPost> = {}): BlogPost => ({
  id: 'b1', slug: 'packing-list', title: 'Travel Packing Checklist', excerpt: 'Packing essentials', image: '',
  category: 'Travel Gear', content: 'Packing', publishedAt: '2026-01-01', updatedAt: '2026-12-01',
  authorSlug: 'editor', tags: ['carry-on', 'packing'], readingTime: 5, ...overrides,
});

describe('organic content cluster graph', () => {
  test('links blog posts to guides using category and recommended product evidence', () => {
    expect(getRelatedGuidesForBlogPost(post(), [guide], [product], [category]).map((item) => item.slug)).toEqual(['travel-guide']);
    expect(getRelatedGuidesForBlogPost(post({ category: 'Audio', tags: ['microphone'] }), [guide], [product], [category])).toEqual([]);
  });
  test('links guides to related articles using recorded product tags', () => {
    expect(getRelatedBlogPostsForGuide(guide, [post()], [product]).map((item) => item.slug)).toEqual(['packing-list']);
  });
  test('links products to category and tag-matched articles', () => {
    expect(getRelatedBlogPostsForProduct(product, [post()]).map((item) => item.slug)).toEqual(['packing-list']);
    expect(getRelatedBlogPostsForProduct(product, [post({ category: 'Audio', tags: ['microphone'] })])).toEqual([]);
  });
  test('category hubs surface articles with category or product-tag relevance', () => {
    expect(getRelatedBlogPostsForCategory('travel-gear', 'Travel Gear', [post()], [product]).map((item) => item.slug)).toEqual(['packing-list']);
    expect(getRelatedBlogPostsForCategory('audio', 'Audio', [post({ category: 'Audio', tags: ['microphone'] })], [product])).toHaveLength(1);
  });
  test('summarizes coverage and detects disconnected category references', () => {
    const summaries = buildContentClusterSummaries([category], [product], [guide], [post()]);
    expect(summaries[0]).toMatchObject({ productCount: 1, guideCount: 1, articleCount: 1, connected: true });
    expect(auditContentClusterGraph([category], [product], [guide], [post()])).toEqual([]);
    expect(auditContentClusterGraph([category], [product], [guide], [post({ category: 'Unknown' })])).toContain('Article packing-list has no category hub for Unknown.');
  });
});
