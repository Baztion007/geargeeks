import { AMAZON_ASSOCIATE_DISCLOSURE, getCompliantAffiliateRel } from './affiliate-policy';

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
