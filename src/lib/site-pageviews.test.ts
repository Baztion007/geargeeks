import { describe, expect, test } from 'bun:test';
import { buildSitePageView, resolveTrackedPagePath } from './site-pageviews';

describe('privacy-minimal site page views', () => {
  test('normalizes page paths and records UTM attribution', () => {
    const event = buildSitePageView('/products/travel-pack', '?utm_source=pinterest&utm_medium=social&utm_campaign=travel-tech&utm_content=pin-b', 'https://www.pinterest.com/pin/123', 'https://geargeekz.ridgepix.workers.dev');
    expect(event).toEqual({ pagePath:'/products/travel-pack', referrerHost:'www.pinterest.com', utmSource:'pinterest', utmMedium:'social', utmCampaign:'travel-tech', utmTerm:'', utmContent:'pin-b' });
  });
  test('does not retain full referrer URLs or same-site referrers', () => {
    const event = buildSitePageView('/guides/travel', '', 'https://geargeekz.ridgepix.workers.dev/blog?private=1', 'https://geargeekz.ridgepix.workers.dev');
    expect(event?.referrerHost).toBe('');
  });
  test('excludes admin, API and malformed paths', () => {
    expect(buildSitePageView('/admin', '', '', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
    expect(buildSitePageView('/admin-products', '', '', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
    expect(buildSitePageView('/api/affiliate/track', '', '', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
    expect(buildSitePageView('//evil.example', '', '', 'https://geargeekz.ridgepix.workers.dev')).toBeNull();
  });
  test('resolves crawlable paths and legacy hash routes consistently', () => {
    expect(resolveTrackedPagePath('/products/travel-pack', '')).toBe('/products/travel-pack');
    expect(resolveTrackedPagePath('/', '#/product/travel-pack')).toBe('/product/travel-pack');
    expect(resolveTrackedPagePath('/', '#/search/private%20question')).toBe('/search');
    expect(resolveTrackedPagePath('/', '#/admin')).toBe('/admin');
  });
  test('removes free-text search terms from tracked page paths', () => {
    expect(buildSitePageView('/search/private%20medical%20question', '', '', 'https://geargeekz.ridgepix.workers.dev')?.pagePath).toBe('/search');
  });
  test('drops malformed referrers and safely normalizes UTM values', () => {
    const event = buildSitePageView('/blog', '?utm_source=%00pinterest', 'javascript:alert(1)', 'https://geargeekz.ridgepix.workers.dev');
    expect(event?.referrerHost).toBe('');
    expect(event?.utmSource).toBe('pinterest');
  });
});
