import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { buildCampaignPageView } from '@/lib/campaign-pageviews';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const pathname = typeof body.pagePath === 'string' ? body.pagePath : '';
    const params = new URLSearchParams();
    for (const key of ['utmSource', 'utmMedium', 'utmCampaign', 'utmTerm', 'utmContent'] as const) {
      const value = body[key];
      if (typeof value === 'string') params.set(
        ({ utmSource: 'utm_source', utmMedium: 'utm_medium', utmCampaign: 'utm_campaign', utmTerm: 'utm_term', utmContent: 'utm_content' })[key],
        value.slice(0, 120),
      );
    }
    const event = buildCampaignPageView(pathname, params.toString());
    if (!event) return NextResponse.json({ success: false }, { status: 400 });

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
    await db.$executeRawUnsafe(
      'INSERT INTO CampaignPageViewEvent (id, pagePath, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      crypto.randomUUID(), event.pagePath, event.utmSource, event.utmMedium, event.utmCampaign,
      event.utmTerm, event.utmContent, new Date().toISOString(),
    );
    return NextResponse.json({ success: true }, { status: 202 });
  } catch {
    // Analytics are best-effort and must not interfere with campaign page rendering.
    return NextResponse.json({ success: false }, { status: 202 });
  }
}
