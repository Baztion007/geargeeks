import { strict as assert } from 'node:assert';
import { products } from '@/data/products';
import { hasIndexableBrandInventory, hasIndexableCategoryInventory } from './catalogue-route-indexability';

assert.equal(hasIndexableCategoryInventory(products, 'travel'), products.some((product) => product.categorySlug === 'travel' && product.slug), 'Travel inventory must be detected from indexable catalogue records.');
assert.equal(hasIndexableCategoryInventory(products, 'not-a-real-category'), false, 'Unknown categories must not be promoted by unrelated inventory.');
assert.equal(hasIndexableBrandInventory(products, 'unknown'), false, 'The unknown brand hub must remain non-indexable.');
assert.equal(hasIndexableBrandInventory(products, 'not-a-real-brand'), false, 'Unknown brands must not be promoted by unrelated inventory.');
for (const product of products) {
  if (product.brandSlug) {
    assert.equal(
      hasIndexableBrandInventory(products, product.brandSlug),
      products.some((candidate) => candidate.brandSlug === product.brandSlug && candidate.slug),
      `Brand inventory for ${product.brandSlug} must be derived from indexable products.`,
    );
  }
}
console.log('Catalogue route indexability tests passed.');
