export const AMAZON_ASSOCIATE_DISCLOSURE =
  'As an Amazon Associate I earn from qualifying purchases.';

const MERCHANT_HOSTS: Record<string, string[]> = {
  amazon: ['amazon.com', 'amzn.to', 'link.amazon'],
  walmart: ['walmart.com'],
  bestbuy: ['bestbuy.com'],
  target: ['target.com'],
  rei: ['rei.com'],
  bhphoto: ['bhphotovideo.com', 'bhpho.to'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function hostMatches(hostname: string, allowedHosts: string[]): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return allowedHosts.some((allowed) => host === allowed || host.endsWith('.' + allowed));
}

function isSafeHttpsUrl(value: string, allowedHosts: string[]): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && !url.username
      && !url.password
      && !url.port
      && hostMatches(url.hostname, allowedHosts);
  } catch {
    return false;
  }
}

export function isValidAffiliateMerchantUpdate(merchantId: unknown, updates: unknown): boolean {
  if (typeof merchantId !== 'string' || !Object.hasOwn(MERCHANT_HOSTS, merchantId) || !isRecord(updates)) return false;
  const allowedKeys = new Set(['name', 'affiliateTag', 'baseUrl', 'urlTemplate', 'enabled', 'priority', 'color', 'icon']);
  const keys = Object.keys(updates);
  if (!keys.length || keys.some((key) => !allowedKeys.has(key))) return false;
  const hosts = MERCHANT_HOSTS[merchantId];

  for (const [key, value] of Object.entries(updates)) {
    if (key === 'name' && (typeof value !== 'string' || !value.trim() || value.length > 80)) return false;
    if (key === 'affiliateTag' && (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(value))) return false;
    if (key === 'baseUrl' && (typeof value !== 'string' || !isSafeHttpsUrl(value, hosts))) return false;
    if (key === 'urlTemplate') {
      if (typeof value !== 'string' || value.length > 500 || !value.includes('{productId}')) return false;
      const resolved = value.replace('{productId}', 'TESTPRODUCT123').replace('{tag}', 'test-tag');
      if (/[{}]/.test(resolved) || !isSafeHttpsUrl(resolved, hosts)) return false;
    }
    if (key === 'enabled' && typeof value !== 'boolean') return false;
    if (key === 'priority' && (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 99)) return false;
    if (key === 'color' && (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))) return false;
    if (key === 'icon' && (typeof value !== 'string' || !/^[a-z0-9-]{1,40}$/.test(value))) return false;
  }
  return true;
}

export function isValidAffiliateSettingsUpdate(updates: unknown): boolean {
  if (!isRecord(updates)) return false;
  const allowedKeys = new Set([
    'linkStrategy',
    'redirectPrefix',
    'nofollowEnabled',
    'sponsoredEnabled',
    'noopenerEnabled',
    'openInNewTab',
    'clickTracking',
    'impressionTracking',
  ]);
  const keys = Object.keys(updates);
  if (!keys.length || keys.some((key) => !allowedKeys.has(key))) return false;

  for (const [key, value] of Object.entries(updates)) {
    if (key === 'linkStrategy' && value !== 'direct' && value !== 'redirect' && value !== 'cloaked') return false;
    if (key === 'redirectPrefix') {
      if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return false;
      if (/[?#\\\u0000-\u001f]/.test(value) || value.split('/').some((part) => part === '.' || part === '..')) return false;
    }
    if (key !== 'linkStrategy' && key !== 'redirectPrefix' && typeof value !== 'boolean') return false;
  }
  return true;
}

/**
 * Affiliate links always carry Google's sponsored/nofollow hints and the
 * reverse-tabnabbing protections, even if an older saved admin setting disabled
 * one of those flags.
 */
export function getCompliantAffiliateRel(configuredRel = ''): string {
  const tokens = configuredRel.split(/\s+/).filter(Boolean);
  return [...new Set([...tokens, 'sponsored', 'nofollow', 'noopener', 'noreferrer'])].join(' ');
}
