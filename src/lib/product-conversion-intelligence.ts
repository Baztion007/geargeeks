import type { Product } from '@/lib/types';
import { getProductCustomAffiliateUrl, getProductAffiliateUrl, needsAmazonDestinationReview } from '@/lib/affiliate';

export interface ProductTrafficMetric { pagePath: string; pageViews: number | string; }
export interface ProductClickMetric { merchant: string; productId: string; clicks: number | string; }
export interface ProductConversionFinding {
  path: string; slug: string; title: string; priority: number;
  pageViews: number; outboundClicks: number; clicksPer100Views: number | null;
  destinationNeedsReview: boolean; destinationKind: 'exact' | 'asin' | 'search-fallback' | 'other-retailer';
  evidence: string[]; recommendedAction: string;
}
const count = (value: number | string): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};
const normalize = (value: string): string => value.trim().toLowerCase().replace(/\\s+/g, ' ');
function destinationKind(product: Product): ProductConversionFinding['destinationKind'] {
  if (product.merchant !== 'amazon') return 'other-retailer';
  if (getProductCustomAffiliateUrl(product)) return 'exact';
  if (needsAmazonDestinationReview(product)) return 'search-fallback';
  return 'asin';
}

/** Match first-party page views and affiliate click events to catalogue products.
 * Click tracking stores ASIN when available and falls back to the product title. */
export function buildProductConversionFindings(input: {
  products: Product[]; pageViews: ProductTrafficMetric[]; clicks: ProductClickMetric[];
}): ProductConversionFinding[] {
  const viewsByPath = new Map(input.pageViews.map((row) => [row.pagePath, count(row.pageViews)]));
  const clicksByProduct = new Map<string, number>();
  for (const row of input.clicks) {
    const key = row.merchant + ':' + normalize(row.productId);
    clicksByProduct.set(key, (clicksByProduct.get(key) ?? 0) + count(row.clicks));
  }
  const findings: ProductConversionFinding[] = [];
  for (const product of input.products) {
    const path = '/products/' + product.slug;
    const pageViews = viewsByPath.get(path) ?? 0;
    const identifiers = [...new Set([product.asin, product.title].map(normalize).filter(Boolean))];
    const outboundClicks = identifiers.reduce((sum, id) => sum + (clicksByProduct.get(product.merchant + ':' + id) ?? 0), 0);
    const rate = pageViews > 0 ? outboundClicks * 100 / pageViews : null;
    const needsReview = product.merchant === 'amazon' && needsAmazonDestinationReview(product);
    const lowActivity = pageViews >= 20 && outboundClicks === 0;
    const weakRate = pageViews >= 40 && rate !== null && rate < 1.5;
    if (!needsReview && !lowActivity && !weakRate) continue;
    const evidence = [
      'Product page views (last 90 days): ' + Math.round(pageViews),
      'Tracked outbound clicks (last 90 days): ' + Math.round(outboundClicks),
      'Clicks per 100 page views: ' + (rate === null ? 'not available' : rate.toFixed(1)),
      'Resolved destination type: ' + destinationKind(product),
    ];
    if (needsReview) evidence.push('Amazon destination currently resolves to a title-search fallback rather than a product-specific destination.');
    if (lowActivity) evidence.push('The page has traffic but no tracked outbound click events.');
    if (weakRate) evidence.push('The tracked outbound-click ratio is below the review threshold of 1.5 per 100 views.');
    const priority = Math.min(92, (needsReview ? 72 : 0) + (lowActivity ? 15 : 0) + (weakRate ? 8 : 0) + Math.min(10, Math.floor(Math.log10(pageViews + 1) * 3)));
    findings.push({
      path, slug: product.slug, title: product.title, priority, pageViews, outboundClicks,
      clicksPer100Views: rate, destinationNeedsReview: needsReview, destinationKind: destinationKind(product),
      evidence,
      recommendedAction: needsReview
        ? 'Verify the exact model and ASIN, then add a confirmed product-specific Amazon destination in the admin catalogue. Do not guess an ASIN or replace a working user-supplied short link.'
        : 'Review the product page context, disclosure visibility, CTA placement and tracking path. Improve only where the page or destination genuinely needs it; this event ratio is directional, not an Amazon sales conversion rate.',
    });
  }
  return findings.sort((a, b) => b.priority - a.priority || b.pageViews - a.pageViews || a.path.localeCompare(b.path));
}
