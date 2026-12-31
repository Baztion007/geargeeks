import type { Merchant } from '@/lib/types';
import { generateAffiliateUrl as generateUrl, getLinkAttributes as getConfigLinkAttributes, getMerchantConfig } from './affiliate-config';
import { assetUrl } from '@/lib/utils';
import { getCompliantAffiliateRel } from './affiliate-policy';
import { SITE_URL, absoluteSiteUrl } from './site-config';

const INVALID_ASIN_MARKERS = ['EXAMPLE', 'PLACEHOLDER', 'DUMMY', 'TEST', 'UNKNOWN'];
const VERIFIED_ASIN_BY_TITLE: Record<string, string> = {
  'lifestraw personal water filter': 'B006QF3TW4',
};

// Exact affiliate destinations supplied by GearGeekz for these catalogue products.
// Keep the short links intact: they may contain the merchant's own attribution routing.
const VERIFIED_AFFILIATE_URL_BY_TITLE: Record<string, string> = {
  'peak design travel backpack 45l': 'https://link.amazon/B004ftjGe',
};

const ANKER_LAPTOP_POWER_BANK_AFFILIATE_URL = 'https://link.amazon/B000UjK8c';

export function isAllowedAmazonAffiliateUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    return host === 'amazon.com'
      || host.endsWith('.amazon.com')
      || host === 'amzn.to'
      || host.endsWith('.amzn.to')
      || host === 'link.amazon';
  } catch {
    return false;
  }
}

export function isUsableAmazonAsin(value: string): boolean {
  const asin = value.trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(asin) && !INVALID_ASIN_MARKERS.some((marker) => asin.includes(marker));
}

/** True only when the product's effective Amazon CTA still falls back to search.
 * Known title-specific ASINs and supplied Amazon short links count as resolved. */
export function needsAmazonDestinationReview(product: {
  merchant: string;
  asin?: string;
  title?: string;
  affiliateUrl?: string;
  priceUrl?: string;
}): boolean {
  if (product.merchant !== 'amazon') return false;
  const destination = getProductAffiliateUrl({
    merchant: 'amazon',
    productId: product.asin || '',
    productTitle: product.title || '',
    customUrl: getProductCustomAffiliateUrl(product),
  });
  try {
    const url = new URL(destination);
    return url.hostname === 'www.amazon.com' && url.pathname === '/s';
  } catch {
    return true;
  }
}

/** Select one saved retailer destination consistently across every product CTA.
 * Prefer the current priceUrl field, then the legacy affiliateUrl field. Invalid
 * Amazon URLs are ignored so they cannot shadow a safe fallback destination. */
export function getProductCustomAffiliateUrl(
  product: { merchant: string; priceUrl?: string; affiliateUrl?: string },
): string | undefined {
  const candidates = [product.priceUrl, product.affiliateUrl]
    .map((value) => typeof value === 'string' ? value.trim() : '')
    .filter(Boolean);
  if (product.merchant === 'amazon') return candidates.find(isAllowedAmazonAffiliateUrl);
  return candidates[0];
}

/** Build a canonical Amazon destination for every product CTA. Invalid/missing ASINs
 * fall back to a tagged Amazon search for the product title instead of a dead /dp URL. */
export function getProductAffiliateUrl(params: { merchant: Merchant; productId: string; productTitle?: string; customUrl?: string }): string {
  const { merchant, productId, productTitle, customUrl } = params;
  if (merchant !== 'amazon') return customUrl || getAffiliateUrl({ merchant, productId });

  const config = getMerchantConfig('amazon');
  const tag = config?.affiliateTag || 'productreview0b-20';
  const normalizedTitle = (productTitle || '').trim().toLowerCase();
  // Honour a product's saved Amazon destination when it is an HTTPS Amazon URL
  // or one of the short-link domains explicitly used for Amazon Associates links.
  // Never allow an arbitrary custom URL to override the retailer destination.
  if (customUrl && isAllowedAmazonAffiliateUrl(customUrl)) return customUrl.trim();

  const suppliedAffiliateUrl = VERIFIED_AFFILIATE_URL_BY_TITLE[normalizedTitle]
    || (normalizedTitle.startsWith('anker laptop power bank') ? ANKER_LAPTOP_POWER_BANK_AFFILIATE_URL : undefined);
  if (suppliedAffiliateUrl) return suppliedAffiliateUrl;

  const verifiedAsin = VERIFIED_ASIN_BY_TITLE[normalizedTitle] || (normalizedTitle.startsWith('lifestraw personal water filter') ? 'B006QF3TW4' : undefined);
  const asin = verifiedAsin || (isUsableAmazonAsin(productId) ? productId.trim().toUpperCase() : undefined);
  if (asin) return `https://www.amazon.com/dp/${asin}?tag=${encodeURIComponent(tag)}`;

  const query = (productTitle || productId).trim();
  return `https://www.amazon.com/s?${new URLSearchParams({ k: query, tag }).toString()}`;
}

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
export function getDirectAffiliateUrl(params: { merchant: Merchant; productId: string; productTitle?: string }): string {
  return getProductAffiliateUrl(params);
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
    rel: getCompliantAffiliateRel(attrs.rel),
  };
}

export const siteData = {
  name: 'GearGeekz',
  url: SITE_URL,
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
    logo: absoluteSiteUrl(siteData.logo.startsWith('/') ? siteData.logo : `/${siteData.logo}`),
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
