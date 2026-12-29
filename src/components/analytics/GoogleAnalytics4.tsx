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
 * GA4 is opt-in at build time. The first page view is sent only after the
 * gtag.js script is ready; subsequent App Router navigations are sent once.
 */
export function GoogleAnalytics4() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const initializedRef = useRef(false);
  const lastPageViewRef = useRef('');

  pathnameRef.current = pathname;

  const sendPageView = () => {
    if (!measurementId || !initializedRef.current || typeof window.gtag !== 'function') return;
    const pagePath = `${pathnameRef.current}${window.location.search}`;
    const pageKey = `${pagePath}|${document.title}`;
    if (lastPageViewRef.current === pageKey) return;

    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: pagePath,
    });
    lastPageViewRef.current = pageKey;
  };

  const initializeAnalytics = () => {
    if (!measurementId) return;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = (...args: unknown[]) => {
        window.dataLayer.push(args);
      };
    }
    if (!initializedRef.current) {
      window.gtag('js', new Date());
      window.gtag('config', measurementId, { send_page_view: false });
      initializedRef.current = true;
    }
    sendPageView();
  };

  useEffect(() => {
    sendPageView();
    // pathname changes are the App Router's client-side navigation boundary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measurementId, pathname]);

  if (!measurementId) return null;

  return (
    <Script
      id="google-analytics-4-src"
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
      strategy="afterInteractive"
      onReady={initializeAnalytics}
    />
  );
}
