import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';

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
    await ensureAnalyticsSchema();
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
