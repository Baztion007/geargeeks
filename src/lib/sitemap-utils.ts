export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

const MAX_SITEMAP_URLS = 50_000;

export function createCampaignSitemapEntries(slugs: string[], siteUrl: string): SitemapEntry[] {
  return slugs.filter((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)).map((slug) => ({
    url: `${siteUrl}/campaigns/${encodeURIComponent(slug)}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));
}

export function isValidSitemapUrl(value: string, siteUrl: string): boolean {
  try {
    if (/%2e|%2f|%5c/i.test(value)) return false;
    const base = new URL(siteUrl);
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.origin !== base.origin) return false;
    if (url.username || url.password || url.search || url.hash) return false;
    if (!url.pathname.startsWith('/') || url.pathname.startsWith('//') || /[\\\u0000-\u0020]/.test(url.pathname)) return false;
    let decoded: string;
    try { decoded = decodeURIComponent(url.pathname); } catch { return false; }
    if (decoded.includes('\\') || /[\u0000-\u001f\u007f]/.test(decoded)) return false;
    if (decoded.split('/').some((segment) => segment === '.' || segment === '..')) return false;
    return true;
  } catch { return false; }
}

export function mergeSitemapEntries(fallback: SitemapEntry[], live: SitemapEntry[], siteUrl?: string): SitemapEntry[] {
  const origin = siteUrl || fallback[0]?.url;
  if (!origin) return [];
  const entries = new Map<string, SitemapEntry>();
  for (const entry of [...fallback, ...live]) {
    if (!entry || typeof entry.url !== 'string' || !isValidSitemapUrl(entry.url, origin)) continue;
    const previous = entries.get(entry.url);
    const lastModified = entry.lastModified instanceof Date && !Number.isNaN(entry.lastModified.getTime())
      ? entry.lastModified : previous?.lastModified;
    entries.set(entry.url, { ...previous, ...entry, lastModified });
    if (entries.size >= MAX_SITEMAP_URLS) break;
  }
  return [...entries.values()];
}
