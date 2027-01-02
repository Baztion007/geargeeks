export type CampaignPageView = {
  pagePath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
};
function safeValue(value: string | null): string {
  return (value || '').normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120);
}
export function buildCampaignPageView(pathname: string, search: string): CampaignPageView | null {
  if (pathname.length > 500 || !/^\/campaigns\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pathname)) return null;
  const params = new URLSearchParams(search);
  return {
    pagePath: pathname,
    utmSource: safeValue(params.get('utm_source')),
    utmMedium: safeValue(params.get('utm_medium')),
    utmCampaign: safeValue(params.get('utm_campaign')),
    utmTerm: safeValue(params.get('utm_term')),
    utmContent: safeValue(params.get('utm_content')),
  };
}
