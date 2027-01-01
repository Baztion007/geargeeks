import { SITE_URL } from '@/lib/site-config';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { blogPosts } from '@/data/blog-posts';
import { db } from '@/lib/db';
import type { BlogPost } from '@/lib/types';
import { getSearchIndexableBlogPosts, mergeCatalogueRecordsBySlug } from '@/lib/search-indexability';
import { brands } from '@/data/brands';
import { buyingGuides } from '@/data/buying-guides';
import { campaignPages } from '@/data/campaign-pages';
import { categories } from '@/data/categories';
import { getCatalogHubData } from '@/lib/catalog-pages';


export const metadata: Metadata = {
  title: 'Site Directory | GearGeekz',
  description: 'Browse the GearGeekz directory of product information, categories, brands, research-led buying guides, articles and topic collections.',
  alternates: { canonical: `${SITE_URL}/site-map` },
  openGraph: {
    type: 'website',
    title: 'GearGeekz Site Directory',
    description: 'A directory of GearGeekz products, categories, brands, articles and buying guides.',
    url: `${SITE_URL}/site-map`,
  },
};

const linkClass = 'text-sm leading-6 text-sky-700 hover:text-sky-900 hover:underline';

function DirectorySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-bold text-[#131921]">{title}</h2>
      <ul className="space-y-2">{children}</ul>
    </section>
  );
}

export default async function SiteMapPage() {
  const [{ products, categories, brands }, databasePosts] = await Promise.all([
    getCatalogHubData(),
    db.blogPost.findMany().catch(() => []),
  ]);
  const articles = getSearchIndexableBlogPosts(mergeCatalogueRecordsBySlug(blogPosts, databasePosts as unknown as BlogPost[]) as BlogPost[]);
  return (
    <ContentPageShell>
      <main className="min-h-screen bg-[#eaeded]">
        <header className="bg-[#131921] text-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#febd69]">GearGeekz directory</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Explore the site</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-gray-300">
              Find product information, category and brand pages, practical buying guides, research articles and focused topic collections.
            </p>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <nav aria-label="Main sections" className="mb-8 flex flex-wrap gap-x-5 gap-y-2 rounded-xl border border-gray-200 bg-white p-5">
            <Link className={linkClass} href="/blog">All articles</Link>
            <Link className={linkClass} href="/products">All products</Link>
            <Link className={linkClass} href="/guides">All buying guides</Link>
            <Link className={linkClass} href="/campaigns">All topic collections</Link>
            <Link className={linkClass} href="/categories">All categories</Link>
            <Link className={linkClass} href="/brands">All brands</Link>
          </nav>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <DirectorySection title={`Articles (${articles.length})`}>
              {articles.map((post) => <li key={post.slug}><Link className={linkClass} href={`/blog/${post.slug}`}>{post.title}</Link></li>)}
              <li><Link className={linkClass} href="/blog">Browse the article archive</Link></li>
            </DirectorySection>

            <DirectorySection title={`Buying guides (${buyingGuides.length})`}>
              {buyingGuides.map((guide) => <li key={guide.slug}><Link className={linkClass} href={`/guides/${guide.slug}`}>{guide.title}</Link></li>)}
              <li><Link className={linkClass} href="/guides">Browse all buying guides</Link></li>
            </DirectorySection>

            <DirectorySection title={`Products (${products.length})`}>
              {products.map((product) => <li key={product.slug}><Link className={linkClass} href={`/products/${product.slug}`}>{product.title}</Link></li>)}
            </DirectorySection>

            <DirectorySection title={`Categories (${categories.length})`}>
              {categories.map((category) => <li key={category.slug}><Link className={linkClass} href={`/categories/${category.slug}`}>{category.name}</Link></li>)}
              <li><Link className={linkClass} href="/categories">Browse all categories</Link></li>
            </DirectorySection>

            <DirectorySection title={`Brands (${brands.length})`}>
              {brands.map((brand) => <li key={brand.slug}><Link className={linkClass} href={`/brands/${brand.slug}`}>{brand.name}</Link></li>)}
              <li><Link className={linkClass} href="/brands">Browse all brands</Link></li>
            </DirectorySection>

            <DirectorySection title={`Topic collections (${campaignPages.length})`}>
              {campaignPages.map((campaign) => <li key={campaign.slug}><Link className={linkClass} href={`/campaigns/${campaign.slug}`}>{campaign.title}</Link></li>)}
              <li><Link className={linkClass} href="/campaigns">Browse all topic collections</Link></li>
            </DirectorySection>
          </div>
        </div>
      </main>
    </ContentPageShell>
  );
}
