import type { Metadata } from 'next';
import { BlogPage } from '@/components/views/BlogPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export const metadata: Metadata = {
  title: 'GearGeekz Blog | Gear Reviews, Comparisons & Insights',
  description: 'Explore research-led gear reviews, product comparisons, practical advice, and insights from GearGeekz.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    type: 'website',
    title: 'GearGeekz Blog',
    description: 'Gear reviews, comparisons, and practical insights.',
    url: `${SITE_URL}/blog`,
  },
};

export default function BlogIndexRoute() {
  return <ContentPageShell><BlogPage /></ContentPageShell>;
}
