import type { Product } from '@/lib/types';
import { enrichKnownProduct } from './product-enrichments';

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'fixture-id',
    slug: 'fixture-product',
    title: 'Fixture Product',
    image: '',
    gallery: [],
    excerpt: '',
    category: 'Electronics',
    categorySlug: 'electronics',
    subcategory: '',
    brand: 'Fixture',
    brandSlug: 'fixture',
    features: {},
    pros: [],
    cons: [],
    rating: 4.5,
    ratingBreakdown: { overall: 4.5, performance: 4.5, easeOfUse: 4.5, value: 4.5, buildQuality: 4.5, features: 4.5 },
    asin: '',
    merchant: 'amazon',
    tags: [],
    updatedAt: '2026-12-01',
    publishedAt: '2026-01-01',
    authorSlug: 'alex-rivera',
    reviewStatus: 'verified',
    bestFor: [],
    summary: '',
    fullReview: '',
    whoIsItFor: '',
    whoShouldSkip: '',
    specifications: {},
    relatedProducts: [],
    ...overrides,
  };
}

const anker = enrichKnownProduct(product({
  slug: 'anker-737-power-bank',
  title: 'Anker 737 Power Bank (legacy database title)',
  image: '/images/anker-737-power-bank.jpg',
  gallery: ['/images/anker-737-power-bank.jpg', 'https://old.example/anker.jpg'],
}));
const canonicalAnkerImage = 'https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1695H11_TD01_V1_3840x.png?v=1796798005';
if (anker.image !== canonicalAnkerImage) throw new Error('Anker 737 should always use the canonical A1695 product image.');
if (anker.gallery.length !== 1 || anker.gallery[0] !== canonicalAnkerImage) throw new Error('Anker 737 gallery should not retain stale database images.');
if (anker.title !== 'Anker 737 Power Bank (legacy database title)') throw new Error('Anker media normalization should preserve the database title.');

const breville = enrichKnownProduct(product({
  slug: 'breville-barista-express',
  asin: 'B00CH9QWOU',
  title: 'Imported product record',
}));
if (!breville.title.includes('Breville the Barista Express')) throw new Error('Known ASIN should receive the researched Breville title.');
if (!breville.image.startsWith('https://assets.breville.com/')) throw new Error('Known Breville record should receive its manufacturer image.');
if (breville.specifications.Model !== 'BES870XL' || !breville.fullReview.includes('specification-based overview')) {
  throw new Error('Known Breville record should receive model-specific research content.');
}
if (breville.rating !== 0 || breville.ratingBreakdown.overall !== 0) throw new Error('Enrichment must not invent product ratings.');
if (breville.id !== 'fixture-id' || breville.asin !== 'B00CH9QWOU') throw new Error('Enrichment must preserve database identity and ASIN.');

const tripped = enrichKnownProduct(product({
  slug: 'tripped-travel-gear-large-compression-packing-cubes-7-piece-set-for-travel',
  title: 'Tripped Travel Gear Large Compression Packing Cubes 7-Piece Set',
}));
if (!tripped.image.startsWith('https://m.media-amazon.com/images/')) throw new Error('Tripped packing cubes should receive the known product image fallback.');
if (tripped.gallery.length !== 1 || tripped.gallery[0] !== tripped.image) throw new Error('Tripped image fallback should also populate an empty gallery.');
if (tripped.title !== 'Tripped Travel Gear Large Compression Packing Cubes 7-Piece Set') throw new Error('Tripped enrichment should preserve product title.');

const trippedWithMedia = enrichKnownProduct(product({
  slug: 'tripped-travel-gear-large-compression-packing-cubes-7-piece-set-for-travel',
  image: '/images/tripped-verified.jpg',
  gallery: ['/images/tripped-verified.jpg'],
}));
if (trippedWithMedia.image !== '/images/tripped-verified.jpg') throw new Error('Verified existing Tripped media should not be overwritten.');
console.log('Product enrichment tests passed.');
