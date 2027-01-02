import { strict as assert } from 'node:assert';
import { products } from '@/data/products';
import { isSearchIndexableProduct } from '@/lib/search-indexability';
import { hasIndexableBrandInventory, hasIndexableCategoryInventory } from './catalogue-route-indexability';

const eligible = products.filter(isSearchIndexableProduct);
assert.equal(hasIndexableCategoryInventory(products, 'travel'), eligible.some((product) => product.categorySlug === 'travel'), 'Travel inventory must be detected from indexable catalogue records.');
assert.equal(hasIndexableCategoryInventory(products, 'not-a-real-category'), false, 'Unknown categories must not be promoted by unrelated inventory.');
assert.equal(hasIndexableBrandInventory(products, 'unknown'), false, 'The unknown brand hub must remain non-indexable.');
assert.equal(hasIndexableBrandInventory(products, 'not-a-real-brand'), false, 'Unknown brands must not be promoted by unrelated inventory.');
for (const brandSlug of new Set(eligible.map((product) => product.brandSlug).filter(Boolean))) {
  assert.equal(
    hasIndexableBrandInventory(products, brandSlug as string),
    eligible.some((candidate) => candidate.brandSlug === brandSlug),
    `Brand inventory for ${brandSlug} must be derived from indexable products.`,
  );
}
console.log('Catalogue route indexability tests passed.');
