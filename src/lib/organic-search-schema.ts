import { db } from '@/lib/db';

let schemaPromise: Promise<void> | null = null;

/** Additive, idempotent storage for Search Console query-to-page performance snapshots. */
export function ensureOrganicSearchSchema(): Promise<void> {
  if (!schemaPromise) schemaPromise = initialize().catch((error) => { schemaPromise = null; throw error; });
  return schemaPromise;
}

async function initialize(): Promise<void> {
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS OrganicSearchPerformance (
      periodStart TEXT NOT NULL,
      periodEnd TEXT NOT NULL,
      query TEXT NOT NULL,
      path TEXT NOT NULL,
      clicks REAL NOT NULL DEFAULT 0,
      impressions REAL NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      position REAL NOT NULL DEFAULT 0,
      importedAt TEXT NOT NULL,
      PRIMARY KEY (periodStart, periodEnd, query, path)
    )
  `);
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_organic_search_performance_period ON OrganicSearchPerformance(periodStart, periodEnd)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_organic_search_performance_query ON OrganicSearchPerformance(query)');
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_organic_search_performance_path ON OrganicSearchPerformance(path)');
}
