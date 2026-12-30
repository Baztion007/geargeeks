import { strict as assert } from 'node:assert';
import { buildCampaignFunnel, isAllowedAnalyticsPost, isValidAnalyticsEventId, normalizeAnalyticsPagePath, normalizeAnalyticsTag, parseAnalyticsDays } from './analytics-events';
assert.equal(isValidAnalyticsEventId('6f1f8c6a-9d8b-4c3a-8b2f-0e3b3d7a9a11'), true);
assert.equal(isValidAnalyticsEventId('not-an-id'), false);
assert.equal(normalizeAnalyticsPagePath('/products/travel-pack'), '/products/travel-pack');
assert.equal(normalizeAnalyticsPagePath('//evil.example/path'), null);
assert.equal(normalizeAnalyticsPagePath('/products/../admin'), null);
assert.equal(normalizeAnalyticsPagePath('/products/%2e%2e/admin'), null);
assert.equal(normalizeAnalyticsPagePath('/path?secret=value'), null);
assert.equal(normalizeAnalyticsTag('  Pinterest\u0000 '), 'Pinterest');
assert.equal(parseAnalyticsDays('7'), 7);
assert.equal(parseAnalyticsDays('999'), 90);
assert.equal(parseAnalyticsDays('-1'), 30);
assert.equal(parseAnalyticsDays('nope'), 30);
const allowed = { origin: 'https://geargeekz.ridgepix.workers.dev', requestOrigin: 'https://geargeekz.ridgepix.workers.dev', fetchSite: 'same-origin', contentType: 'application/json', contentLength: '120' };
assert.equal(isAllowedAnalyticsPost(allowed), true);
assert.equal(isAllowedAnalyticsPost({ ...allowed, origin: 'https://attacker.example' }), false);
assert.equal(isAllowedAnalyticsPost({ ...allowed, fetchSite: 'cross-site' }), false);
assert.equal(isAllowedAnalyticsPost({ ...allowed, contentLength: '9000' }), false);
assert.equal(isAllowedAnalyticsPost({ ...allowed, contentType: 'text/plain' }), false);
const funnel = buildCampaignFunnel(
 [{ pagePath: '/campaigns/travel', utmSource: 'pinterest', utmMedium: 'social', utmCampaign: 'launch', count: 20 }],
 [
  { pagePath: '/campaigns/travel', utmSource: 'pinterest', utmMedium: 'social', utmCampaign: 'launch', count: 5 },
  { pagePath: '/campaigns/audio', utmSource: 'pinterest', utmMedium: 'social', utmCampaign: 'audio', count: 2 },
 ],
);
assert.equal(funnel.length, 2);
assert.equal(funnel[0].clickThroughRate, 25);
assert.equal(funnel[1].visits, 0);
assert.equal(funnel[1].clickThroughRate, 0);
console.log('Analytics event validation and campaign funnel tests passed.');
