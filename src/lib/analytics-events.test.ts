/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test';
import {
  buildCampaignFunnel,
  isAllowedAnalyticsPost,
  isValidAnalyticsEventId,
  normalizeAnalyticsPagePath,
  normalizeAnalyticsTag,
  parseAnalyticsDays,
} from './analytics-events';

describe('analytics event validation', () => {
  test('accepts UUID event IDs and rejects malformed identifiers', () => {
    expect(isValidAnalyticsEventId('6f1f8c6a-9d8b-4c3a-8b2f-0e3b3d7a9a11')).toBe(true);
    expect(isValidAnalyticsEventId('not-an-id')).toBe(false);
    expect(isValidAnalyticsEventId(null)).toBe(false);
  });

  test('normalizes safe page paths and rejects traversal, origins and encoded controls', () => {
    expect(normalizeAnalyticsPagePath('/products/travel-pack')).toBe('/products/travel-pack');
    expect(normalizeAnalyticsPagePath('//evil.example/path')).toBeNull();
    expect(normalizeAnalyticsPagePath('/products/../admin')).toBeNull();
    expect(normalizeAnalyticsPagePath('/products/%2e%2e/admin')).toBeNull();
    expect(normalizeAnalyticsPagePath('/path?secret=value')).toBeNull();
    expect(normalizeAnalyticsPagePath('/path/%5cadmin')).toBeNull();
    expect(normalizeAnalyticsPagePath('/path/%00admin')).toBeNull();
    expect(normalizeAnalyticsPagePath('/path/%E0%A4%A')).toBeNull();
  });

  test('strips control characters and bounds campaign tags', () => {
    expect(normalizeAnalyticsTag('  Pinterest' + String.fromCharCode(0) + ' ')).toBe('Pinterest');
    expect(normalizeAnalyticsTag('x'.repeat(140))).toHaveLength(120);
    expect(normalizeAnalyticsTag(null)).toBe('');
  });

  test('clamps reporting windows and safely handles invalid or oversized numbers', () => {
    expect(parseAnalyticsDays('7')).toBe(7);
    expect(parseAnalyticsDays('999')).toBe(90);
    expect(parseAnalyticsDays('0')).toBe(1);
    expect(parseAnalyticsDays('-1')).toBe(30);
    expect(parseAnalyticsDays('nope')).toBe(30);
    expect(parseAnalyticsDays('9'.repeat(400))).toBe(30);
    expect(parseAnalyticsDays(null)).toBe(30);
  });

  test('allows same-origin JSON requests and rejects cross-origin or invalid payload metadata', () => {
    const allowed = {
      origin: 'https://geargeekz.ridgepix.workers.dev',
      requestOrigin: 'https://geargeekz.ridgepix.workers.dev',
      fetchSite: 'same-origin',
      contentType: 'application/json',
      contentLength: '120',
    };
    expect(isAllowedAnalyticsPost(allowed)).toBe(true);
    expect(isAllowedAnalyticsPost({ ...allowed, contentType: 'application/json; charset=utf-8' })).toBe(true);
    expect(isAllowedAnalyticsPost({ ...allowed, origin: 'https://attacker.example' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, origin: 'not a URL' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, fetchSite: 'cross-site' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentLength: '9000' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentLength: '-1' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentType: 'application/jsonp' })).toBe(false);
    expect(isAllowedAnalyticsPost({ ...allowed, contentType: null })).toBe(false);
  });
});

describe('campaign funnel aggregation', () => {
  const row = (pagePath: string, utmCampaign: string, count: number | string) => ({
    pagePath,
    utmSource: 'pinterest',
    utmMedium: 'social',
    utmCampaign,
    count,
  });

  test('joins visits and clicks and calculates click-through rate', () => {
    const funnel = buildCampaignFunnel(
      [row('/campaigns/travel', 'launch', 20)],
      [row('/campaigns/travel', 'launch', 5), row('/campaigns/audio', 'audio', 2)],
    );
    expect(funnel).toHaveLength(2);
    expect(funnel[0]).toMatchObject({ utmCampaign: 'launch', visits: 20, clicks: 5, clickThroughRate: 25 });
    expect(funnel[1]).toMatchObject({ utmCampaign: 'audio', visits: 0, clicks: 2, clickThroughRate: 0 });
  });

  test('aggregates duplicate rows and sanitizes negative, non-numeric and infinite counts', () => {
    const funnel = buildCampaignFunnel(
      [row('/campaigns/travel', 'launch', '12'), row('/campaigns/travel', 'launch', 8), row('/campaigns/travel', 'launch', 'bad')],
      [row('/campaigns/travel', 'launch', '3'), row('/campaigns/travel', 'launch', -2), row('/campaigns/travel', 'launch', Infinity)],
    );
    expect(funnel).toHaveLength(1);
    expect(funnel[0]).toMatchObject({ visits: 20, clicks: 3, clickThroughRate: 15 });
  });

  test('limits results to the twenty highest-click campaign combinations', () => {
    const visits = Array.from({ length: 25 }, (_, index) => row('/campaigns/page-' + index, 'campaign-' + index, index + 1));
    const funnel = buildCampaignFunnel(visits, []);
    expect(funnel).toHaveLength(20);
    expect(funnel[0].visits).toBe(25);
    expect(funnel[19]?.visits).toBe(6);
  });
});
