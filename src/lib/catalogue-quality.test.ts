import { buildCatalogueQualityReport } from './catalogue-quality';

const report = buildCatalogueQualityReport({
  generatedAt: '2026-12-30T00:00:00.000Z',
  categories: [{ slug: 'travel', name: 'Travel', productCount: 5, image: '/images/travel.jpg' }, { slug: 'bad slug', name: '', image: 'http://unsafe.example/category.jpg' }],
  brands: [{ slug: 'anker', name: 'Anker', categories: ['travel', 'missing'], productCount: 9, logo: '/images/anker.jpg' }, { slug: 'bad brand', name: '', logo: 'javascript:alert(1)' }],
  products: [
    { id: 'same-id', slug: 'charger', title: 'Anker Charger', summary: 'A researched product overview.', fullReview: 'Research details and limitations.', whoIsItFor: 'Travelers.', whoShouldSkip: 'Minimalists.', specifications: { Model: 'A1' }, gallery: ['/images/charger.jpg'], categorySlug: 'travel', brandSlug: 'anker', merchant: 'amazon', asin: 'B012345678', rating: 4.5, image: '/images/charger.jpg', excerpt: 'A useful charger for travel and everyday carry.', features: { Capacity: '25,000mAh' }, pros: ['Small'], cons: ['Limited ports'], tags: ['travel'], relatedProducts: ['unknown'] },
    { id: 'same-id', slug: 'charger-copy', title: ' anker   charger ', categorySlug: 'missing', brandSlug: 'unknown', merchant: 'amazon', asin: 'B012345678', rating: 6, image: 'http://unsafe.example/image.jpg', affiliateUrl: 'https://notamazon.example/product', ratingBreakdown: { overall: 4, performance: 7, easeOfUse: 4, value: 4, buildQuality: 4, features: 4 }, tags: ['Audio', ' audio '] },
    { slug: 'fallback-item', title: '', categorySlug: 'travel', brandSlug: 'anker', merchant: 'amazon', asin: 'B0EXAMPLE12', image: '' },
    { slug: 'fallback-item', title: 'Duplicate slug', categorySlug: 'travel', brandSlug: 'anker', merchant: 'amazon', asin: 'B0EXAMPLE13', image: '/images/duplicate.jpg' },
    { slug: 'bad slug', title: 'Unknown merchant', categorySlug: 'travel', brandSlug: 'anker', merchant: 'unknown', image: '/images/item.jpg', relatedProducts: ['unknown', 'unknown'] },
  ],
});
const codes = new Set(report.issues.map((issue) => issue.code));
for (const code of [
  'duplicate-title', 'missing-category', 'missing-brand', 'duplicate-asin', 'rating-out-of-range',
  'rating-breakdown-out-of-range', 'invalid-image', 'missing-related-product', 'stale-category-count',
  'missing-brand-category', 'duplicate-slug', 'missing-title', 'missing-image', 'amazon-search-fallback',
  'invalid-affiliate-url', 'invalid-asin', 'invalid-slug-format', 'unknown-merchant', 'duplicate-related-product',
  'invalid-category-slug', 'missing-category-name', 'invalid-brand-slug', 'missing-brand-name',
  'duplicate-product-id', 'stale-brand-count', 'invalid-category-image', 'invalid-brand-image',
  'missing-excerpt', 'missing-features', 'missing-summary', 'missing-research-body',
  'missing-audience-guidance', 'missing-specifications', 'missing-gallery', 'missing-pros', 'missing-cons', 'missing-tags', 'duplicate-tags',
  'missing-research-sources', 'missing-model-identifier', 'rating-method-undocumented',
]) if (!codes.has(code)) throw new Error(`Catalogue quality audit missed ${code}`);
if (report.totals.errors < 8 || report.totals.warnings < 8 || report.totals.score >= 100) throw new Error('Catalogue quality totals or score are incorrect.');
if (report.byCode['amazon-search-fallback'] !== 2) throw new Error('Amazon fallback review count is incorrect.');
const empty = buildCatalogueQualityReport({ products: [], categories: [], brands: [] });
if (empty.totals.score !== 100 || empty.issues.length !== 0) throw new Error('An empty catalogue should have a clean baseline report.');
console.log('Catalogue quality tests passed.');
