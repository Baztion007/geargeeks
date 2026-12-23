import { strict as assert } from 'node:assert';
import { buildCampaignTrackingUrl } from './campaign-links';

const generated = new URL(buildCampaignTrackingUrl({
  slug: 'travel-tech',
  source: 'Pinterest',
  medium: 'Social',
  campaign: 'GearGeekz December Launch',
  content: 'Pin 01 Travel Checklist',
}));
assert.equal(generated.origin, 'https://geargeekz.ridgepix.workers.dev');
assert.equal(generated.pathname, '/campaigns/travel-tech');
assert.equal(generated.searchParams.get('utm_source'), 'pinterest');
assert.equal(generated.searchParams.get('utm_medium'), 'social');
assert.equal(generated.searchParams.get('utm_campaign'), 'geargeekz-december-launch');
assert.equal(generated.searchParams.get('utm_content'), 'pin-01-travel-checklist');
assert.throws(() => buildCampaignTrackingUrl({ slug: '../admin', source: 'pinterest', campaign: 'launch' }));
assert.throws(() => buildCampaignTrackingUrl({ slug: 'travel-tech', source: '', campaign: 'launch' }));
assert.throws(() => buildCampaignTrackingUrl({ slug: 'travel-tech', source: 'pinterest', campaign: '' }));

console.log('Campaign link builder tests passed.');
