import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts as staticPosts } from '@/data/blog-posts';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { requireAdminSession } from '@/lib/require-admin-session';
import {
  buildSearchIndexabilityReport,
  mergeCatalogueRecordsBySlug,
} from '@/lib/search-indexability';
import type { BlogPost, Brand, Category, Product } from '@/lib/types';

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;

  try {
    const [productResult, categoryResult, brandResult, postResult] = await Promise.allSettled([
      db.product.findMany(),
      db.categoryDB.findMany(),
      db.brandDB.findMany(),
      db.blogPost.findMany(),
    ]);
    const allProducts = mergeCatalogueRecordsBySlug(
      staticProducts,
      productResult.status === 'fulfilled' ? productResult.value as unknown as Product[] : [],
    ) as Product[];
    const allCategories = mergeCatalogueRecordsBySlug(
      staticCategories,
      categoryResult.status === 'fulfilled' ? categoryResult.value as unknown as Category[] : [],
    ) as Category[];
    const allBrands = mergeCatalogueRecordsBySlug(
      staticBrands,
      brandResult.status === 'fulfilled' ? brandResult.value as unknown as Brand[] : [],
    ) as Brand[];
    const catalogueBrands = buildCatalogueBrands(allBrands, allProducts);
    const allPosts = mergeCatalogueRecordsBySlug(
      staticPosts,
      postResult.status === 'fulfilled' ? postResult.value as unknown as BlogPost[] : [],
    ) as BlogPost[];

    return NextResponse.json(buildSearchIndexabilityReport({
      products: allProducts,
      categories: allCategories,
      brands: catalogueBrands,
      guides: buyingGuides,
      posts: allPosts,
    }), { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch {
    return NextResponse.json({ error: 'Search indexability report is temporarily unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    });
  }
}
