import { SITE_URL } from '@/lib/site-config';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { blogPosts, getBlogPostBySlug } from '@/data/blog-posts';
import type { BlogPost } from '@/lib/types';
import { getSearchIndexableBlogPosts } from '@/lib/search-indexability';
import { BlogPostPage } from '@/components/views/BlogPostPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { createArticleStructuredData, createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';
import { createSeoDescription, createSeoTitle } from '@/lib/seo-metadata';

export const dynamicParams = true;

function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

// React request cache deduplicates the metadata and page-body lookup.
const findBlogPost = cache(async (slug: string) => {
  const fallback = getBlogPostBySlug(slug);
  try {
    const record = await db.blogPost.findUnique({ where: { slug } });
    if (record) return { ...(fallback ?? {}), ...record } as unknown as BlogPost;
  } catch {
    // Static editorial pages remain available on DB errors.
  }
  return fallback;
});

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await findBlogPost(slug);
  if (!post) return { title: 'Article Not Found', robots: { index: false, follow: false } };
  const title = createSeoTitle(textValue(post.title, 'GearGeekz Buying Guide'));
  const description = createSeoDescription(textValue(post.excerpt));
  const url = `${SITE_URL}/blog/${slug}`;
  const image = textValue(post.image);
  return {
    title, description, alternates: { canonical: url },
    robots: getSearchIndexableBlogPosts([post]).length ? undefined : { index: false, follow: true },
    openGraph: { type: 'article', title, description, url, images: image ? [image] : [] },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : [] },
  };
}

export default async function BlogPostRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await findBlogPost(slug);
  if (!post) notFound();
  const title = textValue(post.title, 'GearGeekz Article');
  const article = createArticleStructuredData({
    headline: title,
    description: textValue(post.excerpt),
    url: `${SITE_URL}/blog/${slug}`,
    image: textValue(post.image) || undefined,
    datePublished: textValue(post.publishedAt) || undefined,
    dateModified: textValue(post.updatedAt) || undefined,
  });
  const breadcrumbs = createBreadcrumbStructuredData([{ name: 'Home', item: SITE_URL }, { name: 'Blog', item: `${SITE_URL}/blog` }, { name: title, item: `${SITE_URL}/blog/${slug}` }]);
  return <ContentPageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(article) }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} /><BlogPostPage postSlug={slug} initialPost={post as BlogPost} /></ContentPageShell>;
}
