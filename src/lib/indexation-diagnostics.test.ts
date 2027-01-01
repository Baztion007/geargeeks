import { describe, expect, test } from 'bun:test';
import { buildIndexationHistorySummary, diagnoseIndexation } from './indexation-diagnostics';

describe('indexation diagnostics', () => {
  test('does not recommend indexing pages intentionally excluded by site policy', () => {
    const result = diagnoseIndexation({ status: 'crawled-not-indexed', sitemapEligible: false, eligibilityReasons: ['Research overview is missing.'] });
    expect(result.code).toBe('not-sitemap-eligible');
    expect(result.requestReinspection).toBe(false);
    expect(result.action).toContain('Do not request indexing');
  });

  test('distinguishes robots, noindex, soft 404 and fetch failures', () => {
    expect(diagnoseIndexation({ status: 'blocked', robotsTxtState: 'BLOCKED' }).code).toBe('robots-blocked');
    expect(diagnoseIndexation({ status: 'blocked', indexingState: 'BLOCKED_BY_META_TAG' }).code).toBe('noindex-directive');
    expect(diagnoseIndexation({ status: 'other-not-indexed', pageFetchState: 'SOFT_404' }).code).toBe('soft-404');
    expect(diagnoseIndexation({ status: 'other-not-indexed', pageFetchState: 'SERVER_ERROR' }).code).toBe('fetch-failure');
  });

  test('separates canonical conflict from content-quality and discovery decisions', () => {
    expect(diagnoseIndexation({ status: 'indexed', googleCanonical: 'https://example.com/a', userCanonical: 'https://example.com/b' }).code).toBe('canonical-conflict');
    expect(diagnoseIndexation({ status: 'crawled-not-indexed' }).code).toBe('crawled-quality-review');
    expect(diagnoseIndexation({ status: 'discovered-not-indexed' }).code).toBe('discovery-review');
    expect(diagnoseIndexation({ status: 'unknown' }).code).toBe('unknown-to-google');
  });

  test('tracks recovery, deterioration and unchanged inspection histories', () => {
    const report = buildIndexationHistorySummary([
      { path: '/a', status: 'indexed', inspectedAt: '2027-01-03T00:00:00Z' },
      { path: '/a', status: 'crawled-not-indexed', inspectedAt: '2027-01-02T00:00:00Z' },
      { path: '/b', status: 'discovered-not-indexed', inspectedAt: '2027-01-03T00:00:00Z' },
      { path: '/b', status: 'indexed', inspectedAt: '2027-01-02T00:00:00Z' },
      { path: '/c', status: 'indexed', inspectedAt: '2027-01-03T00:00:00Z' },
      { path: '/c', status: 'indexed', inspectedAt: '2027-01-02T00:00:00Z' },
    ]);
    expect(report.recovered).toBe(1);
    expect(report.deteriorated).toBe(1);
    expect(report.changed).toBe(2);
    expect(report.urlsWithHistory).toBe(3);
  });
});
