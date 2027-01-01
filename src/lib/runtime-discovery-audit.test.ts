import { describe, expect, test } from 'bun:test';
import { buildRuntimeDiscoveryAudit } from './runtime-discovery-audit';
import type { DiscoveryGraphReport } from './internal-discovery-graph';

const graph = {
  generatedAt: '2027-01-01T00:00:00.000Z',
  totals: { pages: 4, reachable: 3, orphaned: 1 },
  nodes: [
    { path: '/', entity: 'home', title: 'Home', depth: 0, inbound: 0 },
    { path: '/products', entity: 'hub', title: 'Products', depth: 1, inbound: 1 },
    { path: '/products/known-product', entity: 'product', title: 'Known Product', depth: 2, inbound: 1 },
    { path: '/blog/unlisted-article', entity: 'article', title: 'Unlisted Article', depth: null, inbound: 0 },
  ],
  issues: [{ code: 'orphan-page', path: '/blog/unlisted-article', message: 'No inbound discovery path.' }],
  depthBuckets: { '0': 1, '2': 1 },
} as unknown as DiscoveryGraphReport;

describe('runtime sitemap discovery audit', () => {
  test('compares live sitemap URLs with modeled graph routes', () => {
    const report = buildRuntimeDiscoveryAudit({
      siteUrl: 'https://geargeekz.ridgepix.workers.dev',
      graph,
      sitemapUrls: [
        'https://geargeekz.ridgepix.workers.dev/',
        'https://geargeekz.ridgepix.workers.dev/products/known-product',
        'https://geargeekz.ridgepix.workers.dev/products/known-product',
        'https://geargeekz.ridgepix.workers.dev/blog/database-only',
      ],
    });
    expect(report.totals.validUniqueUrls).toBe(3);
    expect(report.totals.duplicateUrls).toBe(1);
    expect(report.missingFromSitemap.map(row => row.path)).toContain('/blog/unlisted-article');
    expect(report.sitemapWithoutGraph.map(row => row.path)).toContain('/blog/database-only');
  });

  test('rejects noncanonical origins and unsafe sitemap URLs', () => {
    const report = buildRuntimeDiscoveryAudit({
      siteUrl: 'https://geargeekz.ridgepix.workers.dev',
      graph,
      sitemapUrls: [
        'https://example.com/products/item',
        'https://geargeekz.ridgepix.workers.dev/products/item?ref=spam',
        'not-a-url',
      ],
    });
    expect(report.totals.invalidUrls).toBe(3);
    expect(report.validUrls).toHaveLength(0);
  });

  test('reports modeled orphan and graph issues without presenting them as live crawl results', () => {
    const report = buildRuntimeDiscoveryAudit({ siteUrl: 'https://geargeekz.ridgepix.workers.dev', graph, sitemapUrls: [] });
    expect(report.totals.graphOrphaned).toBe(1);
    expect(report.graphIssues[0].code).toBe('orphan-page');
  });
});
