import type { Merchant } from '@/lib/types';

export function trackAffiliateClick(merchant: Merchant, productId: string) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const payload = {
    merchant,
    productId,
    pagePath: window.location.pathname,
    utmSource: params.get('utm_source') || '',
    utmMedium: params.get('utm_medium') || '',
    utmCampaign: params.get('utm_campaign') || '',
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
