import type { Merchant } from '@/lib/types';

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
  const campaignValue = (key: string) => (params.get(key) || '').slice(0, 120);
  const payload = {
    merchant,
    productId,
    placement,
    pagePath: window.location.pathname,
    utmSource: campaignValue('utm_source'),
    utmMedium: campaignValue('utm_medium'),
    utmCampaign: campaignValue('utm_campaign'),
    utmTerm: campaignValue('utm_term'),
    utmContent: campaignValue('utm_content'),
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
