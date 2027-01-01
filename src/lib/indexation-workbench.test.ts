import { describe, expect, test } from 'bun:test';
import { inspectionBatchUrls, selectInspectionBatch } from './indexation-workbench';

const rows = [
  { path: '/a', status: 'unknown', priority: 70, sitemapEligible: true, inspectionUrl: 'https://search.google.com/search-console/inspect?resource_id=https%3A%2F%2Fgeargeekz.ridgepix.workers.dev%2F&id=https%3A%2F%2Fgeargeekz.ridgepix.workers.dev%2Fa' },
  { path: '/b', status: 'indexed', priority: 100, sitemapEligible: true, inspectionUrl: 'https://search.google.com/search-console/inspect?id=https%3A%2F%2Fgeargeekz.ridgepix.workers.dev%2Fb' },
  { path: '/c', status: 'discovered-not-indexed', priority: 95, sitemapEligible: true, inspectionUrl: 'https://search.google.com/search-console/inspect?id=https%3A%2F%2Fgeargeekz.ridgepix.workers.dev%2Fc' },
  { path: '/d', status: 'unknown', priority: 99, sitemapEligible: false, inspectionUrl: 'https://search.google.com/search-console/inspect?id=https%3A%2F%2Fgeargeekz.ridgepix.workers.dev%2Fd' },
  { path: '/c', status: 'unknown', priority: 80, sitemapEligible: true, inspectionUrl: 'https://search.google.com/search-console/inspect?id=https%3A%2F%2Fgeargeekz.ridgepix.workers.dev%2Fc' },
  { path: '/e', status: 'not-inspected', priority: 65, sitemapEligible: true, inspectionUrl: 'invalid' },
];

describe('indexation inspection workbench', () => {
  test('selects the highest-priority eligible non-indexed URLs and deduplicates paths', () => {
    expect(selectInspectionBatch(rows).map(row => row.path)).toEqual(['/c', '/a', '/e']);
  });

  test('caps batches at ten and safely enforces a positive limit', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({
      path: '/page-' + index, status: 'unknown', priority: index,
      sitemapEligible: true, inspectionUrl: 'https://search.google.com/search-console/inspect?id=https%3A%2F%2Fexample.com%2F' + index,
    }));
    expect(selectInspectionBatch(many, 99)).toHaveLength(10);
    expect(selectInspectionBatch(many, 0)).toHaveLength(1);
  });

  test('extracts only absolute page URLs from Google inspection links', () => {
    expect(inspectionBatchUrls(rows).slice(0, 2)).toEqual([
      'https://geargeekz.ridgepix.workers.dev/c',
      'https://geargeekz.ridgepix.workers.dev/a',
    ]);
  });
});
