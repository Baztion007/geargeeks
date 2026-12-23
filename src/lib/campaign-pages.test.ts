import { strict as assert } from 'node:assert';
import { campaignPages, getCampaignPage } from '../data/campaign-pages';

assert.equal(campaignPages.length, 3);
assert.equal(new Set(campaignPages.map((page) => page.slug)).size, campaignPages.length);
for (const page of campaignPages) {
  assert.ok(page.title.trim().length > 0);
  assert.ok(page.description.trim().length > 0);
  assert.ok(page.resources.length >= 3);
  assert.equal(new Set(page.resources.map((resource) => resource.href)).size, page.resources.length);
  for (const resource of page.resources) {
    assert.ok(resource.href.startsWith('/'));
    assert.ok(resource.title.trim().length > 0);
    assert.ok(resource.description.trim().length > 0);
  }
}
assert.equal(getCampaignPage('travel-tech')?.resources[0].href, '/blog/ultimate-travel-tech-packing-list-2026');
assert.equal(getCampaignPage('home-office')?.resources[0].href, '/blog/how-to-build-perfect-home-office');
assert.equal(getCampaignPage('everyday-audio')?.resources[0].href, '/blog/wireless-earbuds-vs-headphones');
assert.equal(getCampaignPage('not-a-campaign'), undefined);

console.log('Campaign landing page tests passed.');
