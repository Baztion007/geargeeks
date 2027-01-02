import type { Product } from '@/lib/types';
import { isSearchIndexableProduct } from '@/lib/search-indexability';

/** Check inventory against the already-loaded merged catalogue snapshot. */
export function hasIndexableCategoryInventory(products: Product[], slug: string): boolean {
  return products.some((product) => isSearchIndexableProduct(product) && product.categorySlug === slug);
}

/** Unknown-brand pages are never promoted to indexable by inventory alone. */
export function hasIndexableBrandInventory(products: Product[], slug: string): boolean {
  return slug !== 'unknown' && products.some((product) => isSearchIndexableProduct(product) && product.brandSlug === slug);
}
