import type { Metadata } from 'next';
import { BlogPage } from '@/components/views/BlogPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export const metadata: Metadata = {
  title: 'Blog: Buying Guides & Gear Advice',
  description: 'Read practical articles and product comparisons covering travel gear, home office setups, headphones, and everyday technology.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    type: 'website',
    title: 'GearGeekz Blog',
    description: 'Practical articles and product comparisons for everyday gear.',
    url: `${SITE_URL}/blog`,
  },
};

export default function BlogIndexRoute() {
  return <ContentPageShell><BlogPage /></ContentPageShell>;
}
