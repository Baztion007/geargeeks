import { getAffiliateLinkProps, getProductAffiliateUrl, getProductCustomAffiliateUrl, isAllowedAmazonAffiliateUrl, isUsableAmazonAsin, needsAmazonDestinationReview } from './affiliate';
import { products } from '../data/products';

function assertEqual(actual: string | number | boolean | undefined, expected: string | number | boolean | undefined, label: string) {
  if (actual !== expected) throw new Error(`Affiliate URL test failed: ${label}. Expected ${expected}, received ${actual}`);
}

assertEqual(getProductCustomAffiliateUrl({ merchant: 'amazon', priceUrl: 'https://www.amazon.com/dp/B000000001?tag=price-20', affiliateUrl: 'https://www.amazon.com/dp/B000000002?tag=legacy-20' }), 'https://www.amazon.com/dp/B000000001?tag=price-20', 'prefers priceUrl consistently over the legacy affiliateUrl');
assertEqual(getProductCustomAffiliateUrl({ merchant: 'amazon', priceUrl: 'https://attacker.example/item', affiliateUrl: 'https://link.amazon/verified-short-link' }), 'https://link.amazon/verified-short-link', 'falls back to a valid saved Amazon link when priceUrl is unsafe');
assertEqual(getProductCustomAffiliateUrl({ merchant: 'amazon', priceUrl: 'http://amazon.com/item', affiliateUrl: '' }), undefined, 'does not return unsafe saved Amazon destinations');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B00H7WP2R4', productTitle: 'Sample Product', customUrl: 'https://www.amazon.com/dp/B012345678?tag=custom-20' }), 'https://www.amazon.com/dp/B012345678?tag=custom-20', 'honours a valid saved Amazon affiliate destination');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B00H7WP2R4', productTitle: 'Sample Product', customUrl: 'https://link.amazon/custom-short-link' }), 'https://link.amazon/custom-short-link', 'honours a saved Amazon short link');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B00H7WP2R4', productTitle: 'Sample Product', customUrl: 'http://www.amazon.com/dp/B012345678' }), 'https://www.amazon.com/dp/B00H7WP2R4?tag=productreview0b-20', 'rejects insecure custom Amazon URLs');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B00H7WP2R4', productTitle: 'Sample Product', customUrl: 'https://notamazon.com/dp/B012345678' }), 'https://www.amazon.com/dp/B00H7WP2R4?tag=productreview0b-20', 'rejects non-Amazon custom destinations');

assertEqual(isUsableAmazonAsin('B00H7WP2R4'), true, 'accepts a correctly shaped ASIN');
assertEqual(isUsableAmazonAsin('B0EXAMPLE14'), false, 'rejects placeholder ASINs');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B00H7WP2R4', productTitle: 'LifeStraw Personal Water Filter' }), 'https://www.amazon.com/dp/B006QF3TW4?tag=productreview0b-20', 'corrects the stale LifeStraw product ASIN');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B0EXAMPLE2', productTitle: 'Away Packing Cubes Set' }), 'https://www.amazon.com/s?k=Away+Packing+Cubes+Set&tag=productreview0b-20', 'uses the product title for placeholder ASIN fallback');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B09NF2JNNR', productTitle: 'Peak Design Travel Backpack 45L' }), 'https://link.amazon/B004ftjGe', 'uses the supplied Peak Design affiliate destination');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B0EXAMPLE99', productTitle: 'Anker Laptop Power Bank, 25,000mAh' }), 'https://link.amazon/B000UjK8c', 'uses the supplied Anker Laptop Power Bank affiliate destination');
assertEqual(getProductAffiliateUrl({ merchant: 'amazon', productId: 'B0EXAMPLE14', productTitle: 'LifeStraw Personal Water Filter for Hiking and Travel' }), 'https://www.amazon.com/dp/B006QF3TW4?tag=productreview0b-20', 'recognizes the LifeStraw title variant');
assertEqual(isUsableAmazonAsin('not-an-asin'), false, 'rejects malformed ASINs');

const productUrl = getProductAffiliateUrl({ merchant: 'amazon', productId: 'B00H7WP2R4', productTitle: 'LifeStraw Personal Water Filter', customUrl: 'https://example.com/broken' });
assertEqual(productUrl, 'https://www.amazon.com/dp/B006QF3TW4?tag=productreview0b-20', 'uses canonical product URL and configured affiliate tag instead of stale custom URL');

const fallbackUrl = getProductAffiliateUrl({ merchant: 'amazon', productId: 'B0EXAMPLE14', productTitle: 'Shure AONIC 50 Gen 2 Wireless Headphones' });
assertEqual(fallbackUrl, 'https://www.amazon.com/s?k=Shure+AONIC+50+Gen+2+Wireless+Headphones&tag=productreview0b-20', 'uses a tagged Amazon search for placeholder ASINs');

const customRetailerUrl = getProductAffiliateUrl({ merchant: 'walmart', productId: '123', productTitle: 'Example', customUrl: 'https://walmart.com/item/123?affid=partner' });
assertEqual(customRetailerUrl, 'https://walmart.com/item/123?affid=partner', 'preserves configured non-Amazon custom retailer URLs');

// Catalogue review counts must reflect the effective CTA, not merely ASIN shape.
const unresolvedProducts = products.filter(needsAmazonDestinationReview);
assertEqual(unresolvedProducts.length, 14, 'flags only the 14 catalogue products whose effective destination remains an Amazon search');
assertEqual(needsAmazonDestinationReview(products.find((product) => product.title.startsWith('Anker Laptop Power Bank'))!), false, 'recognizes the supplied Anker short affiliate link as resolved');
assertEqual(needsAmazonDestinationReview(products.find((product) => product.title === 'Peak Design Travel Backpack 45L')!), false, 'recognizes the supplied Peak Design short affiliate link as resolved');
assertEqual(needsAmazonDestinationReview(products.find((product) => product.title === 'LifeStraw Personal Water Filter')!), false, 'recognizes the title-specific verified LifeStraw ASIN as resolved');
assertEqual(needsAmazonDestinationReview({ merchant: 'walmart', asin: '', title: 'Example' }), false, 'does not flag non-Amazon products');
assertEqual(needsAmazonDestinationReview({ merchant: 'amazon', asin: 'B012345678', title: 'Example Product', priceUrl: 'https://www.amazon.com/dp/B000000001?tag=custom-20', affiliateUrl: 'https://www.amazon.com/dp/B000000002?tag=legacy-20' }), false, 'destination review uses the same preferred priceUrl as visible CTAs');

console.log('Affiliate URL tests passed.');

// Audit every bundled Amazon product: valid ASINs produce product links; placeholders
// must search by the human-readable product title, never by the placeholder token.
for (const product of products.filter((item) => item.merchant === 'amazon')) {
  const destination = getProductAffiliateUrl({ merchant: 'amazon', productId: product.asin, productTitle: product.title });
  const suppliedShortLink = product.title.toLowerCase() === 'peak design travel backpack 45l'
    || product.title.toLowerCase().startsWith('anker laptop power bank');
  if (suppliedShortLink) {
    const expected = product.title.toLowerCase() === 'peak design travel backpack 45l'
      ? 'https://link.amazon/B004ftjGe'
      : 'https://link.amazon/B000UjK8c';
    assertEqual(destination, expected, `${product.title} uses its supplied affiliate destination`);
    continue;
  }
  const url = new URL(destination);
  assertEqual(url.hostname === 'www.amazon.com', true, `${product.title} uses Amazon`);
  assertEqual(url.searchParams.get('tag') ?? '', 'productreview0b-20', `${product.title} retains the affiliate tag`);
  if (!isUsableAmazonAsin(product.asin)) {
    assertEqual(url.pathname, '/s', `${product.title} uses Amazon search for a placeholder ASIN`);
    assertEqual(url.searchParams.get('k') ?? '', product.title, `${product.title} search uses its actual title`);
  } else {
    assertEqual(url.pathname, `/dp/${product.asin}`, `${product.title} uses its ASIN product page`);
  }
}


// Reject lookalike, credential-bearing, and non-standard-port destinations.
assertEqual(isAllowedAmazonAffiliateUrl('https://amazon.com.evil.example/dp/B012345678'), false, 'rejects Amazon lookalike hosts');
assertEqual(isAllowedAmazonAffiliateUrl('https://amazon.com@evil.example/dp/B012345678'), false, 'rejects credential-based host confusion');
assertEqual(isAllowedAmazonAffiliateUrl('https://user:pass@amazon.com/dp/B012345678'), false, 'rejects credential-bearing destinations');
assertEqual(isAllowedAmazonAffiliateUrl('https://amazon.com:8443/dp/B012345678'), false, 'rejects non-standard ports');
assertEqual(isAllowedAmazonAffiliateUrl('javascript:alert(1)'), false, 'rejects non-HTTPS protocols');

const safeLinkProps = getAffiliateLinkProps('https://www.amazon.com/dp/B012345678?tag=productreview0b-20');
for (const requiredRel of ['sponsored', 'nofollow', 'noopener', 'noreferrer']) {
  assertEqual(safeLinkProps.rel.split(/\s+/).includes(requiredRel), true, 'affiliate CTA includes rel=' + requiredRel);
}
