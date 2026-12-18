import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { brands, getBrandBySlug } from '@/data/brands';
import { BrandPage } from '@/components/views/BrandPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export function generateStaticParams() {
  return brands.map((brand) => ({ slug: brand.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand) return { title: 'Brand Not Found', robots: { index: false, follow: false } };
  const title = `${brand.name} Products & Buying Guides`;
  const description = brand.description;
  const url = `${SITE_URL}/brands/${brand.slug}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', title, description, url, images: brand.logo ? [brand.logo] : [] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function BrandRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getBrandBySlug(slug)) notFound();
  return <ContentPageShell><BrandPage brandSlug={slug} /></ContentPageShell>;
}
