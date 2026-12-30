import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';
import { requireAdminSession } from '@/lib/require-admin-session';
import { buildCampaignFunnel, parseAnalyticsDays } from '@/lib/analytics-events';
export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;
  try {
    await ensureAnalyticsSchema();
    const days = parseAnalyticsDays(request.nextUrl.searchParams.get('days'));
    const now = Date.now();
    const since = new Date(now - days * 86400000).toISOString();
    const previousSince = new Date(now - days * 2 * 86400000).toISOString();
    const total = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ?', since);
    const previousTotal = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND createdAt < ?', previousSince, since);
    const merchants = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant ORDER BY count DESC', since);
    const products = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant, productId ORDER BY count DESC LIMIT 20', since);
    const pages = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY pagePath ORDER BY count DESC LIMIT 20', since);
    const campaigns = await db.$queryRaw<Record<string, unknown>[]>('SELECT utmSource, utmMedium, utmCampaign, utmTerm, utmContent, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND (utmSource != \\'\\' OR utmCampaign != \\'\\' OR utmTerm != \\'\\' OR utmContent != \\'\\') GROUP BY utmSource, utmMedium, utmCampaign, utmTerm, utmContent ORDER BY count DESC LIMIT 20', since);
    const campaignLandingPages = await db.$queryRaw<Record<string, unknown>[]>('SELECT CASE WHEN landingPagePath != \'\' THEN landingPagePath ELSE pagePath END AS pagePath, utmSource, utmMedium, utmCampaign, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND (landingPagePath LIKE \'/campaigns/%\' OR pagePath LIKE \'/campaigns/%\') GROUP BY CASE WHEN landingPagePath != \'\' THEN landingPagePath ELSE pagePath END, utmSource, utmMedium, utmCampaign ORDER BY count DESC LIMIT 100', since);
    const campaignVisits = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, utmSource, utmMedium, utmCampaign, COUNT(*) AS count FROM CampaignPageViewEvent WHERE createdAt >= ? GROUP BY pagePath, utmSource, utmMedium, utmCampaign ORDER BY count DESC LIMIT 100', since);
    const clicksByPlacement = await db.$queryRaw<Record<string, unknown>[]>('SELECT placement, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY placement ORDER BY count DESC', since);
    const dailyClicks = await db.$queryRaw<Record<string, unknown>[]>('SELECT substr(createdAt, 1, 10) AS date, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY substr(createdAt, 1, 10) ORDER BY date ASC', since);
    const recent = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, pagePath, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, placement, createdAt FROM AffiliateClickEvent WHERE createdAt >= ? ORDER BY createdAt DESC LIMIT 50', since);
    const campaignFunnel = buildCampaignFunnel(
      campaignVisits as Array<{ pagePath: string; utmSource: string; utmMedium: string; utmCampaign: string; count: number | string }>,
      campaignLandingPages as Array<{ pagePath: string; utmSource: string; utmMedium: string; utmCampaign: string; count: number | string }>,
    );
    const totalClicks = Number(total[0]?.count ?? 0);
    const previousPeriodClicks = Number(previousTotal[0]?.count ?? 0);
    const clickChangePercent = previousPeriodClicks > 0 ? Math.round(((totalClicks - previousPeriodClicks) / previousPeriodClicks) * 1000) / 10 : null;
    return NextResponse.json({ days, totalClicks, previousPeriodClicks, clickChangePercent, dailyClicks, clicksByMerchant: merchants, topProducts: products, topPages: pages, campaigns, campaignLandingPages, campaignVisits, campaignFunnel, clicksByPlacement, recentClicks: recent }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch { return NextResponse.json({ error: 'Affiliate analytics are temporarily unavailable' }, { status: 503 }); }
}
