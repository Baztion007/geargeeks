import { absoluteSiteUrl, SITE_URL } from './site-config';

export interface RssFeedPost {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  category?: string;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function validDate(value: string): string | undefined {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toUTCString();
}

export function buildRssFeed(posts: RssFeedPost[], siteUrl = SITE_URL): string {
  const items = posts
    .filter((post) => post.slug.trim() && post.title.trim())
    .map((post) => {
      const url = absoluteSiteUrl(`/blog/${encodeURIComponent(post.slug)}`, siteUrl);
      const pubDate = validDate(post.publishedAt);
      return [
        '<item>',
        `<title>${escapeXml(post.title)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<description>${escapeXml(post.excerpt || '')}</description>`,
        ...(post.category?.trim() ? [`<category>${escapeXml(post.category)}</category>`] : []),
        ...(pubDate ? [`<pubDate>${pubDate}</pubDate>`] : []),
        '</item>',
      ].join('');
    })
    .join('');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0"><channel>',
    '<title>GearGeekz — Buying Guides &amp; Gear Advice</title>',
    `<link>${absoluteSiteUrl('/', siteUrl)}</link>`,
    '<description>Practical buying guides, product comparisons and useful lifestyle shopping advice from GearGeekz.</description>',
    '<language>en-us</language>',
    items,
    '</channel></rss>',
  ].join('');
}
