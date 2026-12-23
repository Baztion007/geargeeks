'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { buildCampaignPageView } from '@/lib/campaign-pageviews';

export function CampaignPageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname?.startsWith('/campaigns/')) return;
    const event = buildCampaignPageView(pathname, window.location.search);
    if (!event) return;

    void fetch('/api/campaign/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
      credentials: 'same-origin',
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
