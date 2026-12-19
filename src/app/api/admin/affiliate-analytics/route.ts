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
        createdAt TEXT NOT NULL
      )
    `);
    const days = Math.min(90, Math.max(1, Number(request.nextUrl.searchParams.get('days')) || 30));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const total = await db.$queryRaw<Record<string, unknown>[]>('SELECT COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ?', since);
    const merchants = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant ORDER BY count DESC', since);
    const products = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY merchant, productId ORDER BY count DESC LIMIT 20', since);
    const pages = await db.$queryRaw<Record<string, unknown>[]>('SELECT pagePath, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? GROUP BY pagePath ORDER BY count DESC LIMIT 20', since);
    const campaigns = await db.$queryRaw<Record<string, unknown>[]>('SELECT utmSource, utmMedium, utmCampaign, COUNT(*) AS count FROM AffiliateClickEvent WHERE createdAt >= ? AND (utmSource != \'\' OR utmCampaign != \'\') GROUP BY utmSource, utmMedium, utmCampaign ORDER BY count DESC LIMIT 20', since);
    const recent = await db.$queryRaw<Record<string, unknown>[]>('SELECT merchant, productId, pagePath, utmSource, utmMedium, utmCampaign, createdAt FROM AffiliateClickEvent WHERE createdAt >= ? ORDER BY createdAt DESC LIMIT 50', since);
    return NextResponse.json({ days, totalClicks: Number(total[0]?.count ?? 0), clicksByMerchant: merchants, topProducts: products, topPages: pages, campaigns, recentClicks: recent });
  } catch {
    return NextResponse.json({ error: 'Affiliate analytics are temporarily unavailable' }, { status: 503 });
  }
}
