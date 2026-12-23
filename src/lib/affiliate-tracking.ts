import type { Merchant } from '@/lib/types';
import { resolveCampaignAttribution } from '@/lib/campaign-attribution';

export type AffiliateClickPlacement =
  | 'affiliate-link'
  | 'check-price'
  | 'latest-deal'
  | 'deal-of-week'
  | 'merchant-store'
  | 'guide-retailer';

export function trackAffiliateClick(
  merchant: Merchant,
  productId: string,
  placement: AffiliateClickPlacement = 'affiliate-link',
) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  let attribution = resolveCampaignAttribution(params);
  try {
    attribution = resolveCampaignAttribution(params, window.sessionStorage);
  } catch {
    // Browser storage may be unavailable; current-page UTM values still work.
  }
  const payload = {
    merchant,
    productId,
    placement,
    pagePath: window.location.pathname,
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
