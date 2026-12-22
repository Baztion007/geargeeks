import { Category } from '@/lib/types';
import { assetUrl } from '@/lib/utils';

export const categories: Category[] = [
  {
    id: '1',
    slug: 'travel-gear',
    name: 'Travel Gear',
    description: 'Explore luggage, backpacks, packing organisers, and travel accessories, with practical guidance for choosing gear that fits your trip.',
    image: assetUrl('/images/travel-gear-category.png'),
    productCount: 5,
    featured: true,
  },
  {
    id: '2',
    slug: 'travel-gadgets',
    name: 'Travel Gadgets',
    description: 'Compare portable chargers, travel adapters, trackers, and useful technology accessories for trips at home and abroad.',
    image: assetUrl('/images/travel-gadgets-category.png'),
    productCount: 5,
    featured: true,
  },
  {
    id: '3',
    slug: 'electronics',
    name: 'Electronics',
    description: 'Browse practical information on earbuds, headphones, storage drives, keyboards, and everyday electronic accessories.',
    image: assetUrl('/images/category-electronics.jpg'),
    productCount: 4,
    featured: true,
  },
  {
    id: '4',
    slug: 'home-office',
    name: 'Home & Office',
    description: 'Explore desks, office chairs, monitor arms, lighting, and workspace accessories for different rooms and working routines.',
    image: assetUrl('/images/category-home-office.jpg'),
    productCount: 3,
    featured: true,
  },
  {
    id: '5',
    slug: 'fitness',
    name: 'Fitness',
    description: 'Compare fitness trackers, massage devices, adjustable weights, and optional accessories for exercise and everyday routines.',
    image: assetUrl('/images/category-fitness.jpg'),
    productCount: 3,
    featured: true,
  },
  {
    id: '6',
    slug: 'outdoor',
    name: 'Outdoor & Camping',
    description: 'Find information about camp stoves, water filters, outdoor equipment, and practical accessories for time outside.',
    image: assetUrl('/images/category-outdoor.jpg'),
    productCount: 2,
    featured: true,
  },
  {
    id: '7',
    slug: 'audio',
    name: 'Audio Equipment',
    description: 'Compare speakers, headphones, microphones, and audio equipment by features, fit, connectivity, and intended use.',
    image: assetUrl('/images/category-audio.jpg'),
    productCount: 2,
    featured: true,
  },
  {
    id: '8',
    slug: 'luggage',
    name: 'Luggage',
    description: 'Explore carry-on bags, checked luggage, garment bags, and travel sets, with sizing and feature considerations.',
    image: assetUrl('/images/category-luggage.jpg'),
    productCount: 1,
    featured: true,
  },
];

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

export function getFeaturedCategories(): Category[] {
  return categories.filter((c) => c.featured);
}
