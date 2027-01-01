import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/auto-seed';
import { products } from '@/data/products';
import { blogPosts } from '@/data/blog-posts';
import type { BlogPost, Product } from '@/lib/types';
import { getProductIndexabilityReasons, getSearchIndexableBlogPosts, getSearchIndexableProducts } from '@/lib/search-indexability';
import { requireAdminSession } from '@/lib/require-admin-session';
import { readBoundedJson } from '@/lib/api-request-guard';
import { buildContentSyncReport, getSafeContentSyncPatch } from '@/lib/content-source-sync';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const unauthorized = await requireAdminSession(req);
  if (unauthorized) return unauthorized;
  try {
    await ensureSeeded();
    const [databaseProducts, databaseArticles] = await Promise.all([
      db.product.findMany(),
      db.blogPost.findMany(),
    ]);
    const sourceProductSlugs = new Set(products.map(row => row.slug));
    const sourceArticleSlugs = new Set(blogPosts.map(row => row.slug));
    const databaseOnlyProducts = databaseProducts.filter(row => !sourceProductSlugs.has(String(row.slug))) as unknown as Product[];
    const databaseOnlyArticles = databaseArticles.filter(row => !sourceArticleSlugs.has(String(row.slug))) as unknown as BlogPost[];
    const indexableDatabaseOnlyProducts = new Set(getSearchIndexableProducts(databaseOnlyProducts).map(row => row.slug));
    const indexableDatabaseOnlyArticles = new Set(getSearchIndexableBlogPosts(databaseOnlyArticles).map(row => row.slug));
    const findings = buildContentSyncReport({
      products: products as unknown as Array<Record<string, unknown>>,
      databaseProducts,
      articles: blogPosts as unknown as Array<Record<string, unknown>>,
      databaseArticles,
      managedProductSlugs: databaseProducts.filter(row => row.contentOrigin === 'static').map(row => String(row.slug)),
      managedArticleSlugs: databaseArticles.filter(row => row.contentOrigin === 'static').map(row => String(row.slug)),
    });
    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      totals: {
        products: findings.filter(row => row.entity === 'product').length,
        articles: findings.filter(row => row.entity === 'article').length,
        conflicts: findings.filter(row => row.status === 'conflict').length,
        sourceNewer: findings.filter(row => row.status === 'source-newer').length,
        sourceOnly: findings.filter(row => row.status === 'source-only').length,
        databaseOnly: findings.filter(row => row.status === 'database-only').length,
        databaseOnlyProducts: findings.filter(row => row.entity === 'product' && row.status === 'database-only').length,
        databaseOnlyArticles: findings.filter(row => row.entity === 'article' && row.status === 'database-only').length,
        inSync: findings.filter(row => row.status === 'in-sync').length,
      },
      findings,
      sitemapReview: {
        databaseOnlyProducts: {
          total: databaseOnlyProducts.length,
          indexableCandidates: indexableDatabaseOnlyProducts.size,
          excluded: databaseOnlyProducts.filter(row => !indexableDatabaseOnlyProducts.has(row.slug)).map(row => ({ slug: row.slug, title: row.title, reasons: getProductIndexabilityReasons(row as unknown as Partial<Product>) })),
        },
        databaseOnlyArticles: {
          total: databaseOnlyArticles.length,
          indexableCandidates: indexableDatabaseOnlyArticles.size,
          excluded: databaseOnlyArticles.filter(row => !indexableDatabaseOnlyArticles.has(row.slug)).map(row => ({ slug: row.slug, title: row.title, reasons: ['Article needs a valid title, summary and at least 150 words of useful content.'] })),
        },
      },
      safeAutomaticPolicy: 'Only rows marked contentOrigin=static are refreshed automatically. Legacy/admin rows are reported and require an explicit per-slug reconciliation request.',
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('[content-sync] Audit failed:', error);
    return NextResponse.json({ error: 'Content synchronization audit failed.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = await requireAdminSession(req);
  if (unauthorized) return unauthorized;
  const parsed = await readBoundedJson<Record<string, unknown>>(req, 16384);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const productSlugs = Array.isArray(body.productSlugs) ? body.productSlugs.filter((value): value is string => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)).slice(0, 100) : [];
  const articleSlugs = Array.isArray(body.articleSlugs) ? body.articleSlugs.filter((value): value is string => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)).slice(0, 100) : [];
  if (!productSlugs.length && !articleSlugs.length) {
    return NextResponse.json({ error: 'Provide at least one productSlugs or articleSlugs entry.' }, { status: 400 });
  }
  if (body.confirmLegacyOverwrite !== true) {
    return NextResponse.json({ error: 'Explicit confirmation is required before reconciling legacy/admin content.' }, { status: 409 });
  }

  await ensureSeeded();
  const productBySlug = new Map(products.map(product => [product.slug, product]));
  const articleBySlug = new Map(blogPosts.map(post => [post.slug, post]));
  const result = { productsUpdated: 0, articlesUpdated: 0, skipped: [] as string[] };
  for (const slug of productSlugs) {
    const source = productBySlug.get(slug);
    const existing = await db.product.findUnique({ where: { slug } });
    if (!source || !existing) { result.skipped.push('product:' + slug); continue; }
    const patch = getSafeContentSyncPatch(source as unknown as Record<string, unknown>, 'product');
    await db.product.update({ where: { slug }, data: { ...patch, contentOrigin: 'static' } });
    result.productsUpdated++;
  }
  for (const slug of articleSlugs) {
    const source = articleBySlug.get(slug);
    const existing = await db.blogPost.findUnique({ where: { slug } });
    if (!source || !existing) { result.skipped.push('article:' + slug); continue; }
    const patch = getSafeContentSyncPatch(source as unknown as Record<string, unknown>, 'article');
    await db.blogPost.update({ where: { slug }, data: { ...patch, contentOrigin: 'static' } });
    result.articlesUpdated++;
  }
  return NextResponse.json({ message: 'Selected records reconciled to the current repository content.', result }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
}
