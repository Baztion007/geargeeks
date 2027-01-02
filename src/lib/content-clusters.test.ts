import { describe, expect, test } from 'bun:test';
import type { BlogPost, BuyingGuide, Category, Product } from '@/lib/types';
import { auditContentClusterGraph, buildContentClusterOpportunities, buildContentClusterSummaries, getRelatedBlogPostsForCategory, getRelatedBlogPostsForGuide, getRelatedBlogPostsForProduct, getRelatedGuidesForBlogPost } from './content-clusters';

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

  
  test('creates evidence-based category opportunities only when eligible products lack a content layer', () => {
    const eligible = {
      ...product,
      title: 'Travel Carry-On Backpack',
      image: '/images/travel-pack.png',
      excerpt: 'A researched travel backpack overview with useful selection context and practical limitations.',
      summary: 'A detailed research summary covering capacity, carry comfort, organization and travel suitability.',
      fullReview: 'This research overview compares documented materials, dimensions, carry systems and practical trade-offs. It explains what the published specifications mean for different travel styles and highlights limitations buyers should consider before choosing. It also examines packing organization, airline carry-on compatibility, access to essentials, weather protection, maintenance expectations and the differences between commuting, weekend travel and extended trips. The overview distinguishes manufacturer claims from independently documented information and explains which specifications are most useful when comparing products.',
      brand: 'Example Brand', brandSlug: 'example-brand',
      features: { capacity: '35 litres' }, specifications: { capacity: '35 litres' },
      asin: 'B012345678',
    } as Product;
    const eligibleCategory = { ...category, description: 'Travel equipment and luggage selected for practical trips, everyday use and longer journeys.' };
    const second = { ...eligible, id: 'p2', slug: 'travel-duffel', title: 'Travel Duffel Bag', asin: 'B012345679' };
    const opportunities = buildContentClusterOpportunities({
      categories: [eligibleCategory], products: [eligible, second], guides: [], posts: [],
    });
    expect(opportunities).toHaveLength(1);
    expect(opportunities[0]).toMatchObject({
      path: '/categories/travel-gear', kind: 'missing-both', productCount: 2, guideCount: 0, articleCount: 0,
    });
    expect(opportunities[0].recommendedAction).toContain('Do not publish thin or repetitive pages');
  });

  test('does not recommend new pages when a category already has relevant guide and article coverage', () => {
    const eligible = {
      ...product,
      title: 'Travel Carry-On Backpack',
      image: '/images/travel-pack.png',
      excerpt: 'A researched travel backpack overview with useful selection context and practical limitations.',
      summary: 'A detailed research summary covering capacity, carry comfort, organization and travel suitability.',
      fullReview: 'This research overview compares documented materials, dimensions, carry systems and practical trade-offs. It explains what the published specifications mean for different travel styles and highlights limitations buyers should consider before choosing.',
      brand: 'Example Brand', brandSlug: 'example-brand',
      features: { capacity: '35 litres' }, specifications: { capacity: '35 litres' },
      asin: 'B012345678',
    } as Product;
    const eligibleCategory = { ...category, description: 'Travel equipment and luggage selected for practical trips, everyday use and longer journeys.' };
    const eligibleGuide = {
      ...guide,
      introduction: 'This detailed buying guide explains how to compare travel packs for weekend trips and longer journeys. It examines capacity, carry comfort, organization, materials, durability, fit and the practical trade-offs between different designs. Readers can use the criteria to narrow the selection to products that match their travel needs and budgets.',
      excerpt: 'A researched guide to choosing travel backpacks, carry-on luggage and packing equipment for different travel styles.',
      image: '/images/guide.png',
    };
    const eligiblePost = {
      ...post(),
      excerpt: 'A practical checklist covering the travel packing decisions that matter before a short trip or extended holiday.',
      content: ('Travel packing choices depend on trip length, airline restrictions, organization and personal needs. ').repeat(30),
      image: '/images/article.png',
    };
    const opportunities = buildContentClusterOpportunities({
      categories: [eligibleCategory], products: [eligible], guides: [eligibleGuide], posts: [eligiblePost],
    });
    expect(opportunities).toHaveLength(0);
  });
