export type CampaignResource = {
  title: string;
  description: string;
  href: string;
  type: 'article' | 'buying-guide' | 'category';
};

export type CampaignPage = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  audience: string;
  resources: CampaignResource[];
};

export const campaignPages: CampaignPage[] = [
  {
    slug: 'travel-tech',
    title: 'Travel Tech Checklist & Buying Guides',
    description: 'Plan a practical travel tech kit with research-led guides to portable power, charging adapters, audio, luggage and everyday travel essentials.',
    intro: 'Build a travel tech kit around the devices you already own, the destination you are visiting and the way you travel. Start with the essentials, check compatibility and airline rules, then compare only the accessories that solve a real need.',
    audience: 'For travellers preparing a carry-on, international trip, long flight or remote-work setup.',
    resources: [
      { title: 'Travel Tech Packing Checklist: What to Bring', description: 'A practical checklist covering chargers, portable power, audio, adapters and tracking essentials.', href: '/blog/ultimate-travel-tech-packing-list-2026', type: 'article' },
      { title: 'How to Choose a Travel Power Bank', description: 'Compare capacity, output, ports, weight and the airline guidance to check before flying.', href: '/blog/how-to-choose-a-travel-power-bank', type: 'article' },
      { title: 'Travel Adapter vs Voltage Converter', description: 'Understand the difference between plug shape compatibility and voltage conversion.', href: '/blog/travel-adapter-vs-voltage-converter', type: 'article' },
      { title: 'Carry-On Luggage Size Guide', description: 'Review dimensions and check the current cabin-bag rules for your airline and fare.', href: '/blog/carry-on-luggage-size-guide', type: 'article' },
      { title: 'Best Travel Gadgets: Practical Picks', description: 'Explore research-led options for portable charging, tracking and travel connectivity.', href: '/guides/best-travel-gadgets-2026', type: 'buying-guide' },
      { title: 'How to Choose a Travel Backpack', description: 'Compare capacity, access, fit and organisation for different kinds of trips.', href: '/guides/how-to-choose-travel-backpack', type: 'buying-guide' },
    ],
  },
  {
    slug: 'home-office',
    title: 'Home Office Setup Ideas & Buying Guides',
    description: 'Create a more workable home office with practical guidance on desks, chairs, screens, lighting and useful workspace accessories.',
    intro: 'A useful home office starts with the room, equipment and tasks you have—not a long shopping list. Use these guides to plan your layout, identify what needs improving and compare accessories that fit your workspace.',
    audience: 'For remote workers, students and anyone improving a compact or everyday home workspace.',
    resources: [
      { title: 'A Practical Home Office Setup Guide', description: 'Work through desk planning, chair adjustability, screen position, lighting and organisation.', href: '/blog/how-to-build-perfect-home-office', type: 'article' },
      { title: 'Small Home Office Desk Setup Ideas', description: 'Make better use of limited desk space with a practical, needs-first approach.', href: '/blog/small-home-office-desk-setup', type: 'article' },
      { title: 'Browse Home & Office Gear', description: 'Explore products and comparisons across the Home & Office category.', href: '/categories/home-office', type: 'category' },
      { title: 'Browse All Buying Guides', description: 'See the full GearGeekz collection of research-led product guides.', href: '/guides', type: 'buying-guide' },
    ],
  },
  {
    slug: 'everyday-audio',
    title: 'Headphones & Everyday Audio Buying Guides',
    description: 'Compare wireless earbuds and headphones by fit, portability, noise control, battery estimates, calls and device compatibility.',
    intro: 'The right audio format depends on how you listen, where you use it and which features matter in your routine. Compare the trade-offs first, then verify the exact model specifications and return policy before buying.',
    audience: 'For commuters, travellers, remote workers and everyday listeners comparing earbuds and headphones.',
    resources: [
      { title: 'Wireless Earbuds vs Over-Ear Headphones', description: 'Compare fit, portability, noise cancellation, battery reporting, codecs and calls.', href: '/blog/wireless-earbuds-vs-headphones', type: 'article' },
      { title: 'Wireless Headphones Buying Checklist', description: 'A model-neutral checklist for comparing features, compatibility and ownership details.', href: '/blog/wireless-headphones-buying-checklist', type: 'article' },
      { title: 'Noise-Cancelling Headphones: What to Compare', description: 'Review comfort, ANC, battery estimates, connectivity and published specifications.', href: '/guides/best-noise-cancelling-headphones', type: 'buying-guide' },
      { title: 'Sony vs Bose: Which Headphones Are Better?', description: 'Compare product families by the features and trade-offs that matter to your use.', href: '/guides/sony-vs-bose-headphones', type: 'buying-guide' },
      { title: 'Browse Electronics', description: 'Explore related products and comparisons in the Electronics category.', href: '/categories/electronics', type: 'category' },
    ],
  },
];

export function getCampaignPage(slug: string): CampaignPage | undefined {
  return campaignPages.find((page) => page.slug === slug);
}
