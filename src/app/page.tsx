import { SITE_URL } from '@/lib/site-config';
import type { Metadata } from 'next';
import HomeApp from '@/components/HomeApp';
import { HomeDiscoveryLinks } from '@/components/seo/HomeDiscoveryLinks';


export const metadata: Metadata = {
  title: 'GearGeekz — Product Comparisons & Buying Guides',
  description: 'Research-led product comparisons and practical buying guides for travel, home office, everyday audio and useful gear.',
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: 'website',
    title: 'GearGeekz — Product Comparisons & Buying Guides',
    description: 'Research-led product comparisons and practical buying guides for travel, home office, everyday audio and useful gear.',
    url: `${SITE_URL}/`,
  },
};

export default function Home() {
  return (
    <HomeApp>
      <HomeDiscoveryLinks />
    </HomeApp>
  );
}
