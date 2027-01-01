import { describe, expect, test } from 'bun:test';
import { buildOrganicSearchOpportunities, compareOrganicSearchWindows, normalizeSearchPerformanceImport } from './organic-search-opportunities';
import type { DiscoveryGraphReport } from './internal-discovery-graph';

const graph: DiscoveryGraphReport = {
  generatedAt: '2027-01-01T00:00:00.000Z',
  totals: { pages: 4, links: 3, reachable: 4, orphaned: 0, deep: 0, brokenReferences: 0, maxDepth: 2 },
  depthBuckets: { '0': 1, '1': 1, '2': 2 },
  nodes: [
    { path: '/', entity: 'home', title: 'Home', inbound: 0, outbound: 1, depth: 0 },
    { path: '/blog/travel-charging', entity: 'article', title: 'Travel Charging Guide', inbound: 2, outbound: 1, depth: 2 },
    { path: '/guides/travel-power', entity: 'guide', title: 'Travel Power Guide', inbound: 1, outbound: 0, depth: 2 },
    { path: '/products/power-bank', entity: 'product', title: 'Travel Power Bank', inbound: 1, outbound: 0, depth: 2 },
  ],
  issues: [],
};

describe('organic search opportunity intelligence', () => {
  test('imports query-page rows and validates period, metrics and same-origin URLs', () => {
    const result = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [
        { keys: ['TRAVEL CHARGING KIT', 'https://geargeekz.ridgepix.workers.dev/blog/travel-charging'], clicks: 3, impressions: 120, ctr: 0.025, position: 7.2 },
        { keys: ['travel charging kit', 'https://evil.example/blog/travel-charging'], clicks: 1, impressions: 20, position: 5 },
        { keys: ['', '/blog/travel-charging'], clicks: 0, impressions: 10, position: 8 },
        { keys: ['bad metrics', '/blog/travel-charging'], clicks: 20, impressions: 10, position: 3 },
        { keys: ['reader@example.com', '/blog/travel-charging'], clicks: 0, impressions: 10, position: 4 },
        { keys: ['call 5551234567', '/blog/travel-charging'], clicks: 0, impressions: 10, position: 4 },
      ],
    }, 'https://geargeekz.ridgepix.workers.dev', '2027-01-01T00:00:00.000Z');
    expect(result.records).toHaveLength(1);
    expect(result.records[0]).toMatchObject({ query: 'travel charging kit', path: '/blog/travel-charging', clicks: 3, impressions: 120, position: 7.2, periodStart: '2026-10-01' });
    expect(result.rejected).toBe(5);
    expect(normalizeSearchPerformanceImport({ startDate: '2026-12-31', endDate: '2026-10-01', rows: [] }, 'https://geargeekz.ridgepix.workers.dev').records).toHaveLength(0);
  });

  test('identifies striking-distance, low-CTR, page-one and multi-page query reviews', () => {
    const rows = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [
        { keys: ['travel charging kit', '/blog/travel-charging'], clicks: 1, impressions: 300, position: 6.4 },
        { keys: ['travel charging kit', '/guides/travel-power'], clicks: 0, impressions: 80, position: 14 },
        { keys: ['portable power for flights', '/products/power-bank'], clicks: 0, impressions: 90, position: 27 },
        { keys: ['earbuds for travel', '/blog/travel-charging'], clicks: 0, impressions: 8, position: 5 },
      ],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const report = buildOrganicSearchOpportunities(rows, graph);
    expect(report.queue.some((item) => item.type === 'striking-distance')).toBe(true);
    expect(report.queue.some((item) => item.type === 'page-one-opportunity')).toBe(true);
    expect(report.queue.some((item) => item.type === 'content-relevance')).toBe(true);
    expect(report.queue.some((item) => item.type === 'multi-page-query' && item.relatedPages.includes('/guides/travel-power'))).toBe(true);
    expect(report.totals.impressions).toBe(478);
  });

  test('flags unusually low CTR for high-ranking pages without promising traffic gains', () => {
    const rows = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [{ keys: ['premium travel headphones', '/blog/travel-charging'], clicks: 0, impressions: 500, position: 2.4 }],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const report = buildOrganicSearchOpportunities(rows, graph);
    expect(report.queue[0]).toMatchObject({ type: 'low-ctr', benchmarkClickGap: 50 });
    expect(report.queue[0].priority).toBeGreaterThan(50);
  });

  test('compares equal-length non-overlapping windows and flags gains, declines and new queries', () => {
    const previous = normalizeSearchPerformanceImport({
      startDate: '2026-07-01', endDate: '2026-09-30',
      rows: [
        { keys: ['travel power', '/blog/travel-charging'], clicks: 5, impressions: 100, position: 12 },
        { keys: ['travel headphones', '/products/power-bank'], clicks: 3, impressions: 100, position: 6 },
      ],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const current = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [
        { keys: ['travel power', '/blog/travel-charging'], clicks: 10, impressions: 150, position: 10 },
        { keys: ['travel headphones', '/products/power-bank'], clicks: 0, impressions: 60, position: 9 },
        { keys: ['new travel query', '/guides/travel-power'], clicks: 0, impressions: 30, position: 18 },
      ],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const comparison = compareOrganicSearchWindows(current, previous);
    expect(comparison.available).toBe(true);
    expect(comparison.currentDays).toBe(92);
    expect(comparison.items.find((item) => item.query === 'travel power')?.trend).toBe('gaining');
    expect(comparison.items.find((item) => item.query === 'travel headphones')?.trend).toBe('declining');
    expect(comparison.items.find((item) => item.query === 'new travel query')?.trend).toBe('new-query');
  });

  test('refuses misleading comparisons across overlapping or unequal reporting windows', () => {
    const previous = normalizeSearchPerformanceImport({
      startDate: '2026-08-01', endDate: '2026-09-30',
      rows: [{ keys: ['travel power', '/blog/travel-charging'], clicks: 1, impressions: 20, position: 12 }],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const current = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [{ keys: ['travel power', '/blog/travel-charging'], clicks: 2, impressions: 40, position: 10 }],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    expect(compareOrganicSearchWindows(current, previous).available).toBe(false);
  });

  test('rejects equal-length but non-consecutive comparison windows', () => {
    const previous = normalizeSearchPerformanceImport({
      startDate: '2026-06-01', endDate: '2026-08-31',
      rows: [{ keys: ['travel power', '/blog/travel-charging'], clicks: 1, impressions: 20, position: 12 }],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const current = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [{ keys: ['travel power', '/blog/travel-charging'], clicks: 2, impressions: 40, position: 10 }],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    expect(compareOrganicSearchWindows(current, previous).available).toBe(false);
  });

  test('does not invent opportunities for zero-impression or below-threshold rows', () => {
    const rows = normalizeSearchPerformanceImport({
      startDate: '2026-10-01', endDate: '2026-12-31',
      rows: [{ keys: ['unseen query', '/blog/travel-charging'], clicks: 0, impressions: 0, position: 80 }],
    }, 'https://geargeekz.ridgepix.workers.dev').records;
    const report = buildOrganicSearchOpportunities(rows, graph);
    expect(report.queue).toHaveLength(0);
    expect(report.totals.queries).toBe(1);
    expect(report.totals.impressions).toBe(0);
  });
});
