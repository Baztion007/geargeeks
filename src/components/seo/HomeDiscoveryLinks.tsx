import Link from 'next/link';
import { blogPosts } from '@/data/blog-posts';
import { buyingGuides } from '@/data/buying-guides';
import { campaignPages } from '@/data/campaign-pages';
import { categories } from '@/data/categories';

const priorityPostSlugs = [
  'ultimate-travel-tech-packing-list-2026',
  'how-to-choose-a-travel-power-bank',
  'travel-adapter-vs-voltage-converter',
  'carry-on-luggage-size-guide',
  'small-home-office-desk-setup',
  'wireless-earbuds-vs-headphones',
  'wireless-headphones-buying-checklist',
];

const priorityGuideSlugs = [
  'best-travel-gadgets-2026',
  'how-to-choose-travel-backpack',
  'best-carry-on-luggage',
  'best-noise-cancelling-headphones',
  'sony-vs-bose-headphones',
];

const linkClass = 'text-sm font-medium text-sky-700 hover:text-sky-900 hover:underline dark:text-sky-300 dark:hover:text-white';

export function HomeDiscoveryLinks() {
  const posts = priorityPostSlugs.map((slug) => blogPosts.find((post) => post.slug === slug)).filter((post): post is (typeof blogPosts)[number] => Boolean(post));
  const guides = priorityGuideSlugs.map((slug) => buyingGuides.find((guide) => guide.slug === slug)).filter((guide): guide is (typeof buyingGuides)[number] => Boolean(guide));

  return (
    <section aria-labelledby="explore-library-heading" className="border-t border-gray-200 bg-white py-10 dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-400">GearGeekz research library</p>
          <h2 id="explore-library-heading" className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">Explore practical guides, comparisons and gear topics</h2>
          <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">Browse our research-led articles and topic collections for travel, home office and everyday audio. Each guide explains what to compare and what to verify before choosing a product.</p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Latest buying articles</h3>
            <ul className="space-y-2">
              {posts.map((post) => <li key={post.slug}><Link className={linkClass} href={`/blog/${post.slug}`}>{post.title}</Link></li>)}
              <li><Link className={linkClass} href="/blog">Browse all articles</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Buying guides</h3>
            <ul className="space-y-2">
              {guides.map((guide) => <li key={guide.slug}><Link className={linkClass} href={`/guides/${guide.slug}`}>{guide.title}</Link></li>)}
              <li><Link className={linkClass} href="/guides">Browse all guides</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Browse categories</h3>
            <ul className="space-y-2">
              {categories.map((category) => <li key={category.slug}><Link className={linkClass} href={`/categories/${category.slug}`}>{category.name}</Link></li>)}
              <li><Link className={linkClass} href="/products">Browse all products</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Topic collections</h3>
            <ul className="space-y-2">
              {campaignPages.map((campaign) => <li key={campaign.slug}><Link className={linkClass} href={`/campaigns/${campaign.slug}`}>{campaign.title}</Link></li>)}
              <li><Link className={linkClass} href="/campaigns">Browse all topic collections</Link></li>
              <li><Link className={linkClass} href="/site-map">Explore the full site directory</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
