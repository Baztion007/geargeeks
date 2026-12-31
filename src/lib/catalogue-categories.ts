import type { Category, Product } from '@/lib/types';

/** Recalculate category totals from the exact product set rendered by a catalogue hub. */
export function buildCatalogueCategories(categories: Category[], products: Product[]): Category[] {
  const counts = new Map<string, number>();
  for (const product of products) counts.set(product.categorySlug, (counts.get(product.categorySlug) ?? 0) + 1);
  return categories.map((category) => ({ ...category, productCount: counts.get(category.slug) ?? 0 }));
}
