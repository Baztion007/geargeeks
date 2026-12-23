export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

export function createCampaignSitemapEntries(slugs: string[], siteUrl: string): SitemapEntry[] {
  return slugs.map((slug) => ({
    url: `${siteUrl}/campaigns/${encodeURIComponent(slug)}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));
}

export function mergeSitemapEntries(
  fallback: SitemapEntry[],
  live: SitemapEntry[],
): SitemapEntry[] {
  const entries = new Map<string, SitemapEntry>();
  for (const entry of fallback) entries.set(entry.url, entry);
  for (const entry of live) {
    const previous = entries.get(entry.url);
    entries.set(entry.url, {
      ...previous,
      ...entry,
      lastModified: entry.lastModified ?? previous?.lastModified,
    });
  }
  return [...entries.values()];
}
