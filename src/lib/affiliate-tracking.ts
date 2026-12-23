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
  const attribution = resolveCampaignAttribution(
    new URLSearchParams(window.location.search),
    window.sessionStorage,
  );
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
