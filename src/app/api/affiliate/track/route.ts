import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';
import {
  isAllowedAnalyticsMerchant, isAllowedAnalyticsPost, isValidAnalyticsEventId,
  normalizeAnalyticsLandingPagePath, normalizeAnalyticsPagePath, normalizeAnalyticsPlacement,
  normalizeAnalyticsProductId, normalizeAnalyticsTag,
} from '@/lib/analytics-events';
export const runtime = 'nodejs';

const noStore = { 'Cache-Control': 'no-store' };
export async function POST(request: NextRequest) {
  if (!isAllowedAnalyticsPost({
    origin: request.headers.get('origin'), requestOrigin: request.nextUrl.origin,
    fetchSite: request.headers.get('sec-fetch-site'), contentType: request.headers.get('content-type'),
    contentLength: request.headers.get('content-length'),
  })) return NextResponse.json({ success: false }, { status: 403, headers: noStore });

  let body: Record<string, unknown>;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 8192) return NextResponse.json({ success: false }, { status: 413, headers: noStore });
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return NextResponse.json({ success: false }, { status: 400, headers: noStore });
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false }, { status: 400, headers: noStore });
  }

  const merchant = body.merchant;
  const productId = normalizeAnalyticsProductId(body.productId);
  const pagePath = normalizeAnalyticsPagePath(body.pagePath);
  if (!isAllowedAnalyticsMerchant(merchant) || !productId || !pagePath
    || !isValidAnalyticsEventId(body.eventId)
    || (body.landingPagePath !== undefined && body.landingPagePath !== '' && !normalizeAnalyticsLandingPagePath(body.landingPagePath))) {
    return NextResponse.json({ success: false }, { status: 400, headers: noStore });
  }
  const eventId = body.eventId;
  const landingPagePath = normalizeAnalyticsLandingPagePath(body.landingPagePath);
  const placement = normalizeAnalyticsPlacement(body.placement);

  try {
    await ensureAnalyticsSchema();
    await db.$executeRawUnsafe(
      'INSERT OR IGNORE INTO AffiliateClickEvent (id, merchant, productId, pagePath, landingPagePath, utmSource, utmMedium, utmCampaign, createdAt, placement, utmTerm, utmContent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      eventId, merchant, productId, pagePath, landingPagePath,
      normalizeAnalyticsTag(body.utmSource), normalizeAnalyticsTag(body.utmMedium),
      normalizeAnalyticsTag(body.utmCampaign), new Date().toISOString(), placement,
      normalizeAnalyticsTag(body.utmTerm), normalizeAnalyticsTag(body.utmContent),
    );
    return NextResponse.json({ success: true }, { status: 202, headers: noStore });
  } catch {
    return NextResponse.json({ success: false }, { status: 503, headers: noStore });
  }
}
