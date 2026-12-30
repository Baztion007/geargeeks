import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';
import { isAllowedAnalyticsPost, isValidAnalyticsEventId, normalizeAnalyticsPagePath, normalizeAnalyticsTag } from '@/lib/analytics-events';
export const runtime = 'nodejs';
const ALLOWED_MERCHANTS = new Set(['amazon', 'walmart', 'bestbuy', 'target', 'rei', 'bhphoto']);
const ALLOWED_PLACEMENTS = new Set(['affiliate-link', 'check-price', 'latest-deal', 'deal-of-week', 'merchant-store', 'guide-retailer', 'unknown']);
export async function POST(request: NextRequest) {
  try {
    if (!isAllowedAnalyticsPost({ origin: request.headers.get('origin'), requestOrigin: request.nextUrl.origin, fetchSite: request.headers.get('sec-fetch-site'), contentType: request.headers.get('content-type'), contentLength: request.headers.get('content-length') })) return NextResponse.json({ success: false }, { status: 403 });
    const rawBody = await request.text();
    if (rawBody.length > 8192) return NextResponse.json({ success: false }, { status: 413 });
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return NextResponse.json({ success: false }, { status: 400 });
    const body = parsed as Record<string, unknown>;
    const merchant = typeof body.merchant === 'string' ? body.merchant : '';
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const safePath = normalizeAnalyticsPagePath(body.pagePath);
    const requestedPlacement = typeof body.placement === 'string' ? body.placement : 'unknown';
    const placement = ALLOWED_PLACEMENTS.has(requestedPlacement) ? requestedPlacement : 'unknown';
    if (!ALLOWED_MERCHANTS.has(merchant) || !productId || productId.length > 160 || /[\u0000-\u001f]/.test(productId) || !safePath) return NextResponse.json({ success: false }, { status: 400 });
    const id = isValidAnalyticsEventId(body.eventId) ? body.eventId : crypto.randomUUID();
    await ensureAnalyticsSchema();
    await db.$executeRawUnsafe(
      'INSERT OR IGNORE INTO AffiliateClickEvent (id, merchant, productId, pagePath, landingPagePath, utmSource, utmMedium, utmCampaign, createdAt, placement, utmTerm, utmContent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, merchant, productId, safePath, (typeof body.landingPagePath === 'string' && /^\/campaigns\/[a-z0-9-]+$/.test(body.landingPagePath) ? body.landingPagePath : ''), normalizeAnalyticsTag(body.utmSource), normalizeAnalyticsTag(body.utmMedium),
      normalizeAnalyticsTag(body.utmCampaign), new Date().toISOString(), placement, normalizeAnalyticsTag(body.utmTerm), normalizeAnalyticsTag(body.utmContent),
    );
    return NextResponse.json({ success: true }, { status: 202 });
  } catch { return NextResponse.json({ success: false }, { status: 202 }); }
}
