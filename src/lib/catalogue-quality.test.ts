import { buildCatalogueQualityReport } from './catalogue-quality';
const report = buildCatalogueQualityReport({
  generatedAt: '2026-12-30T00:00:00.000Z',
  categories: [{ slug: 'travel', name: 'Travel', productCount: 4 }],
  brands: [{ slug: 'anker', name: 'Anker', categories: ['travel', 'missing'] }],
  products: [
    { slug: 'charger', title: 'Anker Charger', categorySlug: 'travel', brandSlug: 'anker', merchant: 'amazon', asin: 'B012345678', rating: 4.5, image: '/images/charger.jpg', relatedProducts: ['unknown'] },
    { slug: 'charger-copy', title: ' anker   charger ', categorySlug: 'missing', brandSlug: 'unknown', merchant: 'amazon', asin: 'B012345678', rating: 6, image: 'http://unsafe.example/image.jpg', ratingBreakdown: { build: 7 } },
  ],
});
const codes = new Set(report.issues.map((issue) => issue.code));
for (const code of ['duplicate-title', 'missing-category', 'missing-brand', 'duplicate-asin', 'rating-out-of-range', 'rating-breakdown-out-of-range', 'invalid-image', 'missing-related-product', 'stale-category-count', 'missing-brand-category']) {
  if (!codes.has(code)) throw new Error(`Catalogue quality audit missed ${code}`);
}
if (report.totals.errors !== 3 || report.totals.warnings < 5 || report.totals.score >= 100) throw new Error('Catalogue quality totals or score are incorrect.');
console.log('Catalogue quality tests passed.');
