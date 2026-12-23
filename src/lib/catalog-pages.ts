import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/auto-seed';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import type { Product, Category, Brand } from '@/lib/types';

/** Load live catalogue records for server-rendered catalogue hubs. */
export async function getCatalogHubData(): Promise<{ products: Product[]; categories: Category[]; brands: Brand[] }> {
  try {
    await ensureSeeded();
    const [productRows, categoryRows, brandRows] = await Promise.all([
      db.product.findMany({ orderBy: { title: 'asc' } }),
      db.categoryDB.findMany({ orderBy: { name: 'asc' } }),
      db.brandDB.findMany({ orderBy: { name: 'asc' } }),
    ]);
    return {
      products: (productRows.length ? productRows : staticProducts) as Product[],
      categories: (categoryRows.length ? categoryRows : staticCategories) as Category[],
      brands: (brandRows.length ? brandRows : staticBrands) as Brand[],
    };
  } catch {
    return { products: staticProducts, categories: staticCategories, brands: staticBrands };
  }
}
