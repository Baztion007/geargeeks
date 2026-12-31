import { AMAZON_ASSOCIATE_DISCLOSURE, getCompliantAffiliateRel, isValidAffiliateMerchantUpdate, isValidAffiliateSettingsUpdate } from './affiliate-policy';

if (AMAZON_ASSOCIATE_DISCLOSURE !== 'As an Amazon Associate I earn from qualifying purchases.') {
  throw new Error('The Amazon Associates disclosure must retain the exact required wording.');
}

const rel = getCompliantAffiliateRel('external custom-token');
for (const token of ['external', 'custom-token', 'sponsored', 'nofollow', 'noopener', 'noreferrer']) {
  if (!rel.split(/\s+/).includes(token)) throw new Error('Affiliate rel attributes are missing: ' + token);
}
if (rel.split(/\s+/).filter((token) => token === 'sponsored').length !== 1) {
  throw new Error('Affiliate rel attributes must not contain duplicates.');
}

console.log('Affiliate disclosure and link policy tests passed.');

const validAmazonUpdate = {
  name: 'Amazon',
  affiliateTag: 'gear-20',
  baseUrl: 'https://www.amazon.com',
  urlTemplate: 'https://www.amazon.com/dp/{productId}?tag={tag}',
  enabled: true,
  priority: 1,
  color: '#FF9900',
  icon: 'shopping-bag',
};
if (!isValidAffiliateMerchantUpdate('amazon', validAmazonUpdate)) {
  throw new Error('A valid Amazon merchant configuration should be accepted.');
}
for (const invalid of [
  { ...validAmazonUpdate, baseUrl: 'https://amazon.com.attacker.example' },
  { ...validAmazonUpdate, baseUrl: 'http://www.amazon.com' },
  { ...validAmazonUpdate, urlTemplate: 'https://attacker.example/{productId}?tag={tag}' },
  { ...validAmazonUpdate, urlTemplate: 'https://www.amazon.com/' },
  { ...validAmazonUpdate, affiliateTag: 'tag with spaces' },
  { ...validAmazonUpdate, priority: 0 },
  { ...validAmazonUpdate, enabled: 'yes' },
  { ...validAmazonUpdate, extraField: 'not-allowed' },
]) {
  if (isValidAffiliateMerchantUpdate('amazon', invalid)) {
    throw new Error('Unsafe merchant configuration should be rejected: ' + JSON.stringify(invalid));
  }
}
if (isValidAffiliateMerchantUpdate('unknown', validAmazonUpdate)) {
  throw new Error('Unknown merchants must be rejected.');
}

if (!isValidAffiliateSettingsUpdate({ linkStrategy: 'direct', openInNewTab: true })) {
  throw new Error('Valid affiliate settings should be accepted.');
}
for (const invalid of [
  { linkStrategy: 'external' },
  { redirectPrefix: 'https://attacker.example/' },
  { redirectPrefix: '//attacker.example/' },
  { redirectPrefix: '/go/../admin' },
  { openInNewTab: 'true' },
  { injected: true },
  {},
]) {
  if (isValidAffiliateSettingsUpdate(invalid)) {
    throw new Error('Unsafe affiliate settings should be rejected: ' + JSON.stringify(invalid));
  }
}
