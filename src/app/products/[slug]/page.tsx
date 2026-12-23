import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { products, getProductBySlug } from '@/data/products';
import type { Product } from '@/lib/types';
import { enrichKnownProduct } from '@/lib/product-enrichments';
import ProductDetailPage from '@/components/views/ProductDetailPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';
export const dynamicParams = true;

function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

async function findProduct(slug: string) {
  const fallback = getProductBySlug(slug);
  try {
    const record = await db.product.findUnique({ where: { slug } });
    if (record) {
      // Never render the stale pre-migration Anker record on the server while
      // the first request triggers the guarded database refresh.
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
}

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) return { title: 'Product Not Found', robots: { index: false, follow: false } };
  const title = textValue(product.title, 'GearGeekz Product Guide');
  const description = textValue(product.excerpt);
  const url = `${SITE_URL}/products/${slug}`;
  const image = textValue(product.image);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images: image ? [image] : [] },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : [] },
  };
}

export default async function ProductRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) notFound();
  const title = textValue(product.title, 'Product');
  const breadcrumbs = createBreadcrumbStructuredData([{ name: 'Home', item: SITE_URL }, { name: 'Products', item: `${SITE_URL}/products` }, { name: title, item: `${SITE_URL}/products/${slug}` }]);
  return <ContentPageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} /><ProductDetailPage productSlug={slug} initialProduct={product as Product} /></ContentPageShell>;
}
