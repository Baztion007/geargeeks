import { describe, expect, test } from 'bun:test';
import { buildIndexationRecoveryQueue, classifyIndexationStatus, normalizeInspectionImport, normalizeInspectionUrl } from './indexation-recovery';
import type { DiscoveryGraphReport } from './internal-discovery-graph';

const graph: DiscoveryGraphReport = {
  generatedAt: '2027-01-01T00:00:00.000Z',
  totals: { pages: 3, links: 2, reachable: 3, orphaned: 0, deep: 0, brokenReferences: 0, maxDepth: 2 },
  depthBuckets: { '0': 1, '1': 1, '2': 1 },
  nodes: [
    { path: '/', entity: 'home', title: 'Home', inbound: 0, outbound: 1, depth: 0 },
    { path: '/products/example', entity: 'product', title: 'Example Product', inbound: 1, outbound: 0, depth: 2 },
    { path: '/blog/example', entity: 'article', title: 'Example Article', inbound: 1, outbound: 0, depth: 2 },
  ],
  issues: [],
};

describe('indexation recovery operations', () => {
  test('classifies distinct Google coverage states without collapsing them', () => {
    expect(classifyIndexationStatus({ coverageState: 'Submitted and indexed', indexingState: 'INDEXING_ALLOWED', robotsTxtState: 'ALLOWED', verdict: 'PASS' })).toBe('indexed');
    expect(classifyIndexationStatus({ coverageState: 'Discovered - currently not indexed', indexingState: '', robotsTxtState: '', verdict: 'NEUTRAL' })).toBe('discovered-not-indexed');
    expect(classifyIndexationStatus({ coverageState: 'Crawled - currently not indexed', indexingState: '', robotsTxtState: '', verdict: 'NEUTRAL' })).toBe('crawled-not-indexed');
    expect(classifyIndexationStatus({ coverageState: 'Duplicate, Google chose different canonical than user', indexingState: '', robotsTxtState: '', verdict: 'NEUTRAL' })).toBe('duplicate-canonical');
    expect(classifyIndexationStatus({ coverageState: 'URL is unknown to Google', indexingState: '', robotsTxtState: '', verdict: 'NEUTRAL' })).toBe('unknown');
    expect(classifyIndexationStatus({ coverageState: 'Submitted and indexed', indexingState: '', robotsTxtState: '', verdict: 'PASS', googleCanonical: 'https://geargeekz.ridgepix.workers.dev/other', userCanonical: 'https://geargeekz.ridgepix.workers.dev/example' })).toBe('duplicate-canonical');
  });

  test('rejects off-origin, query-bearing and traversal URLs while normalizing safe URLs', () => {
    expect(normalizeInspectionUrl('/products/example', 'https://geargeekz.ridgepix.workers.dev')).toBe('/products/example');
    expect(normalizeInspectionUrl('https://evil.example/products/example', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
    expect(normalizeInspectionUrl('/products/example?x=1', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
    expect(normalizeInspectionUrl('/products/%2e%2e/admin', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
  });

  test('accepts OpenSEO inspection result envelopes and deduplicates URLs', () => {
    const imported = normalizeInspectionImport({ results: [
      { url: 'https://geargeekz.ridgepix.workers.dev/products/example', result: { indexStatusResult: { coverageState: 'Discovered - currently not indexed', verdict: 'NEUTRAL', lastCrawlTime: '2026-12-30T00:00:00Z' } } },
      { url: 'https://geargeekz.ridgepix.workers.dev/products/example', result: { indexStatusResult: { coverageState: 'Submitted and indexed', verdict: 'PASS' } } },
      { url: 'https://evil.example/x', result: { indexStatusResult: { coverageState: 'Submitted and indexed' } } },
    ] }, 'https://geargeekz.ridgepix.workers.dev', '2027-01-01T00:00:00.000Z');
    expect(imported.records).toHaveLength(1);
    expect(imported.records[0].coverageState).toBe('Submitted and indexed');
    expect(imported.rejected).toBe(1);
  });

  test('deprioritizes URLs intentionally excluded by sitemap policy', () => {
    const report = buildIndexationRecoveryQueue(graph, [], 'https://geargeekz.ridgepix.workers.dev', [
      { entity: 'product', slug: 'example', reasons: ['Research overview is missing.'] },
    ]);
    const item = report.queue.find((entry) => entry.path === '/products/example');
    expect(item?.sitemapEligible).toBe(false);
    expect(item?.diagnosis.code).toBe('not-sitemap-eligible');
    expect(item?.priority).toBe(5);
    expect(report.totals.excludedByPolicy).toBe(1);
  });

  test('keeps the newest inspection when duplicate URL records arrive out of order', () => {
    const imported = normalizeInspectionImport([
      { url: 'https://geargeekz.ridgepix.workers.dev/products/example', inspectedAt: '2027-01-03T00:00:00Z', coverageState: 'Submitted and indexed' },
      { url: 'https://geargeekz.ridgepix.workers.dev/products/example', inspectedAt: '2027-01-02T00:00:00Z', coverageState: 'Discovered - currently not indexed' },
    ], 'https://geargeekz.ridgepix.workers.dev');
    expect(imported.records).toHaveLength(1);
    expect(imported.records[0].coverageState).toBe('Submitted and indexed');
    expect(imported.records[0].inspectedAt).toBe('2027-01-03T00:00:00.000Z');
  });

  test('prioritizes blocked and not-indexed URLs above indexed pages and supplies recovery actions', () => {
    const records = normalizeInspectionImport([
      { url: 'https://geargeekz.ridgepix.workers.dev/', coverageState: 'Submitted and indexed' },
      { url: 'https://geargeekz.ridgepix.workers.dev/products/example', coverageState: 'Discovered - currently not indexed' },
    ], 'https://geargeekz.ridgepix.workers.dev').records;
    const report = buildIndexationRecoveryQueue(graph, records, 'https://geargeekz.ridgepix.workers.dev');
    expect(report.queue[0].path).toBe('/products/example');
    expect(report.queue[0].action).toContain('internal links');
    expect(report.totals.indexed).toBe(1);
    expect(report.totals['discovered-not-indexed']).toBe(1);
    expect(report.totals.uninspected).toBe(1);
  });
});
