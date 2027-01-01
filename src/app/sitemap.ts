import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { products } from '@/data/products';
import { categories } from '@/data/categories';
import { brands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { blogPosts } from '@/data/blog-posts';
import { campaignPages } from '@/data/campaign-pages';
import { getSearchIndexableCampaigns } from '@/lib/campaign-indexability';
import type { BlogPost, Brand, Category, Product } from '@/lib/types';
import { buildCatalogueBrands } from '@/lib/catalog-pages';
import {
  getSearchIndexableBlogPosts,
  getSearchIndexableBrands,
  getSearchIndexableCategories,
  getSearchIndexableGuides,
  getSearchIndexableProducts,
  mergeCatalogueRecordsBySlug,
} from '@/lib/search-indexability';
import { createCampaignSitemapEntries, mergeSitemapEntries, type SitemapEntry } from '@/lib/sitemap-utils';
import { SITE_URL } from '@/lib/site-config';

// Read the database at request time so content created in the admin panel is discoverable.
// Only editorially complete, canonical catalogue URLs are exposed to search crawlers.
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
    { url: `${SITE_URL}/products`, changeFrequency: 'weekly', priority: 0.9 }
    { url: `${SITE_URL}/products`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/guides`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/campaigns`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/categories`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/brands`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/site-map`, changeFrequency: 'weekly', priority: 0.6 },
    ...createCampaignSitemapEntries(getSearchIndexableCampaigns(campaignPages, blogPosts, buyingGuides, categories).map((page) => page.slug), SITE_URL),
  ];

  const liveResults = await Promise.allSettled([
    db.product.findMany(),
    db.categoryDB.findMany(),
    db.brandDB.findMany(),
    db.blogPost.findMany(),
  ]);
  const [productResult, categoryResult, brandResult, blogResult] = liveResults;

  const allProducts = mergeCatalogueRecordsBySlug(
    products,
    productResult.status === 'fulfilled' ? productResult.value as unknown as Product[] : [],
  ) as Product[];
  const indexableProducts = getSearchIndexableProducts(allProducts);
  const allCategories = mergeCatalogueRecordsBySlug(
    categories,
    categoryResult.status === 'fulfilled' ? categoryResult.value as unknown as Category[] : [],
  ) as Category[];
  const allBrands = mergeCatalogueRecordsBySlug(
    brands,
    brandResult.status === 'fulfilled' ? brandResult.value as unknown as Brand[] : [],
  ) as Brand[];
  const catalogueBrands = buildCatalogueBrands(allBrands, indexableProducts);
  const allPosts = mergeCatalogueRecordsBySlug(
    blogPosts,
    blogResult.status === 'fulfilled' ? blogResult.value as unknown as BlogPost[] : [],
  ) as BlogPost[];

  const entries: SitemapEntry[] = [
    ...staticPages,
    ...indexableProducts.map((product) => ({
      url: `${SITE_URL}/products/${encodeURIComponent(product.slug)}`,
      lastModified: asDate(product.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    ...getSearchIndexableCategories(allCategories, indexableProducts).map((category) => ({
      url: `${SITE_URL}/categories/${encodeURIComponent(category.slug)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...getSearchIndexableBrands(catalogueBrands, indexableProducts).map((brand) => ({
      url: `${SITE_URL}/brands/${encodeURIComponent(brand.slug)}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...getSearchIndexableGuides(buyingGuides, indexableProducts).map((guide) => ({
      url: `${SITE_URL}/guides/${encodeURIComponent(guide.slug)}`,
      lastModified: asDate(guide.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...getSearchIndexableBlogPosts(allPosts).map((post) => ({
      url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
      lastModified: asDate(post.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];

  return mergeSitemapEntries([], entries, SITE_URL) as MetadataRoute.Sitemap;
}
