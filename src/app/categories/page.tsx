import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { getCatalogHubData } from '@/lib/catalog-pages';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';
export const metadata: Metadata = {
  title: 'Browse Gear Categories | GearGeekz',
  description: 'Explore GearGeekz product categories, with practical product information and buying guides for travel, home office, audio, and more.',
  alternates: { canonical: `${SITE_URL}/categories` },
  openGraph: { type: 'website', title: 'Browse Gear Categories | GearGeekz', description: 'Explore product categories and related gear.', url: `${SITE_URL}/categories` },
};

export default async function CategoriesIndexPage() {
  const { products, categories } = await getCatalogHubData();
  return <ContentPageShell><div className="mx-auto max-w-6xl px-4 py-10">
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-gray-500"><Link href="/">Home</Link><span aria-hidden="true"> / </span><span>Categories</span></nav>
    <header className="mb-8"><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Browse Gear Categories</h1><p className="mt-3 max-w-3xl text-gray-600 dark:text-gray-300">Explore product collections by use and interest. Each category connects to relevant product details and research-led buying guidance.</p></header>
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{categories.map((category) => { const count = products.filter((product) => product.categorySlug === category.slug).length; return <li key={category.slug} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800"><h2 className="text-lg font-semibold"><Link className="text-gray-900 hover:text-amber-700 dark:text-white dark:hover:text-amber-400" href={`/categories/${category.slug}`}>{category.name}</Link></h2><p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{category.description}</p><p className="mt-3 text-xs text-gray-500">{count} {count === 1 ? 'product' : 'products'} in catalogue</p><ul className="mt-3 space-y-1">{products.filter((product) => product.categorySlug === category.slug).slice(0, 4).map((product) => <li key={product.slug}><Link className="text-sm text-amber-700 hover:underline dark:text-amber-400" href={`/products/${product.slug}`}>{product.title}</Link></li>)}</ul></li>; })}</ul>
  </div></ContentPageShell>;
}
