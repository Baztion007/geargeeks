import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { getCatalogHubData } from '@/lib/catalog-pages';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';
export const metadata: Metadata = {
  title: 'Products & Gear | GearGeekz',
  description: 'Browse the GearGeekz product catalogue, compare practical gear options, and open detailed product information and buying guidance.',
  alternates: { canonical: `${SITE_URL}/products` },
  openGraph: { type: 'website', title: 'Products & Gear | GearGeekz', description: 'Browse product information and practical gear comparisons.', url: `${SITE_URL}/products` },
};

export default async function ProductsIndexPage() {
  const { products } = await getCatalogHubData();
  return <ContentPageShell><div className="mx-auto max-w-6xl px-4 py-10">
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-gray-500"><Link href="/">Home</Link><span aria-hidden="true"> / </span><span>Products</span></nav>
    <header className="mb-8"><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Products &amp; Gear</h1><p className="mt-3 max-w-3xl text-gray-600 dark:text-gray-300">Browse product information across travel, home office, audio, and everyday lifestyle categories. Open an item to review its features, specifications, and related buying guidance.</p><p className="mt-2 text-sm text-gray-500">{products.length} catalogue items</p></header>
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => <li key={product.slug} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800"><h2 className="text-lg font-semibold"><Link className="text-gray-900 hover:text-amber-700 dark:text-white dark:hover:text-amber-400" href={`/products/${product.slug}`}>{product.title}</Link></h2><p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{product.excerpt}</p><div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm"><Link className="text-amber-700 hover:underline dark:text-amber-400" href={`/categories/${product.categorySlug}`}>{product.category}</Link>{product.brandSlug ? <Link className="text-gray-500 hover:underline dark:text-gray-400" href={`/brands/${product.brandSlug}`}>{product.brand}</Link> : null}</div></li>)}</ul>
  </div></ContentPageShell>;
}
