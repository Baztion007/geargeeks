import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/auto-seed';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { blogPosts as staticBlogPosts } from '@/data/blog-posts';
import type { Product, Category, Brand, BlogPost } from '@/lib/types';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { buildCatalogueCategories } from '@/lib/catalogue-categories';
import { mergeCatalogueRecordsBySlug } from '@/lib/search-indexability';

export { buildCatalogueBrands } from '@/lib/catalogue-brands';

/** Load live catalogue records for server-rendered catalogue hubs. */
export async function getCatalogHubData(): Promise<{ products: Product[]; categories: Category[]; brands: Brand[]; blogPosts: BlogPost[] }> {
  try {
    await ensureSeeded();
    const [productRows, categoryRows, brandRows, blogRows] = await Promise.all([
      db.product.findMany({ orderBy: { title: 'asc' } }),
      db.categoryDB.findMany({ orderBy: { name: 'asc' } }),
      db.brandDB.findMany({ orderBy: { name: 'asc' } }),
      db.blogPost.findMany({ orderBy: { publishedAt: 'desc' } }),
    ]);
    const catalogueProducts = mergeCatalogueRecordsBySlug(staticProducts, productRows as unknown as Product[]) as Product[];
    const catalogueCategories = mergeCatalogueRecordsBySlug(staticCategories, categoryRows as unknown as Category[]) as Category[];
    const catalogueBrandRecords = mergeCatalogueRecordsBySlug(staticBrands, brandRows as unknown as Brand[]) as Brand[];
    const catalogueBlogPosts = mergeCatalogueRecordsBySlug(staticBlogPosts, blogRows as unknown as BlogPost[]) as BlogPost[];
    const catalogueBrands = buildCatalogueBrands(
      catalogueBrandRecords,
      catalogueProducts,
    );
    return {
      products: catalogueProducts,
      categories: buildCatalogueCategories(catalogueCategories, catalogueProducts),
      brands: catalogueBrands,
      blogPosts: catalogueBlogPosts,
    };
  } catch {
    return {
      products: staticProducts,
      categories: buildCatalogueCategories(staticCategories, staticProducts),
      brands: buildCatalogueBrands(staticBrands, staticProducts),
      blogPosts: staticBlogPosts,
    };
  }
}
