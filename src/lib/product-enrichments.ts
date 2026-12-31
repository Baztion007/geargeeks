import type { Product } from '@/lib/types';

// Source-backed catalogue enrichment for products that entered the database
// with incomplete imported fields. Keep this narrow and keyed to the exact ASIN.
const BARISTA_EXPRESS_IMAGE =
  'https://assets.breville.com/cdn-cgi/image/width%3D333%2Cformat%3Dauto%2Cquality%3D75/Dynamic_Bundle/US/BES870XL_Transparent_1300x1300.png?pdp=';

const BARISTA_EXPRESS_ENRICHMENT: Partial<Product> = {
  title: 'Breville the Barista Express Espresso Machine (BES870XL)',
  image: BARISTA_EXPRESS_IMAGE,
  gallery: [BARISTA_EXPRESS_IMAGE],
  excerpt:
    'A semi-automatic espresso machine with an integrated precision conical burr grinder, dose control, PID temperature management and a manual steam wand for milk texturing.',
  brand: 'Breville',
  brandSlug: 'breville',
  subcategory: 'Semi-Automatic Espresso Machines',
  features: {
    'Machine type': 'Semi-automatic espresso machine',
    'Grinder': 'Integrated precision conical burr grinder',
    'Grind settings': '16 settings',
    'Portafilter': '54 mm stainless steel',
    'Extraction': 'Low-pressure pre-infusion followed by 9-bar extraction',
    'Heating system': 'Thermocoil with PID temperature control',
    'Milk texturing': 'Manual steam wand',
    'Bean hopper': '0.5 lb capacity',
    'Water tank': '67 oz capacity',
    'Power': '1600 W',
    'Voltage': '110–120 V (US model)',
    'Dimensions': '15.9 × 13.1 × 12.4 in (W × D × H)',
    'Weight': '22.09 lb',
  },
  specifications: {
    'Brand': 'Breville',
    'Model': 'BES870XL',
    'Product type': 'Semi-automatic espresso machine',
    'Finish': 'Brushed stainless steel',
    'Grinder': 'Integrated precision conical burr grinder, 16 settings',
    'Portafilter': '54 mm stainless steel',
    'Heating system': 'Thermocoil with PID temperature control',
    'Pump': '15-bar Italian pump; designed for 9-bar espresso extraction',
    'Bean hopper capacity': '0.5 lb',
    'Water tank capacity': '67 oz',
    'Power': '1600 W',
    'Voltage': '110–120 V (US model)',
    'Dimensions (W × D × H)': '15.9 × 13.1 × 12.4 in',
    'Weight': '22.09 lb',
    'Warranty': '1-year limited warranty (confirm current regional terms)',
  },
  pros: [
    'Combines grinding, dosing and espresso extraction in one machine.',
    'Integrated conical burr grinder offers 16 grind settings.',
    'PID-controlled Thermocoil heating system is designed for temperature management.',
    'Manual steam wand gives users control over milk texturing.',
    'Includes a 54 mm stainless-steel portafilter and a range of barista accessories.',
  ],
  cons: [
    'Manual grinding, dosing, tamping and milk texturing involve a learning curve.',
    'The machine requires regular cleaning and descaling.',
    'Its 110–120 V US model is not suitable for direct use on 220–240 V mains without an appropriate voltage solution; check the exact regional model before purchase.',
    'The integrated grinder and espresso machine make it a larger, heavier appliance than a compact pod machine.',
  ],
  bestFor: [
    'Home espresso enthusiasts who want an integrated grinder',
    'People who prefer manual control over grinding and milk texturing',
    'Users who want a traditional portafilter workflow at home',
  ],
  summary:
    'The Breville Barista Express BES870XL combines an espresso machine and a conical burr grinder in one brushed-stainless-steel unit. Its feature set centres on grind-size adjustment, dose control, PID temperature management, pre-infusion and manual milk texturing. It is best compared with other semi-automatic machines by grinder workflow, control, footprint, maintenance and electrical compatibility.',
  fullReview: `The Breville Barista Express BES870XL is a semi-automatic espresso machine with an integrated precision conical burr grinder. It is designed to take users from whole beans to espresso without requiring a separate grinder. The grinder has 16 settings and dose control, while the 54 mm stainless-steel portafilter supports single- and double-shot filter baskets.

Breville describes a low-pressure pre-infusion stage followed by a 9-bar extraction, delivered by a 15-bar Italian pump. Its Thermocoil heating system uses PID temperature control. These are manufacturer-stated design features, not a guarantee that every shot will taste the same: results also depend on beans, grind setting, dose, tamping, water and technique.

Milk is textured manually with the side-mounted steam wand. This gives the user control over the process, but it also means learning to position the wand and manage milk temperature. The machine is not a one-touch automatic milk-drink maker.

The US BES870XL specification lists a 0.5 lb bean hopper, 67 oz water tank, 1600 W power draw, 110–120 V electrical input, dimensions of 15.9 × 13.1 × 12.4 inches and a weight of 22.09 lb. Check the exact listing and regional model before buying, especially outside North America where mains voltage differs.

The Barista Express is worth comparing if you want an integrated grinder and hands-on control in one appliance. It may be less suitable if you prioritise minimal preparation, automatic milk drinks, a very small footprint or a low-maintenance workflow. This page is a specification-based overview; GearGeekz has not physically tested this machine.`,
  whoIsItFor:
    'Home users interested in learning a hands-on espresso workflow and who want a grinder integrated into the machine. It particularly suits buyers who are comfortable adjusting grind, dose and milk texturing themselves.',
  whoShouldSkip:
    'Consider another type of machine if you want one-touch automatic drinks, automatic milk frothing, a very compact appliance or a simpler pod-based routine. Buyers outside the US should verify the exact voltage and regional model.',
  tags: [
    'Breville',
    'Barista Express',
    'BES870XL',
    'espresso machine',
    'semi-automatic espresso machine',
    'coffee grinder',
    'conical burr grinder',
    'home espresso',
    'coffee equipment',
  ],
  updatedAt: '2026-12-23',
};

// Keep the current catalogue's Anker A1695 image as the single canonical media
// source for static and database-backed product records. Older database rows may
// still contain the previous local image; always normalize them before rendering.
const ANKER_737_SLUG = 'anker-737-power-bank';
export const ANKER_737_PRODUCT_IMAGE = 'https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1695H11_TD01_V1_3840x.png?v=1796798005';

const TRIPPED_PACKING_CUBES_SLUG = 'tripped-travel-gear-large-compression-packing-cubes-7-piece-set-for-travel';
const TRIPPED_PACKING_CUBES_IMAGE =
  'https://m.media-amazon.com/images/I/71OOxnOjedL._AC_SL1500_.jpg';

export function enrichKnownProduct<T extends Product>(product: T): T {
  if (product.slug === ANKER_737_SLUG) {
    return { ...product, image: ANKER_737_PRODUCT_IMAGE, gallery: [ANKER_737_PRODUCT_IMAGE] };
  }

  if (product.slug === TRIPPED_PACKING_CUBES_SLUG) {
    const image = product.image?.trim() ? product.image : TRIPPED_PACKING_CUBES_IMAGE;
    const gallery = Array.isArray(product.gallery) && product.gallery.some((item) => typeof item === 'string' && item.trim())
      ? product.gallery
      : [image];
    return { ...product, image, gallery };
  }

  if (product.asin?.toUpperCase() !== 'B00CH9QWOU') return product;

  // Replace blank or generic imported fields with verified model information.
  // Preserve catalogue relationships, editorial ownership and existing category.
  return {
    ...product,
    ...BARISTA_EXPRESS_ENRICHMENT,
    id: product.id,
    slug: product.slug,
    asin: product.asin,
    merchant: product.merchant,
    category: product.category,
    categorySlug: product.categorySlug,
    authorSlug: product.authorSlug,
    publishedAt: product.publishedAt,
    relatedProducts: product.relatedProducts?.length ? product.relatedProducts : [],
    rating: 0,
    ratingBreakdown: {
      overall: 0,
      performance: 0,
      easeOfUse: 0,
      value: 0,
      buildQuality: 0,
      features: 0,
    },
    reviewStatus: 'updated',
  } as T;
}
