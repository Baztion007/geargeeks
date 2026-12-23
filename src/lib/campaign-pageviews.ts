export type CampaignPageView = {
  pagePath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
};

function safeValue(value: string | null): string {
  return (value || '').trim().slice(0, 120);
}

export function buildCampaignPageView(pathname: string, search: string): CampaignPageView | null {
  if (!pathname.startsWith('/campaigns/') || pathname.length > 500 || pathname.includes('..')) return null;
  const slug = pathname.slice('/campaigns/'.length).split('/')[0];
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const params = new URLSearchParams(search);
  return {
    pagePath: `/campaigns/${slug}`,
    utmSource: safeValue(params.get('utm_source')),
    utmMedium: safeValue(params.get('utm_medium')),
    utmCampaign: safeValue(params.get('utm_campaign')),
    utmTerm: safeValue(params.get('utm_term')),
    utmContent: safeValue(params.get('utm_content')),
  };
}
