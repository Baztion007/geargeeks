import { CAMPAIGN_ATTRIBUTION_KEY, resolveCampaignAttribution } from './campaign-attribution';

function createStorage(initial?: string) {
  let value = initial ?? null;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => { value = next; },
    read: () => value,
  };
}

const storage = createStorage();
const first = resolveCampaignAttribution(
  new URLSearchParams('utm_source=pinterest&utm_medium=social&utm_campaign=travel-kit&utm_content=pin-a'),
  storage,
  '/campaigns/travel-tech',
);
if (first.utmSource !== 'pinterest' || first.utmCampaign !== 'travel-kit' || first.landingPagePath !== '/campaigns/travel-tech') {
  throw new Error('Captures campaign attribution on the landing page.');
}
if (!storage.read() || JSON.parse(storage.read() || '{}').utmSource !== 'pinterest' || JSON.parse(storage.read() || '{}').landingPagePath !== '/campaigns/travel-tech') {
  throw new Error('Persists campaign attribution in session storage.');
}

const later = resolveCampaignAttribution(new URLSearchParams(''), storage);
if (later.utmSource !== 'pinterest' || later.utmContent !== 'pin-a' || later.landingPagePath !== '/campaigns/travel-tech') {
  throw new Error('Retains attribution after navigation to a URL without UTM parameters.');
}

const override = resolveCampaignAttribution(
  new URLSearchParams('utm_campaign=summer-audio'),
  storage,
);
if (override.utmCampaign !== 'summer-audio' || override.utmSource !== 'pinterest') {
  throw new Error('Current campaign parameters override matching fields and preserve other attribution.');
}

const empty = resolveCampaignAttribution(new URLSearchParams(''), createStorage());
if (Object.values(empty).some(Boolean)) throw new Error('Returns empty attribution for an untagged visit.');

const malformed = resolveCampaignAttribution(new URLSearchParams(''), createStorage('{broken'));
if (Object.values(malformed).some(Boolean)) throw new Error('Safely ignores malformed stored attribution.');

console.log('Passed 5 campaign attribution checks.');
