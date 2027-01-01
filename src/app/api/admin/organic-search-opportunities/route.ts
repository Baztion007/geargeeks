import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts as staticPosts } from '@/data/blog-posts';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { buildInternalDiscoveryGraph } from '@/lib/internal-discovery-graph';
import { normalizeSearchPerformanceImport, buildOrganicSearchOpportunities, compareOrganicSearchWindows, type SearchPerformanceRow } from '@/lib/organic-search-opportunities';
import { ensureOrganicSearchSchema } from '@/lib/organic-search-schema';
import { requireAdminSession } from '@/lib/require-admin-session';
import { SITE_URL } from '@/lib/site-config';
import type { BlogPost, Brand, Category, Product } from '@/lib/types';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0' };
const MAX_IMPORT_BYTES = 1048576;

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
  return buildInternalDiscoveryGraph({
    products: allProducts, categories: allCategories,
    brands: buildCatalogueBrands(allBrands, allProducts),
    guides: buyingGuides, posts: allPosts,
  });
}

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  try {
    await ensureOrganicSearchSchema();
    const [graph, periods] = await Promise.all([
      buildGraph(),
      db.$queryRaw<Array<{ periodStart: string; periodEnd: string }>>(
        'SELECT periodStart, periodEnd FROM OrganicSearchPerformance GROUP BY periodStart, periodEnd ORDER BY periodEnd DESC LIMIT 2',
      ),
    ]);
    const fetchWindow = (period?: { periodStart: string; periodEnd: string }) => period
      ? db.$queryRaw<SearchPerformanceRow[]>(
        'SELECT query, path, clicks, impressions, ctr, position, periodStart, periodEnd, importedAt FROM OrganicSearchPerformance WHERE periodStart = ? AND periodEnd = ? ORDER BY impressions DESC LIMIT 5000',
        period.periodStart, period.periodEnd,
      )
      : Promise.resolve([] as SearchPerformanceRow[]);
    const [rows, previousRows] = await Promise.all([fetchWindow(periods[0]), fetchWindow(periods[1])]);
    const comparison = compareOrganicSearchWindows(rows, previousRows);
    return NextResponse.json({
      ...buildOrganicSearchOpportunities(rows, graph),
      comparison,
      dataAvailable: rows.length > 0,
      dataNote: rows.length
        ? 'Based on the most recently imported Search Console query + page date window.'
        : 'No query-to-page performance snapshot has been imported yet. Import a Search Console export to populate evidence-based opportunities.',
    }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: 'Organic search opportunity report is temporarily unavailable.' }, { status: 503, headers: privateHeaders });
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
    return NextResponse.json({ error: 'Import is too large. Limit is 1 MB.' }, { status: 413, headers: privateHeaders });
  }
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_IMPORT_BYTES) {
      return NextResponse.json({ error: 'Import is too large. Limit is 1 MB.' }, { status: 413, headers: privateHeaders });
    }
    let payload: unknown;
    try { payload = JSON.parse(rawBody) as unknown; }
    catch { return NextResponse.json({ error: 'Import must contain valid JSON.' }, { status: 400, headers: privateHeaders }); }
    const importedAt = new Date().toISOString();
    const { records, rejected } = normalizeSearchPerformanceImport(payload, SITE_URL, importedAt);
    if (!records.length) {
      return NextResponse.json({ error: 'No valid query + page Search Console rows were found. Include startDate, endDate and query/page keys.', rejected }, { status: 400, headers: privateHeaders });
    }
    await ensureOrganicSearchSchema();
    const insertSql = 'INSERT INTO OrganicSearchPerformance (periodStart, periodEnd, query, path, clicks, impressions, ctr, position, importedAt) VALUES ';
    const upsertSql = ' ON CONFLICT(periodStart, periodEnd, query, path) DO UPDATE SET clicks=excluded.clicks, impressions=excluded.impressions, ctr=excluded.ctr, position=excluded.position, importedAt=excluded.importedAt';
    for (let offset = 0; offset < records.length; offset += 100) {
      const batch = records.slice(offset, offset + 100);
      const valuesSql = batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      const values = batch.flatMap((item) => [
        item.periodStart, item.periodEnd, item.query, item.path, item.clicks,
        item.impressions, item.ctr, item.position, item.importedAt,
      ]);
      await db.$executeRawUnsafe(insertSql + valuesSql + upsertSql, ...values);
    }
    return NextResponse.json({ imported: records.length, rejected, periodStart: records[0].periodStart, periodEnd: records[0].periodEnd }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: 'Search performance import could not be saved. Check the JSON format and database connection.' }, { status: 503, headers: privateHeaders });
  }
}
