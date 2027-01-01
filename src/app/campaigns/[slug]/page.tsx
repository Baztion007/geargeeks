import { SITE_URL } from '@/lib/site-config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { campaignPages, getCampaignPage } from '@/data/campaign-pages';
import { blogPosts } from '@/data/blog-posts';
import { buyingGuides } from '@/data/buying-guides';
import { categories } from '@/data/categories';
import { getCampaignIndexabilityReasons } from '@/lib/campaign-indexability';
import { createBreadcrumbStructuredData, serializeJsonLd } from '@/lib/structured-data';


type CampaignRouteProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return campaignPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: CampaignRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getCampaignPage(slug);
  if (!page) return { title: 'Campaign Not Found | GearGeekz' };

  const url = `${SITE_URL}/campaigns/${page.slug}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    robots: getCampaignIndexabilityReasons(page, blogPosts, buyingGuides, categories).length === 0 ? undefined : { index: false, follow: true },
    openGraph: {
      type: 'website',
      title: page.title,
      description: page.description,
      url,
      siteName: 'GearGeekz',
    },
    twitter: {
      card: 'summary',
      title: page.title,
      description: page.description,
    },
  };
}

export default async function CampaignLandingRoute({ params }: CampaignRouteProps) {
  const { slug } = await params;
  const page = getCampaignPage(slug);
  if (!page) notFound();

  const articles = page.resources.filter((resource) => resource.type === 'article');
  const guides = page.resources.filter((resource) => resource.type === 'buying-guide');
  const categories = page.resources.filter((resource) => resource.type === 'category');
  const breadcrumbs = createBreadcrumbStructuredData([
    { name: 'Home', item: SITE_URL },
    { name: 'Campaigns', item: `${SITE_URL}/campaigns` },
    { name: page.title, item: `${SITE_URL}/campaigns/${page.slug}` },
  ]);

  return (
    <ContentPageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} />
      <main className="min-h-screen bg-[#eaeded]">
        <section className="bg-[#131921] text-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
            <nav aria-label="Breadcrumb" className="mb-5 text-sm text-gray-300">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-2" aria-hidden="true">/</span>
              <Link href="/campaigns" className="hover:text-white">Campaigns</Link>
              <span className="mx-2" aria-hidden="true">/</span>
              <span aria-current="page">{page.title}</span>
            </nav>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#febd69]">GearGeekz topic collection</p>
            <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-gray-300">{page.intro}</p>
            <p className="mt-4 text-sm text-gray-400">{page.audience}</p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10 sm:py-12">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Start here</p>
              <h2 className="mt-1 text-2xl font-bold text-[#131921]">Helpful articles</h2>
            </div>
            <Link href="/blog" className="text-sm font-semibold text-[#1769aa] hover:underline">Browse all articles</Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {articles.map((resource) => (
              <article key={resource.href} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Article</p>
                <h3 className="mt-2 text-lg font-bold text-[#131921]">
                  <Link href={resource.href} className="hover:text-[#1769aa] hover:underline">{resource.title}</Link>
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{resource.description}</p>
                <Link href={resource.href} className="mt-4 inline-flex text-sm font-semibold text-[#1769aa] hover:underline">Read article <span aria-hidden="true" className="ml-1">→</span></Link>
              </article>
            ))}
          </div>
        </section>

        {guides.length > 0 && (
          <section className="border-y border-gray-200 bg-white">
            <div className="mx-auto max-w-6xl px-4 py-10">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Compare your options</p>
                  <h2 className="mt-1 text-2xl font-bold text-[#131921]">Buying guides</h2>
                </div>
                <Link href="/guides" className="text-sm font-semibold text-[#1769aa] hover:underline">All buying guides</Link>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {guides.map((resource) => (
                  <article key={resource.href} className="rounded-xl border border-gray-200 p-5">
                    <h3 className="text-lg font-bold text-[#131921]"><Link href={resource.href} className="hover:text-[#1769aa] hover:underline">{resource.title}</Link></h3>
                    <p className="mt-2 text-sm leading-6 text-gray-600">{resource.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {categories.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-10">
            <h2 className="text-xl font-bold text-[#131921]">Explore related categories</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {categories.map((resource) => (
                <Link key={resource.href} href={resource.href} className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-[#1769aa] hover:border-[#1769aa] hover:bg-blue-50">{resource.title}</Link>
              ))}
            </div>
          </section>
        )}

        <section className="mx-auto max-w-6xl px-4 pb-12">
          <div className="rounded-xl bg-[#232f3e] p-6 text-white sm:p-8">
            <h2 className="text-xl font-bold">Make a more informed gear choice</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-300">GearGeekz guides are based on research and published product information. Check current specifications, compatibility, retailer terms and return policies before purchasing. We do not claim hands-on testing where it has not taken place.</p>
            <Link href="/guides" className="mt-5 inline-flex rounded-lg bg-[#febd69] px-5 py-3 text-sm font-bold text-[#131921] hover:bg-[#f3a847]">Explore buying guides</Link>
          </div>
        </section>
      </main>
    </ContentPageShell>
  );
}
