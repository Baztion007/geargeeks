export type CampaignLinkInput = {
  slug: string;
  source: string;
  medium?: string;
  campaign: string;
  content?: string;
};

const SITE_ORIGIN = 'https://geargeekz.ridgepix.workers.dev';

function cleanTag(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
}

export function buildCampaignTrackingUrl(input: CampaignLinkInput): string {
  const slug = input.slug.trim().replace(/^\/+|\/+$/g, '');
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Choose a valid campaign landing page.');
  const source = cleanTag(input.source);
  const medium = cleanTag(input.medium || 'social');
  const campaign = cleanTag(input.campaign);
  const content = cleanTag(input.content || '');

  if (!source || !campaign) throw new Error('Source and campaign name are required.');

  const url = new URL(`/campaigns/${slug}`, SITE_ORIGIN);
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', campaign);
  if (content) url.searchParams.set('utm_content', content);
  return url.toString();
}
