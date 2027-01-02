import { SITE_URL } from '@/lib/site-config';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { brands, getBrandBySlug } from '@/data/brands';
import { products as staticProducts } from '@/data/products';
import { buildCatalogueBrands } from '@/lib/catalogue-brands';
import type { Brand, Product } from '@/lib/types';
import { BrandPage } from '@/components/views/BrandPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';
import { getSearchIndexableProducts, mergeCatalogueRecordsBySlug } from '@/lib/search-indexability';
import { getCatalogHubData } from '@/lib/catalog-pages';

export const dynamicParams = true;

function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

async function findBrand(slug: string) {
  const fallback = getBrandBySlug(slug);
  try {
    const record = await db.brandDB.findUnique({ where: { slug } });
    if (record) return { ...fallback, ...record };
    const productRows = await db.product.findMany({ where: { brandSlug: slug } });
    if (productRows.length > 0) {
      return buildCatalogueBrands(
        fallback ? [fallback] : [],
        productRows as unknown as Pick<Product, 'brandSlug' | 'brand' | 'categorySlug'>[],
      ).find((brand) => brand.slug === slug);
    }
  } catch {
    // Keep statically authored and product-derived brand pages available if the database is unavailable.
  }
  return buildCatalogueBrands(
    fallback ? [fallback] : [],
    staticProducts,
  ).find((brand) => brand.slug === slug);
}

async function hasIndexableBrandInventory(slug: string): Promise<boolean> {
  if (slug === 'unknown') return false;
  try {
    const rows = await db.product.findMany();
    const products = mergeCatalogueRecordsBySlug(staticProducts, rows as unknown as Product[]) as Product[];
    return getSearchIndexableProducts(products).some((product) => product.brandSlug === slug);
  } catch {
    return getSearchIndexableProducts(staticProducts).some((product) => product.brandSlug === slug);
  }
}

export function generateStaticParams() {
  return brands.map((brand) => ({ slug: brand.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [brand, hasInventory] = await Promise.all([findBrand(slug), hasIndexableBrandInventory(slug)]);
  if (!brand) return { title: 'Brand Not Found', robots: { index: false, follow: false } };
  const name = textValue(brand.name, 'GearGeekz');
  const title = `${name} Products & Guides`;
  const description = textValue(brand.description);
  const url = `${SITE_URL}/brands/${slug}`;
  const logo = textValue(brand.logo);
  return {
    title, description, alternates: { canonical: url },
    robots: hasInventory && textValue(brand.description).length >= 40 ? undefined : { index: false, follow: true },
    openGraph: { type: 'website', title, description, url, images: logo ? [logo] : [] },
    twitter: { card: 'summary_large_image', title, description, images: logo ? [logo] : [] },
  };
}

export default async function BrandRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [brand, catalogue] = await Promise.all([findBrand(slug), getCatalogHubData()]);
  if (!brand) notFound();
  const name = textValue(brand.name, 'Brand');
  const breadcrumbs = createBreadcrumbStructuredData([{ name: 'Home', item: SITE_URL }, { name: 'Brands', item: `${SITE_URL}/brands` }, { name, item: `${SITE_URL}/brands/${slug}` }]);
  return <ContentPageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} /><BrandPage brandSlug={slug} initialBrand={brand as Brand} initialBrands={catalogue.brands} initialProducts={catalogue.products} /></ContentPageShell>;
}
