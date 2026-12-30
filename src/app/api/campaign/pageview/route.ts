import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureAnalyticsSchema } from '@/lib/analytics-schema';
import { buildCampaignPageView } from '@/lib/campaign-pageviews';
import { isAllowedAnalyticsPost, isValidAnalyticsEventId, normalizeAnalyticsPagePath, normalizeAnalyticsTag } from '@/lib/analytics-events';
export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  try {
    if (!isAllowedAnalyticsPost({ origin: request.headers.get('origin'), requestOrigin: request.nextUrl.origin, fetchSite: request.headers.get('sec-fetch-site'), contentType: request.headers.get('content-type'), contentLength: request.headers.get('content-length') })) return NextResponse.json({ success: false }, { status: 403 });
    const rawBody = await request.text();
    if (rawBody.length > 8192) return NextResponse.json({ success: false }, { status: 413 });
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return NextResponse.json({ success: false }, { status: 400 });
    const body = parsed as Record<string, unknown>;
    const pathname = normalizeAnalyticsPagePath(body.pagePath);
    if (!pathname) return NextResponse.json({ success: false }, { status: 400 });
    const params = new URLSearchParams();
    for (const key of ['utmSource', 'utmMedium', 'utmCampaign', 'utmTerm', 'utmContent'] as const) params.set(({ utmSource: 'utm_source', utmMedium: 'utm_medium', utmCampaign: 'utm_campaign', utmTerm: 'utm_term', utmContent: 'utm_content' })[key], normalizeAnalyticsTag(body[key]));
    const event = buildCampaignPageView(pathname, params.toString());
    if (!event) return NextResponse.json({ success: false }, { status: 400 });
    const id = isValidAnalyticsEventId(body.eventId) ? body.eventId : crypto.randomUUID();
    await ensureAnalyticsSchema();
    await db.$executeRawUnsafe(
      'INSERT OR IGNORE INTO CampaignPageViewEvent (id, pagePath, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      id, event.pagePath, event.utmSource, event.utmMedium, event.utmCampaign, event.utmTerm, event.utmContent, new Date().toISOString(),
    );
    return NextResponse.json({ success: true }, { status: 202 });
  } catch { return NextResponse.json({ success: false }, { status: 202 }); }
}
