import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { blogPosts } from '@/data/blog-posts';
import type { BlogPost } from '@/lib/types';
import { buildRssFeed, type RssFeedPost } from '@/lib/rss-feed';

export const dynamic = 'force-dynamic';

async function getFeedPosts(): Promise<RssFeedPost[]> {
  const posts = new Map<string, BlogPost>();
  for (const post of blogPosts) posts.set(post.slug, post);

  try {
    const records = await db.blogPost.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });
    for (const record of records) {
      if (typeof record.slug !== 'string' || !record.slug.trim()) continue;
      const existing = posts.get(record.slug);
      posts.set(record.slug, { ...existing, ...record } as BlogPost);
    }
  } catch {
    // Keep the static editorial feed available if the database is unavailable.
  }

  return [...posts.values()]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 50)
    .map((post) => ({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      publishedAt: post.publishedAt,
      category: post.category,
    }));
}

export async function GET() {
  const xml = buildRssFeed(await getFeedPosts());
  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
