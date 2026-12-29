import { buildAffiliateClickAnalyticsParams } from './affiliate-tracking';

const params = buildAffiliateClickAnalyticsParams({
  merchant: 'amazon',
  productId: 'B0EXAMPLE1',
  placement: 'check-price',
  pagePath: '/products/sample-product',
  destinationUrl: 'https://www.amazon.com/s?k=sample&tag=productreview0b-20',
  attribution: {
    utmSource: 'pinterest',
    utmMedium: 'social',
    utmCampaign: 'travel-tech',
    utmTerm: 'packing',
    utmContent: 'pin-variant-a',
  },
});

const expected: Record<string, string> = {
  merchant: 'amazon',
  product_id: 'B0EXAMPLE1',
  link_placement: 'check-price',
  page_path: '/products/sample-product',
  link_url: 'https://www.amazon.com/s?k=sample&tag=productreview0b-20',
  destination_host: 'www.amazon.com',
  utm_source: 'pinterest',
  utm_medium: 'social',
  utm_campaign: 'travel-tech',
  utm_term: 'packing',
  utm_content: 'pin-variant-a',
};

for (const [key, value] of Object.entries(expected)) {
  if (params[key] !== value) {
    throw new Error(`Affiliate GA4 event test failed for ${key}: expected "${value}", received "${params[key]}"`);
  }
}

const malformedDestination = buildAffiliateClickAnalyticsParams({
  merchant: 'amazon',
  productId: 'B0EXAMPLE1',
  placement: 'affiliate-link',
  pagePath: '/products/sample-product',
  destinationUrl: 'not-a-valid-url',
});
if (malformedDestination.destination_host !== '') {
  throw new Error('Malformed optional destinations must not break affiliate click measurement.');
}

console.log('Affiliate GA4 event tests passed.');
