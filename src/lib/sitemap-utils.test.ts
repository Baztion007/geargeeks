import { createCampaignSitemapEntries, mergeSitemapEntries, type SitemapEntry } from './sitemap-utils';

const fallback: SitemapEntry[] = [
  { url: 'https://example.com/products/static-item', priority: 0.9 },
  { url: 'https://example.com/blog/static-post', priority: 0.7 },
];
const live: SitemapEntry[] = [
  { url: 'https://example.com/products/static-item', lastModified: new Date('2026-12-20T00:00:00.000Z') },
  { url: 'https://example.com/products/admin-added-item', priority: 0.9 },
];
const merged = mergeSitemapEntries(fallback, live);
if (merged.length !== 3) throw new Error('Sitemap entries should be deduplicated by URL.');
const updated = merged.find((entry) => entry.url.endsWith('/products/static-item'));
if (!updated?.lastModified || updated.priority !== 0.9) throw new Error('Live metadata should enrich the fallback entry.');
if (!merged.some((entry) => entry.url.endsWith('/blog/static-post'))) throw new Error('Fallback content should remain when live data is absent.');
if (!merged.some((entry) => entry.url.endsWith('/products/admin-added-item'))) throw new Error('Database-only content should be included.');

const campaigns = createCampaignSitemapEntries(['travel-tech', 'home-office', 'everyday-audio'], 'https://example.com');
if (campaigns.length !== 3) throw new Error('Every campaign landing page should be included in the sitemap.');
if (!campaigns.some((entry) => entry.url === 'https://example.com/campaigns/travel-tech')) throw new Error('Campaign URLs should use the canonical site URL.');
if (campaigns.some((entry) => entry.url.includes('?'))) throw new Error('Campaign sitemap URLs must not include tracking parameters.');
if (campaigns.some((entry) => entry.priority !== 0.7 || entry.changeFrequency !== 'monthly')) throw new Error('Campaign sitemap metadata should remain consistent.');
console.log('Sitemap merge and campaign entry tests passed.');
