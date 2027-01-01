import { SITE_URL } from '@/lib/site-config';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { categories, getCategoryBySlug } from '@/data/categories';
import { products as staticProducts } from '@/data/products';
import type { Category, Product } from '@/lib/types';
import { CategoryPage } from '@/components/views/CategoryPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';
import { getSearchIndexableProducts, mergeCatalogueRecordsBySlug } from '@/lib/search-indexability';
import { getCatalogHubData } from '@/lib/catalog-pages';

export const dynamicParams = true;

function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

async function findCategory(slug: string) {
  const fallback = getCategoryBySlug(slug);
  try {
    const record = await db.categoryDB.findUnique({ where: { slug } });
    if (record) return { ...fallback, ...record };
  } catch {
    // Keep statically authored category pages available if the database is unavailable.
  }
  return fallback;
}

async function hasIndexableCategoryInventory(slug: string): Promise<boolean> {
  try {
    const rows = await db.product.findMany();
    const products = mergeCatalogueRecordsBySlug(staticProducts, rows as unknown as Product[]) as Product[];
    return getSearchIndexableProducts(products).some((product) => product.categorySlug === slug);
  } catch {
    return getSearchIndexableProducts(staticProducts).some((product) => product.categorySlug === slug);
  }
}

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [category, hasInventory] = await Promise.all([findCategory(slug), hasIndexableCategoryInventory(slug)]);
  if (!category) return { title: 'Category Not Found', robots: { index: false, follow: false } };
  const name = textValue(category.name, 'GearGeekz');
  const title = `${name} Buying Guides`;
  const description = textValue(category.description);
  const url = `${SITE_URL}/categories/${slug}`;
  const image = textValue(category.image);
  return {
    title, description, alternates: { canonical: url },
    robots: hasInventory && textValue(category.description).length >= 40 ? undefined : { index: false, follow: true },
    openGraph: { type: 'website', title, description, url, images: image ? [image] : [] },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : [] },
  };
}

export default async function CategoryRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [category, catalogue] = await Promise.all([findCategory(slug), getCatalogHubData()]);
  if (!category) notFound();
  const name = textValue(category.name, 'Category');
  const breadcrumbs = createBreadcrumbStructuredData([{ name: 'Home', item: SITE_URL }, { name: 'Categories', item: `${SITE_URL}/categories` }, { name, item: `${SITE_URL}/categories/${slug}` }]);
  return <ContentPageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} /><CategoryPage categorySlug={slug} initialCategory={category as Category} initialCategories={catalogue.categories} initialBrands={catalogue.brands} initialProducts={catalogue.products} initialBlogPosts={catalogue.blogPosts} /></ContentPageShell>;
}
