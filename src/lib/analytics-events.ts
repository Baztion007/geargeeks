export type CampaignFunnelRow = {
  pagePath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  visits: number;
  clicks: number;
  clickThroughRate: number;
};

export function isValidAnalyticsEventId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function normalizeAnalyticsPagePath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500 || !value.startsWith('/') || value.startsWith('//')) return null;
  if (/[?#\\\u0000-\u001f]/.test(value)) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }

  if (/[\\\u0000-\u001f\u007f]/.test(decoded)) return null;
  if (decoded.split('/').some((segment) => segment === '..' || segment === '.')) return null;
  return value || '/';
}

export function normalizeAnalyticsTag(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120)
    : '';
}

export function isAllowedAnalyticsPost(input: {
  origin: string | null;
  requestOrigin: string;
  fetchSite: string | null;
  contentType: string | null;
  contentLength: string | null;
}): boolean {
  if (input.fetchSite === 'cross-site') return false;

  if (input.origin) {
    try {
      if (new URL(input.origin).origin !== input.requestOrigin) return false;
    } catch {
      return false;
    }
  }

  if (!input.contentType || input.contentType.split(';', 1)[0].trim().toLowerCase() !== 'application/json') return false;

  if (input.contentLength !== null) {
    const length = Number(input.contentLength);
    if (!Number.isFinite(length) || length < 0 || length > 8192) return false;
  }

  return true;
}

export function parseAnalyticsDays(value: string | null): number {
  if (!value || !/^\d+$/.test(value.trim())) return 30;
  const days = Number(value);
  return Number.isSafeInteger(days) ? Math.min(90, Math.max(1, days)) : 30;
}

type FunnelInput = {
  pagePath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  count: number | string;
};

function safeCount(value: number | string): number {
  const count = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

export function buildCampaignFunnel(visits: FunnelInput[], clicks: FunnelInput[]): CampaignFunnelRow[] {
  const keyOf = (row: FunnelInput) => JSON.stringify([row.pagePath, row.utmSource, row.utmMedium, row.utmCampaign]);
  const combined = new Map<string, CampaignFunnelRow>();

  for (const row of visits) {
    const key = keyOf(row);
    const current = combined.get(key) || {
      pagePath: row.pagePath,
      utmSource: row.utmSource,
      utmMedium: row.utmMedium,
      utmCampaign: row.utmCampaign,
      visits: 0,
      clicks: 0,
      clickThroughRate: 0,
    };
    current.visits += safeCount(row.count);
    combined.set(key, current);
  }

  for (const row of clicks) {
    const key = keyOf(row);
    const current = combined.get(key) || {
      pagePath: row.pagePath,
      utmSource: row.utmSource,
      utmMedium: row.utmMedium,
      utmCampaign: row.utmCampaign,
      visits: 0,
      clicks: 0,
      clickThroughRate: 0,
    };
    current.clicks += safeCount(row.count);
    combined.set(key, current);
  }

  return [...combined.values()]
    .map((row) => ({
      ...row,
      clickThroughRate: row.visits ? Math.round((row.clicks / row.visits) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.clicks - a.clicks || b.visits - a.visits)
    .slice(0, 20);
}
