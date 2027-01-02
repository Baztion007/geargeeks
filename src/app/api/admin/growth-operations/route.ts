import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { products as staticProducts } from '@/data/products';
import { categories as staticCategories } from '@/data/categories';
import { brands as staticBrands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts as staticPosts } from '@/data/blog-posts';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import { buildInternalDiscoveryGraph } from '@/lib/internal-discovery-graph';
import { buildSearchIndexabilityReport, mergeCatalogueRecordsBySlug } from '@/lib/search-indexability';
import { classifyIndexationStatus, normalizeInspectionUrl } from '@/lib/indexation-recovery';
import { ensureIndexationSchema } from '@/lib/indexation-schema';
import { ensureOrganicSearchSchema } from '@/lib/organic-search-schema';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';
import { ensureGrowthOperationsSchema } from '@/lib/growth-operations-schema';
import { buildGrowthOperationsPlan, type GrowthActionStatus, type GrowthInspectionMetric, type GrowthSearchMetric } from '@/lib/growth-operations';
import { buildContentRefreshQueue } from '@/lib/content-lifecycle';
import { buildProductConversionFindings } from '@/lib/product-conversion-intelligence';
import { buildContentClusterOpportunities } from '@/lib/content-clusters';
import { requireAdminSession } from '@/lib/require-admin-session';
import { readBoundedJson } from '@/lib/api-request-guard';
import { SITE_URL } from '@/lib/site-config';
import type { BlogPost, Brand, Category, Product } from '@/lib/types';

const headers = { 'Cache-Control': 'private, no-store, max-age=0' };
const statuses = new Set<GrowthActionStatus>(['open', 'in-progress', 'done', 'deferred']);
const actionTypes = new Set(['indexation', 'search-demand', 'conversion-path', 'internal-discovery', 'content-readiness', 'content-refresh', 'product-conversion', 'content-cluster']);
function merge<T extends { slug: string }>(a: T[], b: T[]): T[] { return mergeCatalogueRecordsBySlug(a, b); }

async function buildCatalogue() {
  const [pr, cr, br, ar] = await Promise.allSettled([db.product.findMany(), db.categoryDB.findMany(), db.brandDB.findMany(), db.blogPost.findMany()]);
  const products = merge(staticProducts, pr.status === 'fulfilled' ? pr.value as unknown as Product[] : []);
  const categories = merge(staticCategories, cr.status === 'fulfilled' ? cr.value as unknown as Category[] : []);
  const brands = merge(staticBrands, br.status === 'fulfilled' ? br.value as unknown as Brand[] : []);
  const posts = merge(staticPosts, ar.status === 'fulfilled' ? ar.value as unknown as BlogPost[] : []);
  const catalogueBrands = buildCatalogueBrands(brands, products);
  return {
    graph: buildInternalDiscoveryGraph({ products, categories, brands: catalogueBrands, guides: buyingGuides, posts }),
    indexability: buildSearchIndexabilityReport({ products, categories, brands: catalogueBrands, guides: buyingGuides, posts }),
    products, categories, guides: buyingGuides, posts,
  };
}

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  try {
    await Promise.all([ensureGrowthOperationsSchema(), ensureIndexationSchema(), ensureOrganicSearchSchema(), ensureAnalyticsSchema()]);
    const [catalogue, periods, inspectionRows, analyticsRows, productPageViewRows, productClickRows, states] = await Promise.all([
      buildCatalogue(),
      db.$queryRaw<Array<{ periodStart: string; periodEnd: string }>>('SELECT periodStart, periodEnd FROM OrganicSearchPerformance GROUP BY periodStart, periodEnd ORDER BY periodEnd DESC LIMIT 1'),
      db.$queryRaw<Array<Record<string, unknown>>>('SELECT path, coverageState, verdict, indexingState, robotsTxtState, pageFetchState, inspectedAt FROM SearchIndexInspection ORDER BY inspectedAt DESC'),
      (async () => {
        const since = new Date(Date.now() - 90 * 86400000).toISOString();
        return db.$queryRaw<Array<{ pagePath: string; pageViews: number | string; outboundClicks: number | string }>>(
          `SELECT v.pagePath, COUNT(*) AS pageViews, COALESCE(c.outboundClicks, 0) AS outboundClicks
           FROM SitePageViewEvent v
           LEFT JOIN (SELECT pagePath, COUNT(*) AS outboundClicks FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY pagePath) c ON c.pagePath = v.pagePath
           WHERE v.createdAt >= ? GROUP BY v.pagePath ORDER BY pageViews DESC LIMIT 500`, since, since,
        );
      })(),
      (async () => {
        const since = new Date(Date.now() - 90 * 86400000).toISOString();
        return db.$queryRaw<Array<{ pagePath: string; pageViews: number | string }>>(
          "SELECT pagePath, COUNT(*) AS pageViews FROM SitePageViewEvent WHERE createdAt >= ? AND pagePath LIKE '/products/%' GROUP BY pagePath",
          since,
        );
      })(),
      (async () => {
        const since = new Date(Date.now() - 90 * 86400000).toISOString();
        return db.$queryRaw<Array<{ merchant: string; productId: string; clicks: number | string }>>(
          'SELECT merchant, productId, COUNT(*) AS clicks FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant, productId',
          since,
        );
      })(),
      db.$queryRaw<Array<{ actionId: string; status: string; updatedAt: string }>>('SELECT actionId, status, updatedAt FROM GrowthActionState ORDER BY updatedAt DESC LIMIT 2000'),
    ]);
    const period = periods[0];
    const searchRows = period ? await db.$queryRaw<GrowthSearchMetric[]>(
      'SELECT query, path, clicks, impressions, ctr, position FROM OrganicSearchPerformance WHERE periodStart = ? AND periodEnd = ? ORDER BY impressions DESC LIMIT 5000',
      period.periodStart, period.periodEnd,
    ) : [];
    const inspections: GrowthInspectionMetric[] = inspectionRows.map((row) => {
      const record = row as Record<string, unknown>;
      const text = (key: string) => typeof record[key] === 'string' ? record[key] as string : '';
      return {
        path: text('path'),
        status: classifyIndexationStatus({
          coverageState: text('coverageState'), verdict: text('verdict'),
          indexingState: text('indexingState'), robotsTxtState: text('robotsTxtState'),
        }),
        coverageState: text('coverageState'),
        inspectedAt: text('inspectedAt'),
      };
    });
    const report = buildGrowthOperationsPlan({
      graph: catalogue.graph, excluded: catalogue.indexability.excluded,
      search: searchRows, analytics: analyticsRows.map((row) => ({ ...row, pageViews: Number(row.pageViews), outboundClicks: Number(row.outboundClicks) })),
      inspections, contentRefresh: buildContentRefreshQueue({ products: catalogue.products, guides: catalogue.guides, posts: catalogue.posts }),
      productConversion: buildProductConversionFindings({ products: catalogue.products, pageViews: productPageViewRows, clicks: productClickRows }),
      contentCluster: buildContentClusterOpportunities({ categories: catalogue.categories, products: catalogue.products, guides: catalogue.guides, posts: catalogue.posts }),
      states: states.filter((row) => statuses.has(row.status as GrowthActionStatus)) as Array<{ actionId: string; status: GrowthActionStatus; updatedAt: string }>,
    });
    return NextResponse.json({
      ...report,
      data: {
        searchAvailable: searchRows.length > 0,
        searchPeriod: period ?? null,
        analyticsAvailable: analyticsRows.length > 0,
        analyticsWindowDays: 90,
        inspectedUrls: inspections.length,
      },
    }, { headers });
  } catch {
    return NextResponse.json({ error: 'Growth operations report is temporarily unavailable.' }, { status: 503, headers });
  }
}

export async function PATCH(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  const body = await readBoundedJson<Record<string, unknown>>(request, 4096);
  if (!body.ok) return body.response;
  const actionId = typeof body.data.actionId === 'string' ? body.data.actionId : '';
  const status = body.data.status;
  const separator = actionId.indexOf(':');
  const type = separator > 0 ? actionId.slice(0, separator) : '';
  const rawPath = separator > 0 ? actionId.slice(separator + 1) : '';
  const path = normalizeInspectionUrl(rawPath, SITE_URL);
  if (!actionTypes.has(type) || !path || path !== rawPath || actionId.length > 600 || !statuses.has(status as GrowthActionStatus)) {
    return NextResponse.json({ error: 'Invalid growth action update.' }, { status: 400, headers });
  }
  const normalizedStatus = status as GrowthActionStatus;
  try {
    await ensureGrowthOperationsSchema();
    const updatedAt = new Date().toISOString();
    await db.$executeRawUnsafe(
      'INSERT INTO GrowthActionState (actionId, status, updatedAt) VALUES (?, ?, ?) ON CONFLICT(actionId) DO UPDATE SET status=excluded.status, updatedAt=excluded.updatedAt',
      actionId, normalizedStatus, updatedAt,
    );
    await db.$executeRawUnsafe("DELETE FROM GrowthActionState WHERE updatedAt < ?", new Date(Date.now() - 365 * 86400000).toISOString());
    return NextResponse.json({ actionId, status: normalizedStatus, updatedAt }, { headers });
  } catch {
    return NextResponse.json({ error: 'Growth action status could not be saved.' }, { status: 503, headers });
  }
}
