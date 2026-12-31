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
    const pageViewTotal = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM SitePageViewEvent WHERE createdAt >= ?', since);
    const previousPageViewTotal = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM SitePageViewEvent WHERE createdAt >= ? AND createdAt < ?', previousSince, since);
    const topPageViews = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, COUNT(*) AS pageViews FROM SitePageViewEvent WHERE createdAt >= ? GROUP BY pagePath ORDER BY pageViews DESC LIMIT 25', since);
    const trafficSources = await db.$queryRaw<Record<string, unknown>[]>(`SELECT CASE WHEN utmSource != '' THEN utmSource WHEN referrerHost != '' THEN referrerHost ELSE 'direct / unknown' END AS source, COUNT(*) AS pageViews FROM SitePageViewEvent WHERE createdAt >= ? GROUP BY source ORDER BY pageViews DESC LIMIT 20`, since);
    const pageConversion = await db.$queryRaw<Record<string, unknown>[]>(`SELECT v.pagePath, COUNT(*) AS pageViews, COALESCE(c.clicks, 0) AS outboundClicks, CASE WHEN COUNT(*) > 0 THEN ROUND(COALESCE(c.clicks, 0) * 100.0 / COUNT(*), 1) ELSE 0 END AS clicksPer100Views FROM SitePageViewEvent v LEFT JOIN (SELECT pagePath, COUNT(*) AS clicks FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY pagePath) c ON c.pagePath = v.pagePath WHERE v.createdAt >= ? GROUP BY v.pagePath ORDER BY pageViews DESC LIMIT 25`, since, since);
    const dailyPageViews = await db.$queryRaw<Record<string, unknown>[]>('SELECT substr(createdAt, 1, 10) AS date, COUNT(*) AS count FROM SitePageViewEvent WHERE createdAt >= ? GROUP BY substr(createdAt, 1, 10) ORDER BY date ASC', since);

    const previousTotal = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND createdAt < ?', previousSince, since);
    const merchants = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant ORDER BY count DESC', since);
    const products = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant, productId ORDER BY count DESC LIMIT 20', since);
    const pages = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY pagePath ORDER BY count DESC LIMIT 20', since);
    const campaigns = await db.$queryRaw<Record<string, unknown>[]>('SELECT utmSource, utmMedium, utmCampaign, utmTerm, utmContent, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND (utmSource != \'\' OR utmCampaign != \'\' OR utmTerm != \'\' OR utmContent != \'\') GROUP BY utmSource, utmMedium, utmCampaign, utmTerm, utmContent ORDER BY count DESC LIMIT 20', since);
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
    const totalPageViews = Number(pageViewTotal[0]?.count ?? 0);
    const previousPeriodPageViews = Number(previousPageViewTotal[0]?.count ?? 0);
    const pageViewChangePercent = previousPeriodPageViews > 0 ? Math.round(((totalPageViews - previousPeriodPageViews) / previousPeriodPageViews) * 1000) / 10 : null;

    const previousPeriodClicks = Number(previousTotal[0]?.count ?? 0);
    const clickChangePercent = previousPeriodClicks > 0 ? Math.round(((totalClicks - previousPeriodClicks) / previousPeriodClicks) * 1000) / 10 : null;
    return NextResponse.json({ days, totalClicks, previousPeriodClicks, clickChangePercent, totalPageViews, previousPeriodPageViews, pageViewChangePercent, topPageViews, trafficSources, pageConversion, dailyPageViews, dailyClicks, clicksByMerchant: merchants, topProducts: products, topPages: pages, campaigns, campaignLandingPages, campaignVisits, campaignFunnel, clicksByPlacement, recentClicks: recent }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch { return NextResponse.json({ error: 'Affiliate analytics are temporarily unavailable' }, { status: 503 }); }
}
