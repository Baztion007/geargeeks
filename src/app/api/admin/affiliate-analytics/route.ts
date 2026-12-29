import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';
import { requireAdminSession } from '@/lib/require-admin-session';

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;

  try {
    await ensureAnalyticsSchema();
    const days = Math.min(90, Math.max(1, Number(request.nextUrl.searchParams.get('days')) || 30));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const total = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ?', since);
    const merchants = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant ORDER BY count DESC', since);
    const products = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant, productId ORDER BY count DESC LIMIT 20', since);
    const pages = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY pagePath ORDER BY count DESC LIMIT 20', since);
    const campaigns = await db.$queryRaw<Record<string, unknown>[]>('SELECT utmSource, utmMedium, utmCampaign, utmTerm, utmContent, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND (utmSource != \'\' OR utmCampaign != \'\' OR utmTerm != \'\' OR utmContent != \'\') GROUP BY utmSource, utmMedium, utmCampaign, utmTerm, utmContent ORDER BY count DESC LIMIT 20', since);
    const campaignLandingPages = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, utmSource, utmMedium, utmCampaign, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND pagePath LIKE \'/campaigns/%\' GROUP BY pagePath, utmSource, utmMedium, utmCampaign ORDER BY count DESC LIMIT 20', since);
    const campaignVisits = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, utmSource, utmMedium, utmCampaign, COUNT(*) AS count FROM CampaignPageViewEvent WHERE createdAt >= ? GROUP BY pagePath, utmSource, utmMedium, utmCampaign ORDER BY count DESC LIMIT 20', since);
    const clicksByPlacement = await db.$queryRaw<Record<string, unknown>[]>('SELECT placement, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY placement ORDER BY count DESC', since);
    const recent = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, pagePath, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, placement, createdAt FROM AffiliateClickEvent WHERE createdAt >= ? ORDER BY createdAt DESC LIMIT 50', since);
    return NextResponse.json({ days, totalClicks: Number(total[0]?.count ?? 0), clicksByMerchant: merchants, topProducts: products, topPages: pages, campaigns, campaignLandingPages, campaignVisits, clicksByPlacement, recentClicks: recent });
  } catch {
    return NextResponse.json({ error: 'Affiliate analytics are temporarily unavailable' }, { status: 503 });
  }
}
