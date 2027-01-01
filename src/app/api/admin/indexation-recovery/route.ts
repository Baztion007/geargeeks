import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts as staticPosts } from '@/data/blog-posts';
import { brands as staticBrands } from '@/data/brands';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { buildInternalDiscoveryGraph } from '@/lib/internal-discovery-graph';
import { buildIndexationRecoveryQueue, classifyIndexationStatus, normalizeInspectionImport } from '@/lib/indexation-recovery';
import { buildSearchIndexabilityReport } from '@/lib/search-indexability';
import { ensureIndexationSchema } from '@/lib/indexation-schema';
import { requireAdminSession } from '@/lib/require-admin-session';
import { SITE_URL } from '@/lib/site-config';
import type { BlogPost, Brand, Category, Product } from '@/lib/types';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };
const MAX_IMPORT_BYTES = 262144;

function merge<T extends { slug: string }>(a: T[], b: T[]): T[] {
  const records = new Map<string, T>();
  for (const item of [...a, ...b]) records.set(item.slug, { ...records.get(item.slug), ...item });
  return [...records.values()];
}

async function buildGraph() {
  const [productResult, categoryResult, brandResult, postResult] = await Promise.allSettled([
    db.product.findMany(), db.categoryDB.findMany(), db.brandDB.findMany(), db.blogPost.findMany(),
  ]);
  const allProducts = merge(staticProducts, productResult.status === 'fulfilled' ? productResult.value as unknown as Product[] : []);
  const allCategories = merge(staticCategories, categoryResult.status === 'fulfilled' ? categoryResult.value as unknown as Category[] : []);
  const allBrands = merge(staticBrands, brandResult.status === 'fulfilled' ? brandResult.value as unknown as Brand[] : []);
  const allPosts = merge(staticPosts, postResult.status === 'fulfilled' ? postResult.value as unknown as BlogPost[] : []);
  const catalogueBrands = buildCatalogueBrands(allBrands, allProducts);
  return {
    graph: buildInternalDiscoveryGraph({
      products: allProducts, categories: allCategories,
      brands: catalogueBrands,
      guides: buyingGuides, posts: allPosts,
    }),
    indexability: buildSearchIndexabilityReport({
      products: allProducts, categories: allCategories, brands: catalogueBrands,
      guides: buyingGuides, posts: allPosts,
    }),
  };
}

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  try {
    await ensureIndexationSchema();
    const [catalogue, inspections, history] = await Promise.all([
      buildGraph(),
      db.$queryRaw<Array<Record<string, unknown>>>('SELECT path, coverageState, verdict, indexingState, robotsTxtState, pageFetchState, lastCrawlTime, googleCanonical, userCanonical, sitemap, inspectedAt, source FROM SearchIndexInspection ORDER BY inspectedAt DESC'),
      db.$queryRaw<Array<{ path: string; status: string; inspectedAt: string }>>('SELECT path, status, inspectedAt FROM SearchIndexInspectionHistory WHERE snapshotId IN (SELECT snapshotId FROM SearchIndexInspectionHistory ORDER BY inspectedAt DESC LIMIT 3000) ORDER BY inspectedAt DESC'),
    ]);
    return NextResponse.json(buildIndexationRecoveryQueue(catalogue.graph, inspections as never, SITE_URL, catalogue.indexability.excluded, history), { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: 'Indexation recovery report is temporarily unavailable.' }, { status: 503, headers: privateHeaders });
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Cross-origin import is not allowed.' }, { status: 403, headers: privateHeaders });
  }
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: 'Import must use application/json.' }, { status: 415, headers: privateHeaders });
  }
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_IMPORT_BYTES) {
    return NextResponse.json({ error: 'Import is too large. Limit is 256 KB.' }, { status: 413, headers: privateHeaders });
  }
  try {
    const payload = await request.json();
    const { records, rejected } = normalizeInspectionImport(payload, SITE_URL);
    if (!records.length) return NextResponse.json({ error: 'No valid same-site Search Console inspection records were found.', rejected }, { status: 400, headers: privateHeaders });
    await ensureIndexationSchema();
    const importedAt = new Date().toISOString();
    for (const item of records) {
      const status = classifyIndexationStatus(item);
      const snapshotId = item.path + '|' + item.inspectedAt;
      await db.$executeRawUnsafe(
        'INSERT INTO SearchIndexInspection (path, coverageState, verdict, indexingState, robotsTxtState, pageFetchState, lastCrawlTime, googleCanonical, userCanonical, sitemap, inspectedAt, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(path) DO UPDATE SET coverageState=excluded.coverageState, verdict=excluded.verdict, indexingState=excluded.indexingState, robotsTxtState=excluded.robotsTxtState, pageFetchState=excluded.pageFetchState, lastCrawlTime=excluded.lastCrawlTime, googleCanonical=excluded.googleCanonical, userCanonical=excluded.userCanonical, sitemap=excluded.sitemap, inspectedAt=excluded.inspectedAt, source=excluded.source',
        item.path, item.coverageState, item.verdict, item.indexingState, item.robotsTxtState,
        item.pageFetchState, item.lastCrawlTime, item.googleCanonical, item.userCanonical,
        item.sitemap, item.inspectedAt, item.source,
      );
      await db.$executeRawUnsafe(
        'INSERT OR IGNORE INTO SearchIndexInspectionHistory (snapshotId, path, status, coverageState, verdict, indexingState, robotsTxtState, pageFetchState, lastCrawlTime, googleCanonical, userCanonical, sitemap, inspectedAt, importedAt, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        snapshotId, item.path, status, item.coverageState, item.verdict, item.indexingState,
        item.robotsTxtState, item.pageFetchState, item.lastCrawlTime, item.googleCanonical,
        item.userCanonical, item.sitemap, item.inspectedAt, importedAt, item.source,
      );
      await db.$executeRawUnsafe(
        'DELETE FROM SearchIndexInspectionHistory WHERE path = ? AND snapshotId NOT IN (SELECT snapshotId FROM SearchIndexInspectionHistory WHERE path = ? ORDER BY inspectedAt DESC LIMIT 12)',
        item.path, item.path,
      );
    }
    return NextResponse.json({ imported: records.length, rejected, historySnapshotsStored: records.length }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: 'Inspection import could not be saved. Check the JSON format and database connection.' }, { status: 503, headers: privateHeaders });
  }
}
