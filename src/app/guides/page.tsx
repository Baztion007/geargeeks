import type { Metadata } from 'next';
import { GuidesPage } from '@/components/views/GuidesPage';
import { ContentPageShell } from '@/components/layout/ContentPageShell';

const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export const metadata: Metadata = {
  title: { absolute: 'Buying Guides | GearGeekz' },
  description: 'Browse practical, research-led buying guides and product comparisons to help choose the right gear.',
  alternates: { canonical: `${SITE_URL}/guides` },
  openGraph: {
    type: 'website',
    title: 'Buying Guides | GearGeekz',
    description: 'Research-led buying guides and product comparisons.',
    url: `${SITE_URL}/guides`,
  },
};

export default function GuidesIndexRoute() {
  return <ContentPageShell><GuidesPage /></ContentPageShell>;
}
