import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const ALLOWED_MERCHANTS = new Set(['amazon', 'walmart', 'bestbuy', 'target', 'rei', 'bhphoto']);
const ALLOWED_PLACEMENTS = new Set([
  'affiliate-link',
  'check-price',
  'latest-deal',
  'deal-of-week',
  'merchant-store',
  'guide-retailer',
  'unknown',
]);

async function ensureClickTable() {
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
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_created ON AffiliateClickEvent(createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_product ON AffiliateClickEvent(merchant, productId)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_placement ON AffiliateClickEvent(placement)');
    await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_campaign_page ON AffiliateClickEvent(pagePath, createdAt)');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const merchant = typeof body.merchant === 'string' ? body.merchant : '';
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const pagePath = typeof body.pagePath === 'string' ? body.pagePath : '/';
    const requestedPlacement = typeof body.placement === 'string' ? body.placement : 'unknown';
    const placement = ALLOWED_PLACEMENTS.has(requestedPlacement) ? requestedPlacement : 'unknown';
    if (!ALLOWED_MERCHANTS.has(merchant) || !productId || productId.length > 160) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    const safePath = pagePath.startsWith('/') && !pagePath.startsWith('//') ? pagePath.slice(0, 500) : '/';
    const campaignValue = (value: unknown) => typeof value === 'string' ? value.slice(0, 120) : '';
    const id = crypto.randomUUID();
    await ensureClickTable();
    await db.$executeRawUnsafe(
      'INSERT INTO AffiliateClickEvent (id, merchant, productId, pagePath, utmSource, utmMedium, utmCampaign, createdAt, placement, utmTerm, utmContent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, merchant, productId, safePath,
      campaignValue(body.utmSource), campaignValue(body.utmMedium), campaignValue(body.utmCampaign),
      new Date().toISOString(), placement, campaignValue(body.utmTerm), campaignValue(body.utmContent)
    );
    return NextResponse.json({ success: true }, { status: 202 });
  } catch {
    // Tracking is best-effort and must never interfere with the outbound affiliate link.
    return NextResponse.json({ success: false }, { status: 202 });
  }
}
