import type { Merchant } from '@/lib/types';
import { resolveCampaignAttribution, type CampaignAttribution } from '@/lib/campaign-attribution';
import { resolveTrackedPagePath } from '@/lib/site-pageviews';

export type AffiliateClickPlacement =
  | 'affiliate-link'
  | 'check-price'
  | 'latest-deal'
  | 'deal-of-week'
  | 'merchant-store'
  | 'guide-retailer';

export interface AffiliateClickAnalyticsParams {
  merchant: Merchant;
  productId: string;
  placement: AffiliateClickPlacement;
  pagePath: string;
  destinationUrl?: string;
  attribution?: CampaignAttribution;
}

/** Keep the GA4 event contract deterministic so it can be tested without a browser. */
export function buildAffiliateClickAnalyticsParams({
  merchant,
  productId,
  placement,
  pagePath,
  destinationUrl,
  attribution,
}: AffiliateClickAnalyticsParams): Record<string, string> {
  let destinationHost = '';
  if (destinationUrl) {
    try {
      destinationHost = new URL(destinationUrl).hostname;
    } catch {
      // Do not let a malformed optional destination suppress click measurement.
    }
  }

  return {
    merchant,
    product_id: productId,
    link_placement: placement,
    page_path: pagePath,
    link_url: destinationUrl || '',
    destination_host: destinationHost,
    utm_source: attribution?.utmSource || '',
    utm_medium: attribution?.utmMedium || '',
    utm_campaign: attribution?.utmCampaign || '',
    utm_term: attribution?.utmTerm || '',
    utm_content: attribution?.utmContent || '',
  };
}

function sendGa4AffiliateClick(params: Record<string, string>) {
  // Queue events even if a visitor clicks before the GA4 script finishes loading.
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer.push(args);
    };
  }
  window.gtag('event', 'affiliate_click', params);
}

export function resolveAffiliateClickProductId(productId: string, productTitle?: string): string {
  return productId.trim() || productTitle?.trim().slice(0, 160) || 'unknown';
}

export function trackAffiliateClick(
  merchant: Merchant,
  productId: string,
  placement: AffiliateClickPlacement = 'affiliate-link',
  destinationUrl?: string,
  productTitle?: string,
) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  let attribution = resolveCampaignAttribution(params, undefined, window.location.pathname);
  try {
    attribution = resolveCampaignAttribution(params, window.sessionStorage, window.location.pathname);
  } catch {
    // Browser storage may be unavailable; current-page UTM values still work.
  }

  const trackedProductId = resolveAffiliateClickProductId(productId, productTitle);
  const analyticsParams = buildAffiliateClickAnalyticsParams({
    merchant,
    productId: trackedProductId,
    placement,
    pagePath: resolveTrackedPagePath(window.location.pathname, window.location.hash) || window.location.pathname,
    destinationUrl,
    attribution,
  });
  try {
    sendGa4AffiliateClick(analyticsParams);
  } catch {
    // GA4 is optional; the first-party click record is still attempted below.
  }

  const payload = {
    eventId: crypto.randomUUID(),
    merchant,
    productId: trackedProductId,
    placement,
    pagePath: resolveTrackedPagePath(window.location.pathname, window.location.hash) || window.location.pathname,
    ...attribution,
  };
  try {
    void fetch('/api/affiliate/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: 'same-origin',
    }).catch(() => undefined);
  } catch {
    // A tracking failure must never block the affiliate destination.
  }
}
