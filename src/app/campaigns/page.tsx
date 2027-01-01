import { SITE_URL } from '@/lib/site-config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPageShell } from '@/components/layout/ContentPageShell';
import { campaignPages } from '@/data/campaign-pages';
import { blogPosts } from '@/data/blog-posts';
import { buyingGuides } from '@/data/buying-guides';
import { categories } from '@/data/categories';
import { getSearchIndexableCampaigns } from '@/lib/campaign-indexability';


export const metadata: Metadata = {
  title: 'Topic Collections & Campaign Guides | GearGeekz',
  description: 'Explore focused GearGeekz collections for travel tech, home office setups and everyday audio, with practical articles and buying guides.',
  alternates: { canonical: `${SITE_URL}/campaigns` },
  openGraph: {
    type: 'website',
    title: 'Topic Collections | GearGeekz',
    description: 'Focused collections of practical articles and research-led buying guides.',
    url: `${SITE_URL}/campaigns`,
    siteName: 'GearGeekz',
  },
};

export default function CampaignsIndexRoute() {
  const visibleCampaigns = getSearchIndexableCampaigns(campaignPages, blogPosts, buyingGuides, categories);
  return (
    <ContentPageShell>
      <main className="min-h-screen bg-[#eaeded]">
        <section className="bg-[#131921] text-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#febd69]">Explore GearGeekz</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Topic collections</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-gray-300">Start with a topic and find practical articles, product comparisons and research-led buying guides in one place.</p>
          </div>
        </section>
        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-10 md:grid-cols-3">
          {visibleCampaigns.map((page) => (
            <article key={page.slug} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#131921]"><Link href={`/campaigns/${page.slug}`} className="hover:text-[#1769aa] hover:underline">{page.title}</Link></h2>
              <p className="mt-3 text-sm leading-6 text-gray-600">{page.description}</p>
              <Link href={`/campaigns/${page.slug}`} className="mt-5 inline-flex text-sm font-semibold text-[#1769aa] hover:underline">Explore collection <span aria-hidden="true" className="ml-1">→</span></Link>
            </article>
          ))}
        </section>
      </main>
    </ContentPageShell>
  );
}
