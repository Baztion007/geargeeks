import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { blogPosts, getBlogPostBySlug } from '@/data/blog-posts';
import { BlogPostPage } from '@/components/views/BlogPostPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: 'Article Not Found', robots: { index: false, follow: false } };
  const title = post.title;
  const description = post.excerpt;
  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images: post.image ? [post.image] : [] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function BlogPostRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getBlogPostBySlug(slug)) notFound();
  return <ContentPageShell><BlogPostPage postSlug={slug} /></ContentPageShell>;
}
