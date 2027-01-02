import type { DiscoveryGraphReport } from '@/lib/internal-discovery-graph';
import type { SearchIndexabilityItem } from '@/lib/search-indexability';
import type { ContentRefreshItem } from '@/lib/content-lifecycle';
import type { ContentClusterOpportunity } from '@/lib/content-clusters';

export type GrowthActionType = 'indexation' | 'search-demand' | 'conversion-path' | 'internal-discovery' | 'content-readiness' | 'content-refresh' | 'product-conversion' | 'content-cluster';
export type GrowthActionStatus = 'open' | 'in-progress' | 'done' | 'deferred';

export interface GrowthSearchMetric {
  path: string; query?: string; clicks: number; impressions: number; ctr: number; position: number;
}
export interface GrowthAnalyticsMetric {
  pagePath: string; pageViews: number; outboundClicks: number;
}
export interface GrowthInspectionMetric {
  path: string; status: string; coverageState: string; inspectedAt: string;
}
export interface GrowthActionStateRecord { actionId: string; status: GrowthActionStatus; updatedAt: string; }
export interface GrowthAction {
  actionId: string; type: GrowthActionType; status: GrowthActionStatus;
  path: string; title: string; entity: string; priority: number;
  reason: string; recommendedAction: string; evidence: string[];
  metrics: {
    searchClicks: number; searchImpressions: number; averagePosition: number | null;
    pageViews: number; outboundClicks: number; clicksPer100Views: number | null;
    indexationStatus: string; depth: number | null; inboundLinks: number;
  };
  updatedAt: string;
}
const validStatuses = new Set<GrowthActionStatus>(['open', 'in-progress', 'done', 'deferred']);
const numeric = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
const pathFor = (item: SearchIndexabilityItem): string => ({
  product: '/products/', category: '/categories/', brand: '/brands/', guide: '/guides/', article: '/blog/',
}[item.entity] + item.slug);

function addAction(
  actions: GrowthAction[], input: Omit<GrowthAction, 'status' | 'updatedAt'>,
  states: Map<string, GrowthActionStateRecord>, generatedAt: string,
) {
  const state = states.get(input.actionId);
  actions.push({ ...input, status: state && validStatuses.has(state.status) ? state.status : 'open', updatedAt: state?.updatedAt ?? generatedAt });
}

/** Builds a practical editorial/SEO/conversion work queue from measured signals only. */
export function buildGrowthOperationsPlan(input: {
  graph: DiscoveryGraphReport;
  excluded: SearchIndexabilityItem[];
  search: GrowthSearchMetric[];
  analytics: GrowthAnalyticsMetric[];
  inspections: GrowthInspectionMetric[];
  contentRefresh?: ContentRefreshItem[];
  productConversion?: import('@/lib/product-conversion-intelligence').ProductConversionFinding[];
  contentCluster?: ContentClusterOpportunity[];
  states?: GrowthActionStateRecord[];
  generatedAt?: string;
}) {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const nodes = new Map(input.graph.nodes.map((node) => [node.path, node]));
  const searchByPath = new Map<string, GrowthSearchMetric[]>();
  for (const row of input.search) {
    const rows = searchByPath.get(row.path) ?? [];
    rows.push(row); searchByPath.set(row.path, rows);
  }
  const searchSummary = new Map<string, GrowthSearchMetric>();
  const topQueriesByPath = new Map<string, GrowthSearchMetric[]>();
  for (const [path, rows] of searchByPath) {
    const impressions = rows.reduce((sum, row) => sum + numeric(row.impressions), 0);
    const clicks = rows.reduce((sum, row) => sum + numeric(row.clicks), 0);
    const position = impressions ? rows.reduce((sum, row) => sum + numeric(row.position) * numeric(row.impressions), 0) / impressions : 0;
    searchSummary.set(path, { path, clicks, impressions, ctr: impressions ? clicks / impressions : 0, position });
    topQueriesByPath.set(path, [...rows].sort((a, b) => numeric(b.impressions) - numeric(a.impressions)).slice(0, 5));
  }
  const analytics = new Map(input.analytics.map((row) => [row.pagePath, row]));
  const inspections = new Map(input.inspections.map((row) => [row.path, row]));
  const states = new Map((input.states ?? []).map((row) => [row.actionId, row]));
  const actions: GrowthAction[] = [];

  for (const item of input.contentCluster ?? []) {
    const actionId = 'content-cluster:' + item.path;
    addAction(actions, {
      actionId, type: 'content-cluster', path: item.path, title: item.title, entity: 'category',
      priority: item.priority, reason: item.reason, recommendedAction: item.recommendedAction,
      evidence: item.evidence,
      metrics: { searchClicks: 0, searchImpressions: 0, averagePosition: null, pageViews: 0, outboundClicks: 0, clicksPer100Views: null, indexationStatus: 'not-inspected', depth: null, inboundLinks: 0 },
    }, states, generatedAt);
  }

  for (const item of input.productConversion ?? []) {
    const actionId = 'product-conversion:' + item.path;
    addAction(actions, {
      actionId, type: 'product-conversion', path: item.path, title: item.title, entity: 'product',
      priority: item.priority,
      reason: item.destinationNeedsReview
        ? 'The product currently uses an Amazon title-search fallback instead of a product-specific destination.'
        : item.pageViews >= 20 && item.outboundClicks === 0
          ? 'This product page has traffic but no tracked outbound affiliate clicks.'
          : 'This product has a low directional outbound-click ratio.',
      recommendedAction: item.recommendedAction,
      evidence: item.evidence,
      metrics: { searchClicks: 0, searchImpressions: 0, averagePosition: null, pageViews: item.pageViews, outboundClicks: item.outboundClicks, clicksPer100Views: item.clicksPer100Views, indexationStatus: 'not-inspected', depth: null, inboundLinks: 0 },
    }, states, generatedAt);
  }

  for (const item of input.contentRefresh ?? []) {
    const actionId = 'content-refresh:' + item.path;
    addAction(actions, {
      actionId, type: 'content-refresh', path: item.path, title: item.title, entity: item.entity,
      priority: item.priority, reason: item.reason, recommendedAction: item.recommendedAction,
      evidence: item.evidence,
      metrics: { searchClicks: 0, searchImpressions: 0, averagePosition: null, pageViews: 0, outboundClicks: 0, clicksPer100Views: null, indexationStatus: 'not-inspected', depth: null, inboundLinks: 0 },
    }, states, generatedAt);
  }

  for (const item of input.excluded) {
    const path = pathFor(item);
    const node = nodes.get(path);
    const actionId = 'content-readiness:' + path;
    addAction(actions, {
      actionId, type: 'content-readiness', path, title: node?.title ?? item.slug, entity: item.entity,
      priority: Math.min(85, 48 + item.reasons.length * 7),
      reason: 'This page is currently excluded by GearGeekz indexability policy.',
      recommendedAction: 'Review the specific eligibility findings and improve the page only where the underlying information can be verified. Do not remove noindex or add the URL to the sitemap until it genuinely qualifies.',
      evidence: item.reasons,
      metrics: { searchClicks: 0, searchImpressions: 0, averagePosition: null, pageViews: 0, outboundClicks: 0, clicksPer100Views: null, indexationStatus: 'excluded-by-policy', depth: node?.depth ?? null, inboundLinks: node?.inbound ?? 0 },
    }, states, generatedAt);
  }

  for (const node of input.graph.nodes) {
    if (node.entity === 'home' || node.entity === 'hub') continue;
    const search = searchSummary.get(node.path);
    const traffic = analytics.get(node.path);
    const inspection = inspections.get(node.path);
    const pageViews = numeric(traffic?.pageViews);
    const outboundClicks = numeric(traffic?.outboundClicks);
    const clicksPer100Views = pageViews ? outboundClicks * 100 / pageViews : null;
    const metrics = {
      searchClicks: numeric(search?.clicks), searchImpressions: numeric(search?.impressions),
      averagePosition: search && search.impressions ? search.position : null,
      pageViews, outboundClicks, clicksPer100Views,
      indexationStatus: inspection?.status ?? 'not-inspected',
      depth: node.depth, inboundLinks: node.inbound,
    };
    if (inspection && inspection.status !== 'indexed') {
      const severity = inspection.status === 'blocked' ? 95 : inspection.status === 'crawled-not-indexed' ? 90 : inspection.status === 'discovered-not-indexed' ? 82 : inspection.status === 'duplicate-canonical' ? 88 : inspection.status === 'unknown' ? 72 : 65;
      addAction(actions, {
        actionId: 'indexation:' + node.path, type: 'indexation', path: node.path, title: node.title, entity: node.entity,
        priority: severity, reason: 'Search Console reports: ' + (inspection.coverageState || inspection.status) + '.',
        recommendedAction: 'Use the URL Inspection diagnosis to verify the exact cause. Check indexability, canonical signals and meaningful internal discovery before requesting another crawl.',
        evidence: ['Latest inspection: ' + inspection.inspectedAt, 'Google status: ' + inspection.status],
        metrics,
      }, states, generatedAt);
    }
    const lowCtr = !!search && search.impressions >= 25 && search.position <= 10 && search.ctr < (search.position <= 1 ? 0.28 : search.position <= 2 ? 0.15 : search.position <= 3 ? 0.10 : search.position <= 4 ? 0.07 : search.position <= 5 ? 0.055 : search.position <= 6 ? 0.045 : search.position <= 7 ? 0.035 : search.position <= 8 ? 0.03 : 0.025) * 0.55;
    if (search && ((search.impressions >= 20 && search.position >= 4 && search.position <= 20) || lowCtr)) {
      const demandScore = Math.min(22, Math.round(Math.log10(search.impressions + 1) * 7));
      const positionScore = search.position <= 10 ? 18 : 12;
      addAction(actions, {
        actionId: 'search-demand:' + node.path, type: 'search-demand', path: node.path, title: node.title, entity: node.entity,
        priority: Math.min(88, 48 + demandScore + positionScore),
        reason: 'The page has ' + Math.round(search.impressions).toLocaleString() + ' Search Console impressions at an average position of ' + search.position.toFixed(1) + '.',
        recommendedAction: "Review the queries and page intent together. Improve the page's useful answer, evidence and contextual internal links; do not add keywords without improving the content.",
        evidence: ['Search clicks: ' + Math.round(search.clicks), 'Search impressions: ' + Math.round(search.impressions), 'Average position: ' + search.position.toFixed(1), 'CTR: ' + (search.ctr * 100).toFixed(2) + '%', ...((topQueriesByPath.get(node.path) ?? []).filter((row) => row.query).slice(0, 3).map((row) => 'Query: ' + row.query + ' (' + Math.round(row.impressions) + ' impressions)'))],
        metrics,
      }, states, generatedAt);
    }
    if (pageViews >= 20 && outboundClicks === 0) {
      addAction(actions, {
        actionId: 'conversion-path:' + node.path, type: 'conversion-path', path: node.path, title: node.title, entity: node.entity,
        priority: Math.min(78, 42 + Math.round(Math.log10(pageViews + 1) * 12)),
        reason: 'The page recorded ' + Math.round(pageViews).toLocaleString() + ' first-party page views but no tracked outbound affiliate clicks in the selected window.',
        recommendedAction: 'Review whether the page has a clear, relevant next step, working affiliate destination, visible disclosure and helpful product context. Check tracking before changing the CTA.',
        evidence: ['Page views: ' + Math.round(pageViews), 'Tracked outbound affiliate clicks: 0'],
        metrics,
      }, states, generatedAt);
    } else if (pageViews >= 30 && clicksPer100Views !== null && clicksPer100Views < 1.5) {
      addAction(actions, {
        actionId: 'conversion-path:' + node.path, type: 'conversion-path', path: node.path, title: node.title, entity: node.entity,
        priority: Math.min(72, 38 + Math.round(Math.log10(pageViews + 1) * 10)),
        reason: 'The page has ' + clicksPer100Views.toFixed(1) + ' tracked outbound clicks per 100 page views.',
        recommendedAction: 'Review CTA clarity, product relevance, placement and destination integrity. This is a directional event ratio, not a unique-visitor conversion rate.',
        evidence: ['Page views: ' + Math.round(pageViews), 'Outbound clicks: ' + Math.round(outboundClicks), 'Clicks per 100 views: ' + clicksPer100Views.toFixed(1)],
        metrics,
      }, states, generatedAt);
    }
    if (node.depth === null || node.depth > 3 || node.inbound === 0) {
      addAction(actions, {
        actionId: 'internal-discovery:' + node.path, type: 'internal-discovery', path: node.path, title: node.title, entity: node.entity,
        priority: node.depth === null || node.inbound === 0 ? 78 : 60,
        reason: node.depth === null ? 'The modeled internal-link graph cannot reach this page.' : 'The page is ' + node.depth + ' clicks deep and has ' + node.inbound + ' modeled inbound links.',
        recommendedAction: 'Add a genuinely useful contextual link from a relevant category, buying guide or article. Avoid sitewide exact-match link repetition.',
        evidence: ['Modeled click depth: ' + (node.depth ?? 'unreachable'), 'Modeled inbound links: ' + node.inbound],
        metrics,
      }, states, generatedAt);
    }
  }
  const sorted = actions.sort((a, b) => b.priority - a.priority || b.metrics.searchImpressions - a.metrics.searchImpressions || b.metrics.pageViews - a.metrics.pageViews || a.path.localeCompare(b.path));
  const counts = (status: GrowthActionStatus) => sorted.filter((item) => item.status === status).length;
  return {
    generatedAt,
    totals: {
      actions: sorted.length, open: counts('open'), inProgress: counts('in-progress'), done: counts('done'), deferred: counts('deferred'),
      pages: new Set(sorted.map((item) => item.path)).size,
      searchDemand: sorted.filter((item) => item.type === 'search-demand').length,
      indexation: sorted.filter((item) => item.type === 'indexation').length,
      conversion: sorted.filter((item) => item.type === 'conversion-path').length,
      discovery: sorted.filter((item) => item.type === 'internal-discovery').length,
      contentReadiness: sorted.filter((item) => item.type === 'content-readiness').length,
      contentRefresh: sorted.filter((item) => item.type === 'content-refresh').length,
      productConversion: sorted.filter((item) => item.type === 'product-conversion').length,
      contentCluster: sorted.filter((item) => item.type === 'content-cluster').length,
    },
    queue: sorted.slice(0, 200),
  };
}
