import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buyingGuides, getBuyingGuideBySlug } from '@/data/buying-guides';
import { BuyingGuidePage } from '@/components/views/BuyingGuidePage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export function generateStaticParams() {
  return buyingGuides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getBuyingGuideBySlug(slug);
  if (!guide) return { title: 'Guide Not Found', robots: { index: false, follow: false } };
  const title = guide.title.replace(/\s*\|\s*GearGeekz$/i, '');
  const description = guide.excerpt;
  const url = `${SITE_URL}/guides/${guide.slug}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images: guide.image ? [guide.image] : [] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function GuideRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getBuyingGuideBySlug(slug);
  if (!guide) notFound();
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.excerpt,
    image: guide.image ? [guide.image] : undefined,
    dateModified: guide.updatedAt,
    mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
    publisher: {
      '@type': 'Organization',
      name: 'GearGeekz',
      url: SITE_URL,
    },
  };
  const structuredDataJson = JSON.stringify(structuredData).replace(/</g, String.fromCharCode(92) + 'u003c');
  return (
    <ContentPageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson }} />
      <BuyingGuidePage guideSlug={slug} />
    </ContentPageShell>
  );
}
