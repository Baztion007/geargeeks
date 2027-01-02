import { describe, expect, test } from 'bun:test';
import { buildGrowthOperationsPlan } from './growth-operations';
import type { DiscoveryGraphReport } from './internal-discovery-graph';

const graph: DiscoveryGraphReport = {
  generatedAt: '2027-01-01T00:00:00.000Z',
  totals: { pages: 3, links: 2, reachable: 3, orphaned: 0, deep: 0, brokenReferences: 0, maxDepth: 2 },
  depthBuckets: { '0': 1, '1': 1, '2': 1 },
  nodes: [
    { path: '/', entity: 'home', title: 'Home', inbound: 0, outbound: 2, depth: 0 },
    { path: '/products/anker-power-bank', entity: 'product', title: 'Anker Power Bank', inbound: 1, outbound: 1, depth: 1 },
    { path: '/blog/travel-power-guide', entity: 'article', title: 'Travel Power Guide', inbound: 1, outbound: 0, depth: 2 },
  ],
  issues: [],
};

describe('growth operations plan', () => {
  test('combines real search, indexation, conversion and discovery signals without inventing metrics', () => {
    const report = buildGrowthOperationsPlan({
      graph,
      excluded: [],
      search: [{ path: '/products/anker-power-bank', query: 'best travel power bank', clicks: 2, impressions: 180, ctr: 2 / 180, position: 7.4 }],
      analytics: [{ pagePath: '/products/anker-power-bank', pageViews: 85, outboundClicks: 0 }],
      inspections: [{ path: '/products/anker-power-bank', status: 'discovered-not-indexed', coverageState: 'Discovered - currently not indexed', inspectedAt: '2027-01-01T00:00:00.000Z' }],
    });
    expect(report.totals.searchDemand).toBe(1);
    expect(report.totals.indexation).toBe(1);
    expect(report.totals.conversion).toBe(1);
    expect(report.queue.some((item) => item.type === 'search-demand' && item.metrics.searchImpressions === 180 && item.evidence.some((entry) => entry.includes('best travel power bank')))).toBe(true);
    expect(report.queue.some((item) => item.type === 'conversion-path' && item.metrics.outboundClicks === 0)).toBe(true);
  });

  test('identifies low-CTR pages even when average position is already in the top three', () => {
    const report = buildGrowthOperationsPlan({
      graph, excluded: [],
      search: [{ path: '/products/anker-power-bank', query: 'anker power bank travel', clicks: 1, impressions: 100, ctr: 0.01, position: 2.4 }],
      analytics: [], inspections: [],
    });
    expect(report.totals.searchDemand).toBe(1);
    expect(report.queue[0].evidence.some((entry) => entry.includes('anker power bank travel'))).toBe(true);
  });

  test('does not generate search or conversion tasks from missing or zero-volume data', () => {
    const report = buildGrowthOperationsPlan({ graph, excluded: [], search: [], analytics: [], inspections: [] });
    expect(report.totals.searchDemand).toBe(0);
    expect(report.totals.conversion).toBe(0);
    expect(report.totals.indexation).toBe(0);
  });

  test('creates policy-remediation tasks without recommending premature indexing', () => {
    const report = buildGrowthOperationsPlan({
      graph,
      excluded: [{ entity: 'product', slug: 'incomplete-product', indexable: false, reasons: ['Research overview is missing.', 'Source evidence is incomplete.'] }],
      search: [], analytics: [], inspections: [],
    });
    const item = report.queue.find((entry) => entry.type === 'content-readiness');
    expect(item?.path).toBe('/products/incomplete-product');
    expect(item?.recommendedAction).toContain('Do not remove noindex');
  });

  test('persists task status by deterministic action ID across refreshed plans', () => {
    const actionId = 'search-demand:/products/anker-power-bank';
    const report = buildGrowthOperationsPlan({
      graph, excluded: [],
      search: [{ path: '/products/anker-power-bank', clicks: 1, impressions: 120, ctr: 1 / 120, position: 6 }],
      analytics: [], inspections: [],
      states: [{ actionId, status: 'in-progress', updatedAt: '2027-01-01T10:00:00.000Z' }],
    });
    expect(report.queue.find((item) => item.actionId === actionId)?.status).toBe('in-progress');
  });

  test('flags deep or orphaned pages with modeled graph evidence', () => {
    const orphanGraph = { ...graph, nodes: [...graph.nodes, { path: '/blog/orphan', entity: 'article' as const, title: 'Orphan', inbound: 0, outbound: 0, depth: null }] };
    const report = buildGrowthOperationsPlan({ graph: orphanGraph, excluded: [], search: [], analytics: [], inspections: [] });
    expect(report.queue.some((item) => item.path === '/blog/orphan' && item.type === 'internal-discovery')).toBe(true);
  });

  test('adds product-level conversion findings to the persistent growth queue', () => {
    const report = buildGrowthOperationsPlan({
      graph, excluded: [], search: [], analytics: [], inspections: [],
      contentCluster: [{ path: '/categories/travel-gear', title: 'Travel Gear', kind: 'missing-both', priority: 72, reason: 'Travel Gear lacks a guide and supporting article.', recommendedAction: 'Create genuinely useful content.', evidence: ['Eligible products: 3'], productCount: 3, guideCount: 0, articleCount: 0 }],
      productConversion: [{
        path: '/products/anker-power-bank', slug: 'anker-power-bank', title: 'Anker Power Bank',
        priority: 84, pageViews: 95, outboundClicks: 0, clicksPer100Views: 0,
        destinationNeedsReview: true, destinationKind: 'search-fallback',
        evidence: ['Product page views (last 90 days): 95', 'Resolved destination type: search-fallback'],
        recommendedAction: 'Verify the exact model and ASIN before changing the destination.',
      }],
      states: [{ actionId: 'product-conversion:/products/anker-power-bank', status: 'in-progress', updatedAt: '2027-01-01T12:00:00.000Z' }],
    });
    const action = report.queue.find((item) => item.type === 'product-conversion');
    expect(report.totals.productConversion).toBe(1);
    expect(report.totals.contentCluster).toBe(1);
    expect(report.queue.some((item) => item.type === 'content-cluster' && item.path === '/categories/travel-gear')).toBe(true);
    expect(action?.status).toBe('in-progress');
    expect(action?.metrics.pageViews).toBe(95);
    expect(action?.evidence).toContain('Resolved destination type: search-fallback');
  });
});
