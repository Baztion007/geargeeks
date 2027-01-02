import { SITE_URL } from '@/lib/site-config';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { products, getProductBySlug } from '@/data/products';
import type { Product } from '@/lib/types';
import { enrichKnownProduct } from '@/lib/product-enrichments';
import { isSearchIndexableProduct } from '@/lib/search-indexability';
import ProductDetailPage from '@/components/views/ProductDetailPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { serializeJsonLd } from '@/lib/structured-data';
import { generateProductPageJsonLd } from '@/lib/seo';
import { getCatalogHubData } from '@/lib/catalog-pages';
import { createSeoDescription, createSeoTitle } from '@/lib/seo-metadata';

export const dynamicParams = true;

function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

// Metadata and the page body share one database lookup for the same slug.
const findProduct = cache(async (slug: string) => {
  const fallback = getProductBySlug(slug);
  try {
    const record = await db.product.findUnique({ where: { slug } });
    if (record) {
      const isLegacyAnkerRecord = slug === 'anker-737-power-bank'
        && (record.title === 'Anker 737 Power Bank 24,000 mAh'
          || (typeof record.image === 'string' && record.image.includes('/images/anker-737-power-bank.jpg')));
      if (isLegacyAnkerRecord && fallback) return enrichKnownProduct(fallback);
      return enrichKnownProduct({ ...fallback, ...record } as Product);
    }
  } catch {
    // Keep statically authored catalogue pages available if the database is unavailable.
  }
  return fallback ? enrichKnownProduct(fallback) : undefined;
});

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) return { title: 'Product Not Found', robots: { index: false, follow: false } };
  const title = createSeoTitle(textValue(product.title, 'GearGeekz Product Guide'));
  const description = createSeoDescription(textValue(product.excerpt));
  const url = `${SITE_URL}/products/${slug}`;
  const image = textValue(product.image);
  return {
    title, description, alternates: { canonical: url },
    robots: isSearchIndexableProduct(product) ? undefined : { index: false, follow: true },
    openGraph: { type: 'article', title, description, url, images: image ? [image] : [] },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : [] },
  };
}

export default async function ProductRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, catalogue] = await Promise.all([findProduct(slug), getCatalogHubData()]);
  if (!product) notFound();
  const structuredData = generateProductPageJsonLd(product);
  return <ContentPageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} /><ProductDetailPage productSlug={slug} initialProduct={product as Product} initialCategories={catalogue.categories} initialBrands={catalogue.brands} /></ContentPageShell>;
}
