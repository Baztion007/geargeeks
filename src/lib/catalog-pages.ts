import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/auto-seed';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import type { Product, Category, Brand } from '@/lib/types';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { buildCatalogueCategories } from '@/lib/catalogue-categories';

export { buildCatalogueBrands } from '@/lib/catalogue-brands';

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
      categories: buildCatalogueCategories((categoryRows.length ? categoryRows : staticCategories) as Category[], catalogueProducts),
      brands: catalogueBrands,
    };
  } catch {
    return {
      products: staticProducts,
      categories: buildCatalogueCategories(staticCategories, staticProducts),
      brands: buildCatalogueBrands(staticBrands, staticProducts),
    };
  }
}
