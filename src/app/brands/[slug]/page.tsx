import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { brands, getBrandBySlug } from '@/data/brands';
import type { Brand } from '@/lib/types';
import { BrandPage } from '@/components/views/BrandPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';
import { createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';
export const dynamicParams = true;

function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

async function findBrand(slug: string) {
  const fallback = getBrandBySlug(slug);
  try {
    const record = await db.brandDB.findUnique({ where: { slug } });
    if (record) return { ...fallback, ...record };
  } catch {
    // Keep statically authored brand pages available if the database is unavailable.
  }
  return fallback;
}

export function generateStaticParams() {
  return brands.map((brand) => ({ slug: brand.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const brand = await findBrand(slug);
  if (!brand) return { title: 'Brand Not Found', robots: { index: false, follow: false } };
  const name = textValue(brand.name, 'GearGeekz');
  const title = `${name} Products & Guides`;
  const description = textValue(brand.description);
  const url = `${SITE_URL}/brands/${slug}`;
  const logo = textValue(brand.logo);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', title, description, url, images: logo ? [logo] : [] },
    twitter: { card: 'summary_large_image', title, description, images: logo ? [logo] : [] },
  };
}

export default async function BrandRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await findBrand(slug);
  if (!brand) notFound();
  const breadcrumbs = createBreadcrumbStructuredData([{ name: 'Home', item: SITE_URL }, { name: 'Brands', item: `${SITE_URL}/brands` }, { name: brand.name, item: `${SITE_URL}/brands/${slug}` }]);
  return <ContentPageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} /><BrandPage brandSlug={slug} initialBrand={brand as Brand} /></ContentPageShell>;
}
