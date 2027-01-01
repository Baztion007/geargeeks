import { auditProductResearch } from './product-research-evidence';

const missing = auditProductResearch({ slug: 'missing-sources', title: 'Example product', rating: 4.5 });
const missingCodes = new Set(missing.map((item) => item.code));
for (const code of ['missing-research-sources', 'missing-model-identifier', 'rating-method-undocumented']) if (!missingCodes.has(code)) throw new Error('Research audit missed ' + code);

const researched = auditProductResearch({
  slug: 'researched-product', title: 'Researched product', modelIdentifier: 'MODEL-123', rating: 0,
  researchSources: [
    { label: 'Manufacturer specifications', url: 'https://example.com/specifications', supports: 'Dimensions and supported features', accessedAt: '2026-12-30', sourceType: 'manufacturer' },
    { label: 'Independent review', url: 'https://review.example.org/product', supports: 'Observed limitations', sourceType: 'independent' },
  ],
  fullReview: 'This research-led overview compares published specifications and known limitations.',
});
if (researched.length !== 0) throw new Error('A complete, properly documented research record should pass.');

const invalid = auditProductResearch({
  slug: 'invalid-sources', title: 'Invalid product', modelIdentifier: 'MODEL-456',
  researchSources: [
    { label: '', url: 'http://unsafe.example/item', sourceType: 'manufacturer' },
    { label: 'Duplicate', url: 'https://example.com/specifications/', sourceType: 'manufacturer' },
    { label: 'Duplicate again', url: 'https://example.com/specifications', sourceType: 'retailer' },
    { label: 'Bad type', url: 'https://example.com/other', sourceType: 'made-up' as 'manufacturer' },
  ],
  fullReview: 'We personally tested this product in our lab and found it excellent.',
});
const invalidCodes = new Set(invalid.map((item) => item.code));
for (const code of ['research-source-missing-label', 'research-source-invalid-url', 'duplicate-research-source', 'unsupported-hands-on-testing-claim', 'research-source-invalid-type', 'missing-independent-corroboration']) if (!invalidCodes.has(code)) throw new Error('Research audit missed ' + code);

const oneSource = auditProductResearch({ slug: 'one-source', title: 'Single source product', modelIdentifier: 'MODEL-789', researchSources: [{ label: 'Manufacturer', url: 'https://example.com', supports: 'Published specifications', sourceType: 'manufacturer' }] });
if (!oneSource.some((item) => item.code === 'limited-research-sources')) throw new Error('Single-source records should be flagged for corroboration.');
const noPrimary = auditProductResearch({ slug: 'retailer-only', title: 'Retailer-only source', modelIdentifier: 'MODEL-999', researchSources: [{ label: 'Retailer listing', url: 'https://shop.example.com/item', supports: 'Retailer product listing', sourceType: 'retailer' }] });
if (!noPrimary.some((item) => item.code === 'missing-manufacturer-source')) throw new Error('Retailer-only evidence must request manufacturer documentation.');
const invalidDate = auditProductResearch({ slug: 'bad-date', title: 'Bad date', modelIdentifier: 'MODEL-1', researchSources: [{ label: 'Manufacturer', url: 'https://example.com', supports: 'Specs', sourceType: 'manufacturer', accessedAt: '2026-02-30' }] });
if (!invalidDate.some((item) => item.code === 'research-source-invalid-access-date')) throw new Error('Impossible calendar dates must be rejected.');
console.log('Product research evidence tests passed.');

const stale = auditProductResearch({
  slug: 'stale-source', title: 'Stale source product', modelIdentifier: 'MODEL-STALE',
  researchSources: [{ label: 'Manufacturer', url: 'https://example.com/specs', supports: 'Specifications', accessedAt: '2024-01-01', sourceType: 'manufacturer' }],
}, '2027-01-01T00:00:00.000Z');
if (!stale.some((item) => item.code === 'stale-research-source')) throw new Error('Old product references should be flagged for re-verification.');

const disclaimer = auditProductResearch({
  slug: 'research-disclaimer', title: 'Research disclaimer',
  fullReview: 'This is not a report of hands-on testing and does not claim personal use by GearGeekz.',
});
if (disclaimer.some((item) => item.code === 'unsupported-hands-on-testing-claim')) throw new Error('Explicit no-testing disclaimers must not be flagged as hands-on claims.');
