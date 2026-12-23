import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/auto-seed';
import { blogPosts as staticBlogPosts } from '@/data/blog-posts';
import type { BlogPost } from '@/lib/types';
import { BlogPage } from '@/components/views/BlogPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export const metadata: Metadata = {
  title: 'Blog: Buying Guides & Gear Advice',
  description: 'Read practical articles and product comparisons covering travel gear, home office setups, headphones, and everyday technology.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    type: 'website',
    title: 'GearGeekz Blog',
    description: 'Practical articles and product comparisons for everyday gear.',
    url: `${SITE_URL}/blog`,
  },
};

async function getInitialBlogPosts(): Promise<BlogPost[]> {
  try {
    await ensureSeeded();
    const posts = await db.blogPost.findMany({ orderBy: { publishedAt: 'desc' } });
    return (posts.length > 0 ? posts : staticBlogPosts) as BlogPost[];
  } catch {
    // Keep the editorial archive available if the database is temporarily unavailable.
    return staticBlogPosts;
  }
}

export default async function BlogIndexRoute() {
  const initialPosts = await getInitialBlogPosts();
  return <ContentPageShell><BlogPage initialPosts={initialPosts} /></ContentPageShell>;
}
