import type { Merchant } from '@/lib/types';
import { generateAffiliateUrl as generateUrl, generateDirectAffiliateUrl, getLinkAttributes as getConfigLinkAttributes, getMerchantConfig } from './affiliate-config';
import { assetUrl } from '@/lib/utils';

const INVALID_ASIN_MARKERS = ['EXAMPLE', 'PLACEHOLDER', 'DUMMY', 'TEST', 'UNKNOWN'];

export function isUsableAmazonAsin(value: string): boolean {
  const asin = value.trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(asin) && !INVALID_ASIN_MARKERS.some((marker) => asin.includes(marker));
}

function getAsinFromAmazonUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !/(^|\\.)amazon\\.[a-z.]+$/i.test(url.hostname)) return undefined;
    const match = url.pathname.match(/\\/(?:dp|gp\\/product)\\/([A-Z0-9]{10})(?:[/?]|$)/i);
    const asin = match?.[1]?.toUpperCase();
    return asin && isUsableAmazonAsin(asin) ? asin : undefined;
  } catch {
    return undefined;
  }
}

/** Build a canonical Amazon destination for every product CTA. Invalid/missing ASINs
 * fall back to a tagged Amazon search for the product title instead of a dead /dp URL. */
export function getProductAffiliateUrl(params: { merchant: Merchant; productId: string; productTitle?: string; customUrl?: string }): string {
  const { merchant, productId, productTitle, customUrl } = params;
  if (merchant !== 'amazon') return customUrl || getAffiliateUrl({ merchant, productId });

  const config = getMerchantConfig('amazon');
  const tag = config?.affiliateTag || 'productreview0b-20';
  const asin = isUsableAmazonAsin(productId) ? productId.trim().toUpperCase() : getAsinFromAmazonUrl(customUrl);
  if (asin) return `https://www.amazon.com/dp/${asin}?tag=${encodeURIComponent(tag)}`;

  const query = (productTitle || productId).trim();
  return `https://www.amazon.com/s?${new URLSearchParams({ k: query, tag }).toString()}`;
}

// Legacy hardcoded tags for backward compatibility (used only when trackingId is provided)
const AFFILIATE_TAGS: Record<Merchant, string> = {
  amazon: 'productreview0b-20',
  walmart: 'productreview0b',
  bestbuy: 'productreview0b',
  target: 'productreview0b',
  rei: 'productreview0b',
  bhphoto: 'productreview0b',
};

export type { Merchant };

export function getAffiliateUrl(params: { merchant: Merchant; productId: string; trackingId?: string }): string {
  const { merchant, productId, trackingId } = params;

  // If custom trackingId provided, use old direct method for backward compat
  if (trackingId) {
    const tag = trackingId;
    switch (merchant) {
      case 'amazon':
        return `https://www.amazon.com/dp/${productId}?tag=${tag}`;
      case 'walmart':
        return `https://walmart.com/ip/${productId}?affid=${tag}`;
      case 'bestbuy':
        return `https://bestbuy.com/site/${productId}?ref=${tag}`;
      case 'target':
        return `https://target.com/s?searchTerm=${productId}&ref=${tag}`;
      case 'rei':
        return `https://rei.com/product/${productId}?ref=${tag}`;
      case 'bhphoto':
        return `https://bhpho.to/${productId}`;
      default:
        return `https://www.amazon.com/dp/${productId}?tag=${tag}`;
    }
  }

  // Otherwise use the centralized config
  return generateUrl(merchant, productId);
}

// Always bypass optional internal redirect/cloaking strategies when a CTA explicitly needs
// to send shoppers to the retailer. This is especially important for Amazon product buttons.
export function getDirectAffiliateUrl(params: { merchant: Merchant; productId: string }): string {
  return generateDirectAffiliateUrl(params.merchant, params.productId);
}

export function getMerchantName(merchant: Merchant): string {
  const config = getMerchantConfig(merchant);
  if (config) return config.name;

  // Fallback
  const names: Record<Merchant, string> = {
    amazon: 'Amazon',
    walmart: 'Walmart',
    bestbuy: 'Best Buy',
    target: 'Target',
    rei: 'REI',
    bhphoto: 'B&H Photo',
  };
  return names[merchant];
}

export function getAffiliateLinkProps(url: string) {
  const attrs = getConfigLinkAttributes();
  return {
    href: url,
    target: attrs.target as '_blank',
    rel: attrs.rel,
  };
}

export const siteData = {
  name: 'GearGeekz',
  url: 'https://geargeekz.ridgepix.workers.dev',
  logo: assetUrl('/logo.svg'),
  tagline: 'Product Comparisons & Buying Guides',
  description: 'Research-led product comparisons and practical buying guides for everyday gear across home, work, technology, fitness, and the outdoors.',
};

export function generateOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteData.name,
    url: siteData.url,
    logo: new URL(siteData.logo, siteData.url).toString(),
    description: siteData.description,
  };
}

export function generateProductJsonLd(product: import('@/lib/types').Product) {
  const absoluteImage = (image: string) => new URL(image, siteData.url).toString();

  // Product markup intentionally excludes price, stock, and rating data because
  // those values are not verified third-party merchant facts in this catalogue.
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: (product.gallery.length > 0 ? product.gallery : [product.image]).map(absoluteImage),
    description: product.excerpt,
    category: product.category,
    brand: { '@type': 'Brand', name: product.brand },
    url: `${siteData.url}/products/${product.slug}`,
  };
}

export function generateBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
