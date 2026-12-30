import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { products } from '@/data/products';
import { categories } from '@/data/categories';
import { brands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts } from '@/data/blog-posts';
import { campaignPages } from '@/data/campaign-pages';
import { buildCatalogueBrands } from '@/lib/catalog-pages';
import { createCampaignSitemapEntries, mergeSitemapEntries, type SitemapEntry } from '@/lib/sitemap-utils';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

// Read the database at request time so content created in the admin panel is discoverable.
// Static catalogue data remains the fallback if the database is temporarily unavailable.
export const dynamic = 'force-dynamic';

function asDate(value: unknown): Date | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'string' && value.trim()) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: SitemapEntry[] = [
    { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/blog`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/guides`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/campaigns`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/categories`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/brands`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/site-map`, changeFrequency: 'weekly', priority: 0.6 },
    ...createCampaignSitemapEntries(campaignPages.map((page) => page.slug), SITE_URL),
  ];

  const fallback: SitemapEntry[] = [
    ...staticPages,
    ...products.map((product) => ({
      url: `${SITE_URL}/products/${product.slug}`,
      lastModified: asDate(product.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    ...categories.map((category) => ({
      url: `${SITE_URL}/categories/${category.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...buildCatalogueBrands(brands, products).map((brand) => ({
      url: `${SITE_URL}/brands/${brand.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...buyingGuides.map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: asDate(guide.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...blogPosts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: asDate(post.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];

  const liveResults = await Promise.allSettled([
    db.product.findMany(),
    db.categoryDB.findMany(),
    db.brandDB.findMany(),
    db.blogPost.findMany(),
  ]);

  const live: SitemapEntry[] = [];
  const [productResult, categoryResult, brandResult, blogResult] = liveResults;

  if (productResult.status === 'fulfilled') {
    for (const item of productResult.value) {
      if (typeof item.slug === 'string' && item.slug) live.push({
        url: `${SITE_URL}/products/${encodeURIComponent(item.slug)}`,
        lastModified: asDate(item.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.9,
      });
      if (typeof item.brandSlug === 'string' && item.brandSlug.trim()) live.push({
        url: `${SITE_URL}/brands/${encodeURIComponent(item.brandSlug.trim())}`,
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    }
  }
  if (categoryResult.status === 'fulfilled') {
    for (const item of categoryResult.value) {
      if (typeof item.slug === 'string' && item.slug) live.push({
        url: `${SITE_URL}/categories/${encodeURIComponent(item.slug)}`,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  }
  if (brandResult.status === 'fulfilled') {
    for (const item of brandResult.value) {
      if (typeof item.slug === 'string' && item.slug) live.push({
        url: `${SITE_URL}/brands/${encodeURIComponent(item.slug)}`,
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    }
  }
  if (blogResult.status === 'fulfilled') {
    for (const item of blogResult.value) {
      if (typeof item.slug === 'string' && item.slug) live.push({
        url: `${SITE_URL}/blog/${encodeURIComponent(item.slug)}`,
        lastModified: asDate(item.updatedAt),
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    }
  }

  return mergeSitemapEntries(fallback, live, SITE_URL) as MetadataRoute.Sitemap;
}
