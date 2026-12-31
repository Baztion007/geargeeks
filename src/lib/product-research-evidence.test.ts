import { auditProductResearch } from './product-research-evidence';

const missing = auditProductResearch({ slug: 'missing-sources', title: 'Example product', rating: 4.5 });
const missingCodes = new Set(missing.map((item) => item.code));
for (const code of ['missing-research-sources', 'rating-method-undocumented']) {
  if (!missingCodes.has(code)) throw new Error(`Research audit missed ${code}`);
}

const researched = auditProductResearch({
  slug: 'researched-product',
  title: 'Researched product',
  rating: 4.2,
  ratingMethod: 'Weighted score from published specification checks and documented comparison criteria.',
  researchSources: [
    { label: 'Manufacturer specifications', url: 'https://example.com/specifications', supports: 'Dimensions and supported features', accessedAt: '2026-12-30' },
    { label: 'Independent review', url: 'https://review.example.org/product', supports: 'Observed limitations' },
  ],
  fullReview: 'This research-led overview compares published specifications and known limitations.',
});
if (researched.length !== 0) throw new Error('A complete, properly documented research record should pass.');

const invalid = auditProductResearch({
  slug: 'invalid-sources',
  title: 'Invalid product',
  researchSources: [
    { label: '', url: 'http://unsafe.example/item' },
    { label: 'Duplicate', url: 'https://example.com/specifications/' },
    { label: 'Duplicate again', url: 'https://example.com/specifications' },
  ],
  fullReview: 'We personally tested this product in our lab and found it excellent.',
});
const invalidCodes = new Set(invalid.map((item) => item.code));
for (const code of ['research-source-missing-label', 'research-source-invalid-url', 'duplicate-research-source', 'unsupported-hands-on-testing-claim']) {
  if (!invalidCodes.has(code)) throw new Error(`Research audit missed ${code}`);
}

const oneSource = auditProductResearch({
  slug: 'one-source',
  title: 'Single source product',
  researchSources: [{ label: 'Manufacturer', url: 'https://example.com', supports: 'Published specifications' }],
});
if (!oneSource.some((item) => item.code === 'limited-research-sources')) throw new Error('Single-source records should be flagged for corroboration.');
console.log('Product research evidence tests passed.');
