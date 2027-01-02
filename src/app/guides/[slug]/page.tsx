import { SITE_URL } from '@/lib/site-config';
import { products } from '@/data/products';
import { getSearchIndexableGuides, getSearchIndexableProducts } from '@/lib/search-indexability';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buyingGuides, getBuyingGuideBySlug } from '@/data/buying-guides';
import { BuyingGuidePage } from '@/components/views/BuyingGuidePage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { createArticleStructuredData, createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';
import { createSeoDescription, createSeoTitle } from '@/lib/seo-metadata';


export function generateStaticParams() {
  return buyingGuides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getBuyingGuideBySlug(slug);
  if (!guide) return { title: 'Guide Not Found', robots: { index: false, follow: false } };
  const title = createSeoTitle(guide.title);
  const description = createSeoDescription(guide.excerpt);
  const url = `${SITE_URL}/guides/${guide.slug}`;
  return {
    title, description, alternates: { canonical: url },
    robots: getSearchIndexableGuides([guide], getSearchIndexableProducts(products)).length ? undefined : { index: false, follow: true },
    openGraph: { type: 'article', title, description, url, images: guide.image ? [guide.image] : [] },
    twitter: { card: 'summary_large_image', title, description, images: guide.image ? [guide.image] : [] },
  };
}

export default async function GuideRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getBuyingGuideBySlug(slug);
  if (!guide) notFound();
  const article = createArticleStructuredData({
    headline: guide.title,
    description: guide.excerpt,
    url: `${SITE_URL}/guides/${guide.slug}`,
    image: guide.image,
    dateModified: guide.updatedAt,
  });
  const breadcrumbs = createBreadcrumbStructuredData([{ name: 'Home', item: SITE_URL }, { name: 'Buying Guides', item: `${SITE_URL}/guides` }, { name: guide.title, item: `${SITE_URL}/guides/${guide.slug}` }]);
  return (
    <ContentPageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(article) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} />
      <BuyingGuidePage guideSlug={slug} />
    </ContentPageShell>
  );
}
