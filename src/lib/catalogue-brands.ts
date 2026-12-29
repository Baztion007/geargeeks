import type { Brand, Product } from '@/lib/types';

/**
 * Build neutral catalogue brand records only where a product references a brand
 * that has no curated brand entry. No founding dates, locations, logos, or
 * official URLs are inferred.
 */
export function buildCatalogueBrands(
  knownBrands: Brand[],
  catalogueProducts: Pick<Product, 'brandSlug' | 'brand' | 'categorySlug'>[],
): Brand[] {
  const result = new Map<string, Brand>(knownBrands.map((brand) => [brand.slug, brand] as const));
  const grouped = new Map<string, typeof catalogueProducts>();

  for (const product of catalogueProducts) {
    const slug = product.brandSlug?.trim();
    const name = product.brand?.trim();
    if (!slug || !name || result.has(slug)) continue;
    const group = grouped.get(slug) ?? [];
    group.push(product);
    grouped.set(slug, group);
  }

  for (const [slug, items] of grouped) {
    const name = items[0].brand.trim();
    result.set(slug, {
      slug,
      name,
      logo: '',
      description: `Browse product information and research notes for ${name} products currently listed in the GearGeekz catalogue.`,
      categories: [...new Set(items.map((item) => item.categorySlug).filter(Boolean))],
      productCount: items.length,
    });
  }

  return [...result.values()];
}
