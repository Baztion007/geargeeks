import { describe, expect, test } from 'bun:test';
import { getCampaignIndexabilityReasons, getSearchIndexableCampaigns } from './campaign-indexability';
import type { CampaignPage } from '@/data/campaign-pages';
import type { BlogPost, BuyingGuide, Category } from '@/lib/types';

const posts = ['one', 'two', 'three'].map((slug) => ({ slug } as BlogPost));
const guides = [{ slug: 'guide' } as BuyingGuide];
const categories = [{ slug: 'travel' } as Category];
const campaign: CampaignPage = {
  slug: 'travel-tools',
  title: 'Travel Tools and Practical Buying Advice',
  description: 'A practical collection of travel articles and guides for choosing useful gear before a trip.',
  intro: 'Build a travel kit around the devices you already own, the destination you are visiting and the way you travel. Start with the essentials, check compatibility and airline rules, then compare accessories that solve a real need.',
  audience: 'For travellers preparing a carry-on, international trip, long flight or remote-work setup.',
  resources: [
    { title: 'Article one', description: 'A practical article about travel equipment and compatibility.', href: '/blog/one', type: 'article' },
    { title: 'Article two', description: 'A practical article about travel equipment and compatibility.', href: '/blog/two', type: 'article' },
    { title: 'Article three', description: 'A practical article about travel equipment and compatibility.', href: '/blog/three', type: 'article' },
  ],
};
describe('campaign search indexability', () => {
  test('allows substantive campaigns with at least three resolvable editorial resources', () => {
    expect(getCampaignIndexabilityReasons(campaign, posts, guides, categories)).toEqual([]);
    expect(getSearchIndexableCampaigns([campaign], posts, guides, categories)).toHaveLength(1);
  });
  test('excludes thin campaigns and campaigns with broken resource links', () => {
    const broken = { ...campaign, intro: 'Too short.', resources: campaign.resources.map((resource, index) => index === 0 ? { ...resource, href: '/blog/missing' } : resource) };
    const reasons = getCampaignIndexabilityReasons(broken, posts, guides, categories);
    expect(reasons.some((reason) => reason.includes('introduction'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('does not resolve'))).toBe(true);
    expect(getSearchIndexableCampaigns([broken], posts, guides, categories)).toHaveLength(0);
  });
  test('rejects duplicate and unsafe internal resource paths', () => {
    const duplicate = { ...campaign, resources: [...campaign.resources, campaign.resources[0]] };
    expect(getCampaignIndexabilityReasons(duplicate, posts, guides, categories).some((reason) => reason.includes('repeats'))).toBe(true);
    const unsafe = { ...campaign, resources: campaign.resources.map((resource, index) => index === 0 ? { ...resource, href: '//evil.example/path' } : resource) };
    expect(getCampaignIndexabilityReasons(unsafe, posts, guides, categories).some((reason) => reason.includes('unsafe'))).toBe(true);
  });
});
