import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { products, getProductBySlug } from '@/data/products';
import ProductDetailPage from '@/components/views/ProductDetailPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: 'Product Not Found', robots: { index: false, follow: false } };
  const title = product.title;
  const description = product.excerpt;
  const url = `${SITE_URL}/products/${product.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images: product.image ? [product.image] : [] },
    twitter: { card: 'summary_large_image', title, description, images: product.image ? [product.image] : [] },
  };
}

export default async function ProductRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getProductBySlug(slug)) notFound();
  return <ContentPageShell><ProductDetailPage productSlug={slug} /></ContentPageShell>;
}
