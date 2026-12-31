import { strict as assert } from 'node:assert';
import { buildCatalogueCategories } from './catalogue-categories';
import type { Category, Product } from './types';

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
console.log('Catalogue category count tests passed.');
