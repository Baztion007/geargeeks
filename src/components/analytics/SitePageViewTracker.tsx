'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { buildSitePageView } from '@/lib/site-pageviews';

export function SitePageViewTracker() {
  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    const track = () => {
      const signature = window.location.pathname + window.location.hash + window.location.search;
      if (lastTracked.current === signature) return;
      const hashPath = window.location.hash.replace(/^#\/?/, '');
      const pagePath = hashPath ? '/' + hashPath : window.location.pathname;
      const event = buildSitePageView(pagePath, window.location.search, document.referrer, window.location.origin);
      if (!event) return;
      lastTracked.current = signature;
      void fetch('/api/analytics/pageview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...event, pagePath: event.pagePath, search: window.location.search, referrer: document.referrer, eventId: crypto.randomUUID() }),
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => undefined);
    };
    track();
    window.addEventListener('hashchange', track);
    window.addEventListener('popstate', track);
    return () => {
      window.removeEventListener('hashchange', track);
      window.removeEventListener('popstate', track);
    };
  }, [pathname]);

  return null;
}