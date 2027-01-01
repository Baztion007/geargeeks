import { db } from '@/lib/db';

let schemaPromise: Promise<void> | null = null;

/** Additive, idempotent storage for genuine Search Console URL Inspection snapshots. */
export function ensureIndexationSchema(): Promise<void> {
  if (!schemaPromise) schemaPromise = initialize().catch((error) => { schemaPromise = null; throw error; });
  return schemaPromise;
}

async function initialize(): Promise<void> {
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS SearchIndexInspection (
      path TEXT PRIMARY KEY NOT NULL,
      coverageState TEXT NOT NULL DEFAULT '',
      verdict TEXT NOT NULL DEFAULT '',
      indexingState TEXT NOT NULL DEFAULT '',
      robotsTxtState TEXT NOT NULL DEFAULT '',
      pageFetchState TEXT NOT NULL DEFAULT '',
      lastCrawlTime TEXT NOT NULL DEFAULT '',
      googleCanonical TEXT NOT NULL DEFAULT '',
      userCanonical TEXT NOT NULL DEFAULT '',
      sitemap TEXT NOT NULL DEFAULT '',
      inspectedAt TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'search-console'
    )
  `);
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_search_index_inspection_status ON SearchIndexInspection(coverageState)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_search_index_inspection_date ON SearchIndexInspection(inspectedAt)');
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS SearchIndexInspectionHistory (
      snapshotId TEXT PRIMARY KEY NOT NULL,
      path TEXT NOT NULL,
      status TEXT NOT NULL,
      coverageState TEXT NOT NULL DEFAULT '',
      verdict TEXT NOT NULL DEFAULT '',
      indexingState TEXT NOT NULL DEFAULT '',
      robotsTxtState TEXT NOT NULL DEFAULT '',
      pageFetchState TEXT NOT NULL DEFAULT '',
      lastCrawlTime TEXT NOT NULL DEFAULT '',
      googleCanonical TEXT NOT NULL DEFAULT '',
      userCanonical TEXT NOT NULL DEFAULT '',
      sitemap TEXT NOT NULL DEFAULT '',
      inspectedAt TEXT NOT NULL,
      importedAt TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'search-console'
    )
  `);
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_search_index_history_path_date ON SearchIndexInspectionHistory(path, inspectedAt DESC)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_search_index_history_status ON SearchIndexInspectionHistory(status)');
}
