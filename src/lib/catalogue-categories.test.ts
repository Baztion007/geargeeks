import { strict as assert } from 'node:assert';
import { buildCatalogueCategories } from './catalogue-categories';
import type { Category, Product } from './types';
import { categories as liveCategoryRecords } from '../data/categories';
import { products as liveProductRecords } from '../data/products';

const categories = [
  { id: '1', slug: 'travel', name: 'Travel', description: 'Travel gear.', image: '/travel.jpg', productCount: 99 },
  { id: '2', slug: 'audio', name: 'Audio', description: 'Audio gear.', image: '/audio.jpg', productCount: 99 },
] as Category[];
const products = [
  { categorySlug: 'travel' }, { categorySlug: 'travel' }, { categorySlug: 'audio' },
] as unknown as Product[];
const result = buildCatalogueCategories(categories, products);
assert.deepEqual(result.map((item) => item.productCount), [2, 1], 'Counts must reflect the actual product records.');
assert.equal(buildCatalogueCategories(categories, [products[0]])[1].productCount, 0, 'Empty categories must show zero, not stale counts.');
assert.equal(categories[0].productCount, 99, 'The helper must not mutate its input records.');
const liveCounts = buildCatalogueCategories(liveCategoryRecords, liveProductRecords);
for (const category of liveCounts) {
  const expected = liveProductRecords.filter((product) => product.categorySlug === category.slug).length;
  assert.equal(category.productCount, expected, `Live count for ${category.slug} must match the catalogue records.`);
}
assert.equal(liveCounts.some((category) => category.slug === 'kitchen-and-dining'), false, 'Do not expose an empty Kitchen & Dining category without real catalogue inventory.');
assert.equal(liveProductRecords.every((product) => liveCategoryRecords.some((category) => category.slug === product.categorySlug)), true, 'Every product must resolve to a published category hub.');
console.log('Catalogue category count tests passed.');
