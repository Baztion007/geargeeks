import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { assetUrl } from "@/lib/utils";
import { generateOrganizationJsonLd, siteData } from "@/lib/affiliate";
import { CloudflareWebAnalytics } from "@/components/analytics/CloudflareWebAnalytics";
import { GoogleAnalytics4 } from "@/components/analytics/GoogleAnalytics4";
import { CampaignPageViewTracker } from "@/components/analytics/CampaignPageViewTracker";
import { SitePageViewTracker } from "@/components/analytics/SitePageViewTracker";
import { RSS_FEED_URL } from "@/lib/site-feeds";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#131921',
};

export const metadata: Metadata = {
  title: {
    default: "GearGeekz — Product Comparisons & Buying Guides",
    template: "%s | GearGeekz",
  },
  description:
    "Research-led product comparisons and practical buying guides for everyday gear across home, work, technology, fitness, and the outdoors.",
  keywords: [
    "product comparisons",
    "product research",
    "buying guides",
    "gear comparisons",
    "product features",
    "product pros and cons",
    "home essentials",
    "technology",
    "fitness gear",
    "outdoor gear",
    "GearGeekz",
  ],
  authors: [{ name: "GearGeekz", url: siteData.url }],
  creator: "GearGeekz",
  publisher: "GearGeekz",
  metadataBase: new URL(siteData.url),
  // Keep only the RSS alternate at the root layout. A root-level canonical is
  // inherited by child routes that do not explicitly override alternates,
  // incorrectly declaring the homepage as the canonical for those URLs.
  alternates: {
    types: {
      "application/rss+xml": RSS_FEED_URL,
    },
  },
  icons: {
    icon: assetUrl("/logo.svg"),
    apple: assetUrl("/apple-touch-icon.svg"),
  },
  openGraph: {
    title: "GearGeekz — Product Comparisons & Buying Guides",
    description:
      "Research-led product comparisons and practical buying guides for choosing useful gear with confidence.",
    siteName: "GearGeekz",
    type: "website",
    url: siteData.url,
    locale: "en_US",

  },
  twitter: {
    card: "summary",
    title: "GearGeekz — Product Comparisons & Buying Guides",
    description:
      "Research-led product comparisons and practical buying guides for choosing useful gear with confidence.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "Product Comparisons & Buying Guides",
  other: {
    "p:domain_verify": "11733d55a4cdca2ada4a311963804d1f",
  },
  verification: {
    google:
      process.env.GOOGLE_SITE_VERIFICATION ??
      "zGB3_dQ-hlnvCmEGZ-6yuV6vWt4MgwccP3_md6lmB3A",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#eaeded] text-foreground`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                generateOrganizationJsonLd(),
                {
                  '@type': 'WebSite',
                  name: siteData.name,
                  url: siteData.url,
                  description: siteData.description,
                },
              ],
            }),
          }}
        />
        {children}
        <CampaignPageViewTracker />
        <SitePageViewTracker />
        <CloudflareWebAnalytics />
        <GoogleAnalytics4 />
        <Toaster />
      </body>
    </html>
  );
}
