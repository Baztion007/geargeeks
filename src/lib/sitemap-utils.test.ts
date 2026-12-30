import { createCampaignSitemapEntries, isValidSitemapUrl, mergeSitemapEntries, type SitemapEntry } from './sitemap-utils';

const fallback: SitemapEntry[] = [
  { url: 'https://example.com/products/static-item', priority: 0.9 },
  { url: 'https://example.com/blog/static-post', priority: 0.7 },
];
const live: SitemapEntry[] = [
  { url: 'https://example.com/products/static-item', lastModified: new Date('2026-12-20T00:00:00.000Z') },
  { url: 'https://example.com/products/admin-added-item', priority: 0.9 },
  { url: 'https://attacker.example/poisoned', priority: 1 },
  { url: 'https://example.com/products/item?utm_source=spam', priority: 1 },
  { url: 'https://example.com/products/%2Fadmin', priority: 1 },
  { url: 'https://example.com/products/%2e%2e/admin', priority: 1 },
];
const merged = mergeSitemapEntries(fallback, live, 'https://example.com');
if (merged.length !== 3) throw new Error('Sitemap entries should be deduplicated and unsafe entries excluded.');
const updated = merged.find((entry) => entry.url.endsWith('/products/static-item'));
if (!updated?.lastModified || updated.priority !== 0.9) throw new Error('Live metadata should enrich the fallback entry.');
if (!merged.some((entry) => entry.url.endsWith('/blog/static-post'))) throw new Error('Fallback content should remain when live data is absent.');
if (!merged.some((entry) => entry.url.endsWith('/products/admin-added-item'))) throw new Error('Database-only content should be included.');

const campaigns = createCampaignSitemapEntries(['travel-tech', 'home-office', 'not a slug', '../admin'], 'https://example.com');
if (campaigns.length !== 2) throw new Error('Only canonical campaign slugs should enter the sitemap.');
if (!campaigns.some((entry) => entry.url === 'https://example.com/campaigns/travel-tech')) throw new Error('Campaign URLs should use the canonical site URL.');
if (campaigns.some((entry) => entry.url.includes('?'))) throw new Error('Campaign sitemap URLs must not include tracking parameters.');
if (campaigns.some((entry) => entry.priority !== 0.7 || entry.changeFrequency !== 'monthly')) throw new Error('Campaign sitemap metadata should remain consistent.');

if (!isValidSitemapUrl('https://example.com/products/anker-737', 'https://example.com')) throw new Error('Valid same-origin HTTPS URLs should be accepted.');
for (const unsafe of [
  'http://example.com/products/item',
  'https://other.example/products/item',
  'https://example.com/products/item#details',
  'https://example.com/products/item?ref=campaign',
  'https://example.com/products/%2Fadmin',
  'https://example.com/products/%5Cadmin',
  'https://example.com/products/%2e%2e/admin',
  'https://example.com//attacker.example/path',
]) {
  if (isValidSitemapUrl(unsafe, 'https://example.com')) throw new Error(`Unsafe sitemap URL should be rejected: ${unsafe}`);
}
console.log('Sitemap merge, canonical URL safety, and campaign entry tests passed.');
