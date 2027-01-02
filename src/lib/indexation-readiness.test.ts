import { describe, expect, test } from 'bun:test';
import { buildIndexationReadiness } from './indexation-readiness';

describe('indexation readiness operations', () => {
  const candidates = [
    { path: '/products/thin', entity: 'product', status: 'crawled-not-indexed', sitemapEligible: true, depth: 2, inbound: 2 },
    { path: '/blog/strong', entity: 'article', status: 'discovered-not-indexed', sitemapEligible: true, depth: 5, inbound: 1 },
    { path: '/products/excluded', entity: 'product', status: 'unknown', sitemapEligible: false, depth: 1, inbound: 3 },
    { path: '/brands/unscored', entity: 'brand', status: 'not-inspected', sitemapEligible: true, depth: null, inbound: 0 },
  ];
  test('maps page quality evidence to exact canonical route paths', () => {
    const result = buildIndexationReadiness(candidates, [
      { path: '/products/thin', score: 45, wordCount: 52 },
      { path: '/blog/strong', score: 96, wordCount: 740 },
    ], [
      { entity: 'product', slug: 'thin', code: 'thin-content', severity: 'warning', message: 'Add specific detail.' },
      { entity: 'article', slug: 'strong', code: 'stale-content-review', severity: 'warning', message: 'Review sources.' },
    ]);
    expect(result[0].qualityBand).toBe('weak');
    expect(result[0].qualityFindings[0].code).toBe('thin-content');
    expect(result[0].readinessActions[0]).toContain('Expand this page');
    expect(result[1].qualityBand).toBe('strong');
    expect(result[1].readinessActions.some(action => action.includes('Review source evidence'))).toBe(true);
  });
  test('keeps excluded and unscored pages distinct and never invents a quality score', () => {
    const result = buildIndexationReadiness(candidates, [], []);
    expect(result[2].qualityBand).toBe('excluded');
    expect(result[2].qualityScore).toBeNull();
    expect(result[3].qualityBand).toBe('unscored');
    expect(result[3].readinessActions[0]).toContain('internal links');
  });
});
