export const AMAZON_ASSOCIATE_DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

export function getCompliantAffiliateRel(configuredRel = ''): string {
  const tokens = configuredRel.split(/\s+/).filter(Boolean);
  return [...new Set([...tokens, 'sponsored', 'nofollow', 'noopener', 'noreferrer'])].join(' ');
}
