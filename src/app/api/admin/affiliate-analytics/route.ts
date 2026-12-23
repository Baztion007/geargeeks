import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdminSession } from '@/lib/require-admin-session';

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminSession(request);
  if (unauthorized) return unauthorized;

  try {
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS AffiliateClickEvent (
        id TEXT PRIMARY KEY NOT NULL,
        merchant TEXT NOT NULL,
        productId TEXT NOT NULL,
        pagePath TEXT NOT NULL,
        utmSource TEXT NOT NULL DEFAULT '',
        utmMedium TEXT NOT NULL DEFAULT '',
        utmCampaign TEXT NOT NULL DEFAULT '',
        createdAt TEXT NOT NULL,
        placement TEXT NOT NULL DEFAULT 'unknown',
        utmTerm TEXT NOT NULL DEFAULT '',
        utmContent TEXT NOT NULL DEFAULT ''
      )
    `);
    const columns = await db.$queryRaw<Array<{ name: string }>>('PRAGMA table_info(AffiliateClickEvent)');
    const existing = new Set(columns.map((column) => column.name));
    const additions = [
      ['placement', "TEXT NOT NULL DEFAULT 'unknown'"],
      ['utmTerm', "TEXT NOT NULL DEFAULT ''"],
      ['utmContent', "TEXT NOT NULL DEFAULT ''"],
    ] as const;
    for (const [name, definition] of additions) {
      if (!existing.has(name)) {
        try {
          await db.$executeRawUnsafe(`ALTER TABLE AffiliateClickEvent ADD COLUMN ${name} ${definition}`);
        } catch (error) {
          const refreshed = await db.$queryRaw<Array<{ name: string }>>('PRAGMA table_info(AffiliateClickEvent)');
          if (!refreshed.some((column) => column.name === name)) throw error;
        }
      }
    }
    await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_placement ON AffiliateClickEvent(placement)');
    await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_campaign_page ON AffiliateClickEvent(pagePath, createdAt)');
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS CampaignPageViewEvent (
        id TEXT PRIMARY KEY NOT NULL,
        pagePath TEXT NOT NULL,
        utmSource TEXT NOT NULL DEFAULT '',
        utmMedium TEXT NOT NULL DEFAULT '',
        utmCampaign TEXT NOT NULL DEFAULT '',
        utmTerm TEXT NOT NULL DEFAULT '',
        utmContent TEXT NOT NULL DEFAULT '',
        createdAt TEXT NOT NULL
      )
    `);
    await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_campaign_pageview_created ON CampaignPageViewEvent(createdAt)');
    await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_campaign_pageview_page_created ON CampaignPageViewEvent(pagePath, createdAt)');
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
