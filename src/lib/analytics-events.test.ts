import { describe, expect, test } from 'bun:test';
import {
  buildCampaignFunnel, isAllowedAnalyticsMerchant, isAllowedAnalyticsPost, isValidAnalyticsEventId,
  normalizeAnalyticsLandingPagePath, normalizeAnalyticsPagePath, normalizeAnalyticsPlacement,
  normalizeAnalyticsProductId, normalizeAnalyticsTag, parseAnalyticsDays,
} from './analytics-events';

describe('analytics event validation', () => {
  test('validates event IDs, merchants, placements and product identifiers', () => {
    expect(isValidAnalyticsEventId('6f1f8c6a-9d8b-4c3a-8b2f-0e3b3d7a9a11')).toBe(true);
    expect(isValidAnalyticsEventId('not-an-id')).toBe(false);
    expect(isValidAnalyticsEventId(null)).toBe(false);
    expect(isAllowedAnalyticsMerchant('amazon')).toBe(true);
    expect(isAllowedAnalyticsMerchant('random')).toBe(false);
    expect(normalizeAnalyticsPlacement('check-price')).toBe('check-price');
    expect(normalizeAnalyticsPlacement('script')).toBe('unknown');
    expect(normalizeAnalyticsProductId(' B00H7WP2R4 ')).toBe('B00H7WP2R4');
    expect(normalizeAnalyticsProductId('bad' + String.fromCharCode(0) + 'id')).toBeNull();
    expect(normalizeAnalyticsProductId('x'.repeat(161))).toBeNull();
  });
  test('rejects malformed, external, traversal and encoded-separator paths', () => {
    expect(normalizeAnalyticsPagePath('/products/travel-pack')).toBe('/products/travel-pack');
    for (const path of ['//evil.example/path', '/products/../admin', '/products/%2e%2e/admin', '/path?secret=value', '/products%2fadmin', '/products%5cadmin', '/products/%00admin', '/products/%ZZ', '/products//item']) {
      expect(normalizeAnalyticsPagePath(path)).toBeNull();
    }
    expect(normalizeAnalyticsLandingPagePath('/campaigns/travel-tech')).toBe('/campaigns/travel-tech');
    expect(normalizeAnalyticsLandingPagePath('/campaigns/Travel-Tech')).toBe('');
    expect(normalizeAnalyticsLandingPagePath('/campaigns/travel-tech/extra')).toBe('');
  });
  test('normalizes Unicode attribution and bounds tag lengths', () => {
    expect(normalizeAnalyticsTag('  Pinterest' + String.fromCharCode(0) + ' ')).toBe('Pinterest');
    expect(normalizeAnalyticsTag('  Ｐｉｎｔｅｒｅｓｔ  ')).toBe('Pinterest');
    expect(normalizeAnalyticsTag('x'.repeat(140))).toHaveLength(120);
    expect(normalizeAnalyticsTag(null)).toBe('');
  });
  test('accepts verifiable same-origin JSON requests and rejects invalid metadata', () => {
    const allowed = { origin: 'https://geargeekz.ridgepix.workers.dev', requestOrigin: 'https://geargeekz.ridgepix.workers.dev', fetchSite: 'same-origin', contentType: 'application/json', contentLength: '120' };
    expect(isAllowedAnalyticsPost(allowed)).toBe(true);
    expect(isAllowedAnalyticsPost({ ...allowed, origin: null })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, origin: 'https://attacker.example' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, fetchSite: 'cross-site' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, fetchSite: 'same-site' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentLength: '9000' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentLength: '-1' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentType: 'text/plain' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentType: 'application/jsonp' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentType: null })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentLength: '9007199254740992' })).toBe(false);
  });
  test('clamps reporting windows safely', () => {
    expect(parseAnalyticsDays('7')).toBe(7);
    expect(parseAnalyticsDays('999')).toBe(90);
    expect(parseAnalyticsDays('0')).toBe(1);
    expect(parseAnalyticsDays('-1')).toBe(30);
    expect(parseAnalyticsDays('nope')).toBe(30);
    expect(parseAnalyticsDays('9'.repeat(400))).toBe(30);
  });
});
describe('campaign funnel aggregation', () => {
  const row = (pagePath: string, utmCampaign: string, count: number | string) => ({ pagePath, utmSource: 'pinterest', utmMedium: 'social', utmCampaign, count });
  test('sums duplicate visits and click rows instead of overwriting them', () => {
    const funnel = buildCampaignFunnel(
      [row('/campaigns/travel', 'launch', 20), row('/campaigns/travel', 'launch', 5)],
      [row('/campaigns/travel', 'launch', 3), row('/campaigns/travel', 'launch', 2), row('/campaigns/audio', 'audio', 2)],
    );
    expect(funnel).toHaveLength(2);
    expect(funnel[0]).toMatchObject({ visits: 25, clicks: 5, clickThroughRate: 20 });
    expect(funnel[1]).toMatchObject({ visits: 0, clicks: 2, clickThroughRate: 0 });
  });
  test('ignores negative, non-numeric and infinite counts and caps output', () => {
    const visits = Array.from({ length: 25 }, (_, index) => row('/campaigns/page-' + index, 'campaign-' + index, index + 1));
    const funnel = buildCampaignFunnel([...visits, row('/campaigns/page-24', 'campaign-24', 'bad'), row('/campaigns/page-24', 'campaign-24', Infinity as unknown as number)], []);
    expect(funnel).toHaveLength(20);
    expect(funnel[0].visits).toBe(25);
    expect(funnel[19]?.visits).toBe(6);
  });
});
