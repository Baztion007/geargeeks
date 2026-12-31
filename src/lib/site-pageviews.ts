import { normalizeAnalyticsPagePath, normalizeAnalyticsTag } from './analytics-events';

export interface SitePageView {
  pagePath: string;
  referrerHost: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
}

/** Resolve crawlable and legacy hash-router locations to a stable, privacy-safe path. */
export function resolveTrackedPagePath(pathname: string, hash: string): string | null {
  const route = hash.replace(/^#\/?/, '');
  if (!route) return normalizeAnalyticsPagePath(pathname);
  const hashPath = '/' + route;
  return normalizeAnalyticsPagePath(hashPath.startsWith('/search/') ? '/search' : hashPath);
}

/** Build a privacy-minimal page-view event: no IP, cookie, user ID, full referrer URL or search text. */
export function buildSitePageView(pagePath: unknown, search: string, referrer: string, siteOrigin: string): SitePageView | null {
  if (typeof pagePath !== 'string') return null;
  const canonicalPath = pagePath.startsWith('/search/') ? '/search' : pagePath;
  const safePath = normalizeAnalyticsPagePath(canonicalPath);
  if (!safePath || safePath === '/admin' || safePath.startsWith('/admin-') || safePath.startsWith('/api/')) return null;

  const params = new URLSearchParams(search);
  let referrerHost = '';
  if (referrer) {
    try {
      const source = new URL(referrer);
      const ownHost = new URL(siteOrigin).hostname;
      if (source.protocol === 'https:' || source.protocol === 'http:') {
        if (source.hostname !== ownHost) referrerHost = source.hostname.toLowerCase().slice(0, 253);
      }
    } catch { /* Invalid or non-web referrers are discarded. */ }
  }

  return {
    pagePath: safePath,
    referrerHost,
    utmSource: normalizeAnalyticsTag(params.get('utm_source')),
    utmMedium: normalizeAnalyticsTag(params.get('utm_medium')),
    utmCampaign: normalizeAnalyticsTag(params.get('utm_campaign')),
    utmTerm: normalizeAnalyticsTag(params.get('utm_term')),
    utmContent: normalizeAnalyticsTag(params.get('utm_content')),
  };
}
