import { NextRequest, NextResponse } from 'next/server';
import sitemap from '@/app/sitemap';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts as staticPosts } from '@/data/blog-posts';
import { campaignPages } from '@/data/campaign-pages';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { buildInternalDiscoveryGraph } from '@/lib/internal-discovery-graph';
import { buildRuntimeDiscoveryAudit } from '@/lib/runtime-discovery-audit';
import { mergeCatalogueRecordsBySlug } from '@/lib/search-indexability';
import { SITE_URL } from '@/lib/site-config';
import { requireAdminSession } from '@/lib/require-admin-session';
import type { BlogPost, Brand, Category, Product } from '@/lib/types';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0' };

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;

  const [productResult, categoryResult, brandResult, postResult] = await Promise.allSettled([
    db.product.findMany(),
    db.categoryDB.findMany(),
    db.brandDB.findMany(),
    db.blogPost.findMany(),
  ]);
  const database = {
    products: productResult.status === 'fulfilled',
    categories: categoryResult.status === 'fulfilled',
    brands: brandResult.status === 'fulfilled',
    articles: postResult.status === 'fulfilled',
  };
  try {
    const products = mergeCatalogueRecordsBySlug(
      staticProducts,
      productResult.status === 'fulfilled' ? productResult.value as unknown as Product[] : [],
    ) as Product[];
    const categories = mergeCatalogueRecordsBySlug(
      staticCategories,
      categoryResult.status === 'fulfilled' ? categoryResult.value as unknown as Category[] : [],
    ) as Category[];
    const brands = mergeCatalogueRecordsBySlug(
      staticBrands,
      brandResult.status === 'fulfilled' ? brandResult.value as unknown as Brand[] : [],
    ) as Brand[];
    const posts = mergeCatalogueRecordsBySlug(
      staticPosts,
      postResult.status === 'fulfilled' ? postResult.value as unknown as BlogPost[] : [],
    ) as BlogPost[];
    const catalogueBrands = buildCatalogueBrands(brands, products);
    const graph = buildInternalDiscoveryGraph({
      products, categories, brands: catalogueBrands, guides: buyingGuides, posts,
    });
    const entries = await sitemap();
    const report = buildRuntimeDiscoveryAudit({
      siteUrl: SITE_URL,
      graph,
      sitemapUrls: entries.map(entry => typeof entry.url === 'string' ? entry.url : String(entry.url)),
      knownStaticPaths: [
        '/blog', '/products', '/guides', '/campaigns', '/categories', '/brands', '/site-map',
        ...campaignPages.map(page => '/campaigns/' + page.slug),
      ],
    });
    return NextResponse.json({
      ...report,
      database,
      databaseComplete: Object.values(database).every(Boolean),
      databaseWarnings: Object.entries(database)
        .filter(([, available]) => !available)
        .map(([source]) => source + ' query failed; static fallback data was used for that source.'),
      scope: 'Runtime sitemap versus modeled application discovery graph; not a Googlebot crawl or Search Console inspection.',
      campaignPagesModeled: campaignPages.length,
    }, { headers });
  } catch (error) {
    console.error('[discovery-audit] Runtime audit failed:', error);
    return NextResponse.json({
      error: 'Runtime discovery audit failed.',
      database,
      databaseComplete: Object.values(database).every(Boolean),
    }, { status: 503, headers });
  }
}
