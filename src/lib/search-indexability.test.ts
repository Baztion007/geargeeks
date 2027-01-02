import type { BlogPost, Brand, BuyingGuide, Category, Product } from '@/lib/types';
import {
  buildSearchIndexabilityReport,
  getProductIndexabilityReasons,
  getSearchIndexableBlogPosts,
  getSearchIndexableBrands,
  getSearchIndexableCategories,
  getSearchIndexableGuides,
  getSearchIndexableProducts,
  mergeCatalogueRecordsBySlug,
} from './search-indexability';

const longText = Array.from({ length: 110 }, (_, index) => `useful product detail ${index}`).join(' ');
const product: Product = {
  id: 'p1', slug: 'travel-power-bank', title: 'Travel Power Bank 20K',
  image: '/images/power-bank.jpg', gallery: ['/images/power-bank.jpg'],
  excerpt: 'A detailed product overview with enough context to help compare this travel charging option.',
  category: 'Travel Gear', categorySlug: 'travel-gear', subcategory: 'Power',
  brand: 'Example Brand', brandSlug: 'example-brand',
  features: { Capacity: '20,000 mAh', Output: 'USB-C Power Delivery' },
  pros: ['Portable format'], cons: ['Confirm airline rules'],
  rating: 0, ratingBreakdown: { overall: 0, performance: 0, easeOfUse: 0, value: 0, buildQuality: 0, features: 0 },
  asin: 'B012345678', merchant: 'amazon', tags: ['travel', 'charging'],
  updatedAt: '2026-12-31', publishedAt: '2026-01-01', authorSlug: 'editor',
  reviewStatus: 'updated', bestFor: ['Travel'], summary: longText,
  fullReview: longText, whoIsItFor: 'Travellers comparing portable charging options.',
  whoShouldSkip: 'People who do not need a portable battery.',
  specifications: { Capacity: '20,000 mAh' }, relatedProducts: [],
};
const duplicate = { ...product, id: 'p2', slug: 'travel-power-bank-copy' };
const thin = { ...product, id: 'p3', slug: 'thin-product', summary: '', fullReview: '' };
const unknownBrand = { ...product, id: 'p4', slug: 'unknown-brand-product', brand: 'Unknown', brandSlug: 'unknown', asin: 'B012345679' };

const eligibleProducts = getSearchIndexableProducts([product, duplicate, thin, unknownBrand]);
if (eligibleProducts.length !== 1 || eligibleProducts[0].slug !== product.slug) {
  throw new Error('Search indexability should keep one complete canonical product and exclude thin, placeholder-brand and duplicate-ASIN records.');
}
if (!getProductIndexabilityReasons(thin).some((reason) => reason.includes('Research summary'))) {
  throw new Error('Thin product exclusions should explain which editorial fields are missing.');
}

const categories: Category[] = [
  { id: 'c1', slug: 'travel-gear', name: 'Travel Gear', description: 'Research-led travel products and useful buying information for different trips.', image: '/images/travel.jpg', productCount: 1 },
  { id: 'c2', slug: 'empty-category', name: 'Empty Category', description: 'A category with no currently eligible catalogue inventory and useful details.', image: '/images/empty.jpg', productCount: 0 },
];
const brands: Brand[] = [
  { slug: 'example-brand', name: 'Example Brand', logo: '', description: 'Browse detailed product research and practical comparison notes for this brand.', categories: ['travel-gear'], productCount: 1 },
  { slug: 'unknown', name: 'Unknown', logo: '', description: 'Placeholder brand record.', categories: [], productCount: 1 },
];
if (getSearchIndexableCategories(categories, [product]).map((entry) => entry.slug).join() !== 'travel-gear') {
  throw new Error('Only categories with eligible products should be included.');
}
if (getSearchIndexableBrands(brands, [product]).map((entry) => entry.slug).join() !== 'example-brand') {
  throw new Error('Only real brands with eligible products should be included.');
}

const guide: BuyingGuide = {
  id: 'g1', slug: 'travel-power-guide', title: 'How to Compare Travel Power Banks',
  excerpt: 'A practical guide to comparing portable charging options for travel.',
  image: '/images/guide.jpg', category: 'Travel Gear', categorySlug: 'travel-gear',
  guideType: 'best-products', introduction: longText, recommendedProducts: [product.slug],
  comparisonData: [], decisionGuide: [], faq: [], updatedAt: '2026-12-31', authorSlug: 'editor', readingTime: 5,
};
const orphanGuide = { ...guide, id: 'g2', slug: 'orphan-guide', recommendedProducts: ['missing-product'] };
if (getSearchIndexableGuides([guide, orphanGuide], [product]).map((entry) => entry.slug).join() !== guide.slug) {
  throw new Error('Guides without an eligible product reference should be excluded.');
}

const article: BlogPost = {
  id: 'a1', slug: 'travel-charging-basics', title: 'Travel Charging Basics',
  excerpt: 'A practical overview of charging considerations for international trips.',
  image: '/images/article.jpg', category: 'Travel Gear', content: longText,
  publishedAt: '2026-01-01', updatedAt: '2026-12-31', authorSlug: 'editor',
  tags: ['travel'], readingTime: 4,
};
const thinArticle = { ...article, id: 'a2', slug: 'thin-article', content: 'A very short post.' };
if (getSearchIndexableBlogPosts([article, thinArticle]).map((entry) => entry.slug).join() !== article.slug) {
  throw new Error('Thin database articles should not enter the search sitemap.');
}

const merged = mergeCatalogueRecordsBySlug(
  [{ slug: 'travel-gear', name: 'Old Name' }],
  [{ slug: 'travel-gear', name: 'Current Name' }, { slug: 'new-category', name: 'New Category' }],
);
if (merged.length !== 2 || merged.find((entry) => entry.slug === 'travel-gear')?.name !== 'Current Name') {
  throw new Error('Live records should enrich static records without duplicating canonical slugs.');
}
const staticFallback = mergeCatalogueRecordsBySlug([{ slug: 'fallback-category', name: 'Static fallback' }], []);
if (staticFallback.length !== 1 || staticFallback[0].name !== 'Static fallback') {
  throw new Error('Public catalogue reads must retain static fallback records when the database is empty or unavailable.');
}

const report = buildSearchIndexabilityReport({
  products: [product, thin, unknownBrand], categories, brands, guides: [guide, orphanGuide], posts: [article, thinArticle],
});
if (report.totals.excluded === 0 || !report.excluded.some((entry) => entry.slug === 'empty-category')) {
  throw new Error('The admin report should explain excluded product, category, brand, guide and article URLs.');
}
console.log('Search indexability policy, deduplication, sitemap eligibility and diagnostics tests passed.');
