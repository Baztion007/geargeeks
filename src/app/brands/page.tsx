import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { getCatalogHubData } from '@/lib/catalog-pages';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';
export const metadata: Metadata = {
  title: 'Brands & Manufacturers | GearGeekz',
  description: 'Browse brands featured in the GearGeekz catalogue and explore related product information and buying guides.',
  alternates: { canonical: `${SITE_URL}/brands` },
  openGraph: { type: 'website', title: 'Brands & Manufacturers | GearGeekz', description: 'Explore brands and related catalogue products.', url: `${SITE_URL}/brands` },
};

export default async function BrandsIndexPage() {
  const { products, brands } = await getCatalogHubData();
  return <ContentPageShell><div className="mx-auto max-w-6xl px-4 py-10">
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-gray-500"><Link href="/">Home</Link><span aria-hidden="true"> / </span><span>Brands</span></nav>
    <header className="mb-8"><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Brands &amp; Manufacturers</h1><p className="mt-3 max-w-3xl text-gray-600 dark:text-gray-300">Explore manufacturers represented in the GearGeekz catalogue and find product details by brand.</p></header>
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{brands.map((brand) => { const matching = products.filter((product) => product.brandSlug === brand.slug); return <li key={brand.slug} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800"><h2 className="text-lg font-semibold"><Link className="text-gray-900 hover:text-amber-700 dark:text-white dark:hover:text-amber-400" href={`/brands/${brand.slug}`}>{brand.name}</Link></h2><p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{brand.description}</p><p className="mt-3 text-xs text-gray-500">{matching.length} {matching.length === 1 ? 'product' : 'products'} in catalogue</p><ul className="mt-3 space-y-1">{matching.slice(0, 4).map((product) => <li key={product.slug}><Link className="text-sm text-amber-700 hover:underline dark:text-amber-400" href={`/products/${product.slug}`}>{product.title}</Link></li>)}</ul></li>; })}</ul>
  </div></ContentPageShell>;
}
