import { db } from '@/lib/db';

let schemaPromise: Promise<void> | null = null;

/** Additive state table for admin-only growth work tracking. */
export function ensureGrowthOperationsSchema(): Promise<void> {
  if (!schemaPromise) schemaPromise = initialize().catch((error) => { schemaPromise = null; throw error; });
  return schemaPromise;
}
async function initialize(): Promise<void> {
  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS GrowthActionState (
      actionId TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'open',
      updatedAt TEXT NOT NULL
    )
  `);
  await db.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_growth_action_state_updated ON GrowthActionState(updatedAt)');
}
