import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/auto-seed';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import type { Product, Category, Brand } from '@/lib/types';

/**
 * Build neutral catalogue brand records only where a product references a brand
 * that has no curated brand entry. No founding dates, locations, logos, or
 * official URLs are inferred.
 */
export function buildCatalogueBrands(
  knownBrands: Brand[],
  catalogueProducts: Pick<Product, 'brandSlug' | 'brand' | 'categorySlug'>[],
): Brand[] {
  const result = new Map(knownBrands.map((brand) => [brand.slug, brand]));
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

/** Load live catalogue records for server-rendered catalogue hubs. */
export async function getCatalogHubData(): Promise<{ products: Product[]; categories: Category[]; brands: Brand[] }> {
  try {
    await ensureSeeded();
    const [productRows, categoryRows, brandRows] = await Promise.all([
      db.product.findMany({ orderBy: { title: 'asc' } }),
      db.categoryDB.findMany({ orderBy: { name: 'asc' } }),
      db.brandDB.findMany({ orderBy: { name: 'asc' } }),
    ]);
    const catalogueProducts = (productRows.length ? productRows : staticProducts) as Product[];
    const catalogueBrands = buildCatalogueBrands(
      (brandRows.length ? brandRows : staticBrands) as Brand[],
      catalogueProducts,
    );
    return {
      products: catalogueProducts,
      categories: (categoryRows.length ? categoryRows : staticCategories) as Category[],
      brands: catalogueBrands,
    };
  } catch {
    return {
      products: staticProducts,
      categories: staticCategories,
      brands: buildCatalogueBrands(staticBrands, staticProducts),
    };
  }
}
