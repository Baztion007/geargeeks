import { getProductResearchBackfills } from './product-research-backfill';

const result = getProductResearchBackfills([
  { slug: 'existing', modelIdentifier: '', researchSources: '[{"label":"Editorial source","url":"https://example.com/existing","supports":"Existing note","sourceType":"independent"}]' },
  { slug: 'already-complete', modelIdentifier: 'SKU-1', researchSources: [{ label: 'Existing manufacturer', url: 'https://example.com/specs', supports: 'Existing specs', sourceType: 'manufacturer' }] },
  { slug: 'not-in-catalogue', modelIdentifier: '', researchSources: [] },
], [
  { slug: 'existing', modelIdentifier: 'SKU-1', researchSources: [{ label: 'Manufacturer', url: 'https://example.com/specs', supports: 'Published specs', sourceType: 'manufacturer' }, { label: 'Duplicate URL', url: 'https://example.com/existing/', supports: 'Duplicate', sourceType: 'retailer' }] },
  { slug: 'already-complete', modelIdentifier: 'SKU-2', researchSources: [{ label: 'Duplicate', url: 'https://example.com/specs/', supports: 'New wording', sourceType: 'support' }] },
]);
if (result.length !== 1) throw new Error('Only products with genuinely missing research metadata should be updated.');
if (result[0].slug !== 'existing' || result[0].modelIdentifier !== 'SKU-1') throw new Error('Missing model identity should be backfilled without changing the slug.');
if (result[0].researchSources?.length !== 2) throw new Error('Existing editorial sources should be preserved and only unique static URLs appended.');
if (result[0].researchSources?.[0].label !== 'Editorial source') throw new Error('Existing source records must retain their order and content.');
if (result[0].researchSources?.[1].sourceType !== 'manufacturer') throw new Error('Source classification must survive backfill.');
console.log('Product research backfill tests passed.');
