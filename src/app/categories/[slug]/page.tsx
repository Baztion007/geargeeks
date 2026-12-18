import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { categories, getCategoryBySlug } from '@/data/categories';
import { CategoryPage } from '@/components/views/CategoryPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: 'Category Not Found', robots: { index: false, follow: false } };
  const title = `${category.name} Buying Guides & Product Comparisons`;
  const description = category.description;
  const url = `${SITE_URL}/categories/${category.slug}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', title, description, url, images: category.image ? [category.image] : [] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function CategoryRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getCategoryBySlug(slug)) notFound();
  return <ContentPageShell><CategoryPage categorySlug={slug} /></ContentPageShell>;
}
