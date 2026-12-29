'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

/**
 * GA4 is opt-in at build time. Initialize the queue before hydration so the
 * first page view and early affiliate clicks are not lost while gtag.js loads.
 */
export function GoogleAnalytics4() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const pathname = usePathname();
  const lastPageViewRef = useRef('');

  useEffect(() => {
    if (!measurementId || typeof window.gtag !== 'function') return;

    const pagePath = `${pathname}${window.location.search}`;
    const pageKey = `${pagePath}|${document.title}`;
    if (lastPageViewRef.current === pageKey) return;

    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: pagePath,
    });
    lastPageViewRef.current = pageKey;
  }, [measurementId, pathname]);

  if (!measurementId) return null;

  return (
    <>
      <Script id="google-analytics-4-init" strategy="beforeInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          window.gtag = function(){ window.dataLayer.push(arguments); };
          window.gtag('js', new Date());
          window.gtag('config', '${measurementId}', { send_page_view: false });
        `}
      </Script>
      <Script
        id="google-analytics-4-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
    </>
  );
}
