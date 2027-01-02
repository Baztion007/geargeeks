import { db } from '@/lib/db';

/**
 * Create and evolve the lightweight analytics tables once per Worker isolate.
 * The promise is shared by concurrent requests; a failed initialization is
 * cleared so a later request can retry rather than leaving a poisoned cache.
 */
let analyticsSchemaPromise: Promise<void> | null = null;
export function ensureAnalyticsSchema(): Promise<void> {
  if (!analyticsSchemaPromise) {
    analyticsSchemaPromise = initializeAnalyticsSchema().catch((error) => {
      analyticsSchemaPromise = null;
      throw error;
    });
  }
  return analyticsSchemaPromise;
}
async function initializeAnalyticsSchema(): Promise<void> {
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS AffiliateClickEvent (
      id TEXT PRIMARY KEY NOT NULL, merchant TEXT NOT NULL, productId TEXT NOT NULL,
      pagePath TEXT NOT NULL, landingPagePath TEXT NOT NULL DEFAULT '',
      utmSource TEXT NOT NULL DEFAULT '', utmMedium TEXT NOT NULL DEFAULT '',
      utmCampaign TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL,
      placement TEXT NOT NULL DEFAULT 'unknown', utmTerm TEXT NOT NULL DEFAULT '',
      utmContent TEXT NOT NULL DEFAULT ''
    )
  `);
  const columns = await db.$queryRaw<Array<{ name: string }>>('PRAGMA table_info(AffiliateClickEvent)');
  const existing = new Set(columns.map((column) => column.name));
  const additions = [
    ['placement', "TEXT NOT NULL DEFAULT 'unknown'"], ['utmTerm', "TEXT NOT NULL DEFAULT ''"],
    ['utmContent', "TEXT NOT NULL DEFAULT ''"], ['landingPagePath', "TEXT NOT NULL DEFAULT ''"],
  ] as const;
  for (const [name, definition] of additions) {
    if (!existing.has(name)) {
      try { await db.$executeRawUnsafe(`ALTER TABLE AffiliateClickEvent ADD COLUMN ${name} ${definition}`); }
      catch (error) {
        const refreshed = await db.$queryRaw<Array<{ name: string }>>('PRAGMA table_info(AffiliateClickEvent)');
        if (!refreshed.some((column) => column.name === name)) throw error;
      }
    }
  }
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_created ON AffiliateClickEvent(createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_product ON AffiliateClickEvent(merchant, productId)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_placement ON AffiliateClickEvent(placement)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_campaign_page ON AffiliateClickEvent(pagePath, createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_landing_page ON AffiliateClickEvent(landingPagePath, createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_affiliate_click_campaign_attribution ON AffiliateClickEvent(utmSource, utmMedium, utmCampaign, createdAt)');

  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS CampaignPageViewEvent (
      id TEXT PRIMARY KEY NOT NULL, pagePath TEXT NOT NULL,
      utmSource TEXT NOT NULL DEFAULT '', utmMedium TEXT NOT NULL DEFAULT '',
      utmCampaign TEXT NOT NULL DEFAULT '', utmTerm TEXT NOT NULL DEFAULT '',
      utmContent TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL
    )
  `);
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_campaign_pageview_created ON CampaignPageViewEvent(createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_campaign_pageview_page_created ON CampaignPageViewEvent(pagePath, createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_campaign_pageview_attribution ON CampaignPageViewEvent(utmSource, utmMedium, utmCampaign, createdAt)');

  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS SitePageViewEvent (
      id TEXT PRIMARY KEY NOT NULL, pagePath TEXT NOT NULL,
      referrerHost TEXT NOT NULL DEFAULT '', utmSource TEXT NOT NULL DEFAULT '',
      utmMedium TEXT NOT NULL DEFAULT '', utmCampaign TEXT NOT NULL DEFAULT '',
      utmTerm TEXT NOT NULL DEFAULT '', utmContent TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL
    )
  `);
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_site_pageview_created ON SitePageViewEvent(createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_site_pageview_path_created ON SitePageViewEvent(pagePath, createdAt)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_site_pageview_source_created ON SitePageViewEvent(utmSource, utmMedium, createdAt)');
}
