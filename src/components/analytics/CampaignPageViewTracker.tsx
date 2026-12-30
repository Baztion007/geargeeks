'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { buildCampaignPageView } from '@/lib/campaign-pageviews';

export function CampaignPageViewTracker() {
  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname?.startsWith('/campaigns/')) { lastTracked.current = null; return; }
    const search = window.location.search;
    const signature = pathname + search;
    if (lastTracked.current === signature) return;
    lastTracked.current = signature;
    const event = buildCampaignPageView(pathname, search);
    if (!event) return;

    void fetch('/api/campaign/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...event, eventId: crypto.randomUUID() }),
      keepalive: true,
      credentials: 'same-origin',
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
