import { strict as assert } from 'node:assert';
import { buildCampaignPageView } from './campaign-pageviews';

assert.deepEqual(buildCampaignPageView('/campaigns/travel-tech', '?utm_source=Pinterest&utm_medium=social&utm_campaign=launch&utm_content=pin-01'), {
  pagePath: '/campaigns/travel-tech',
  utmSource: 'Pinterest',
  utmMedium: 'social',
  utmCampaign: 'launch',
  utmTerm: '',
  utmContent: 'pin-01',
});
assert.equal(buildCampaignPageView('/blog/example', '?utm_source=pinterest'), null);
assert.equal(buildCampaignPageView('/campaigns/../admin', ''), null);
assert.equal(buildCampaignPageView('/campaigns/Travel-Tech', ''), null);
assert.equal(buildCampaignPageView('/campaigns/travel-tech/extra', ''), null);
assert.equal(buildCampaignPageView('/campaigns/' + 'a'.repeat(600), ''), null);
assert.equal(buildCampaignPageView('/campaigns/travel-tech', '?utm_source=Pin%00terest')?.utmSource, 'Pinterest');
console.log('Campaign page view tests passed.');
