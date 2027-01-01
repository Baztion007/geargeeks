import type { BlogPost, BuyingGuide, Category } from '@/lib/types';
import type { CampaignPage } from '@/data/campaign-pages';

const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const words = (value: string): number => value.trim().split(/\s+/).filter(Boolean).length;

export function getCampaignIndexabilityReasons(
  page: CampaignPage,
  posts: BlogPost[],
  guides: BuyingGuide[],
  categories: Category[],
): string[] {
  const reasons: string[] = [];
  if (!SAFE_SLUG.test(clean(page.slug))) reasons.push('Campaign slug is missing or not canonical.');
  if (clean(page.title).length < 12) reasons.push('Campaign title is missing or too short.');
  if (clean(page.description).length < 40) reasons.push('Campaign description needs a useful topic summary.');
  if (words(clean(page.intro)) < 25) reasons.push('Campaign introduction needs at least 25 useful words.');
  if (words(clean(page.audience)) < 8) reasons.push('Campaign audience guidance is missing or too short.');
  if (!Array.isArray(page.resources) || page.resources.length < 3) reasons.push('Campaign needs at least three useful, resolvable resources.');
  const seen = new Set<string>();
  let validResources = 0;
  for (const resource of page.resources ?? []) {
    const href = clean(resource.href);
    if (!href.startsWith('/') || href.startsWith('//') || /[?#\\]/.test(href) || href.split('/').some((part) => part === '.' || part === '..')) {
      reasons.push('Campaign contains an unsafe or non-canonical resource URL.');
      continue;
    }
    if (seen.has(href)) {
      reasons.push('Campaign repeats a resource link: ' + href);
      continue;
    }
    seen.add(href);
    const parts = href.split('/').filter(Boolean);
    const resolvable = resource.type === 'article'
      ? parts.length === 2 && parts[0] === 'blog' && posts.some((post) => post.slug === parts[1])
      : resource.type === 'buying-guide'
        ? href === '/guides' || (parts.length === 2 && parts[0] === 'guides' && guides.some((guide) => guide.slug === parts[1]))
        : resource.type === 'category'
          ? parts.length === 2 && parts[0] === 'categories' && categories.some((category) => category.slug === parts[1])
          : false;
    if (!resolvable) reasons.push('Campaign resource does not resolve to a published article, guide or category: ' + href);
    else if (clean(resource.title).length >= 8 && clean(resource.description).length >= 20) validResources++;
  }
  if (validResources < 3) reasons.push('Campaign needs at least three resources with useful titles and descriptions.');
  return [...new Set(reasons)];
}

export function getSearchIndexableCampaigns(
  pages: CampaignPage[],
  posts: BlogPost[],
  guides: BuyingGuide[],
  categories: Category[],
): CampaignPage[] {
  return pages.filter((page) => getCampaignIndexabilityReasons(page, posts, guides, categories).length === 0);
}
