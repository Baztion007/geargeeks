import { NextResponse } from 'next/server';
import { testConnection, db } from '@/lib/db';
import { getLastAutoSeedError } from '@/lib/auto-seed';

/**
 * GET /api/db-status — Lightweight database connection status check.
 *
 * Returns a simple, structured response that the frontend can use to
 * determine if the database is reachable and has data.
 *
 * This is separate from /api/health and /api/debug — it's designed
 * for the frontend to call and show actionable error messages.
 */
export async function GET() {
  const dbUrl = process.env.DATABASE_URL || 'NOT SET';
  const hasAuthToken = !!process.env.DATABASE_AUTH_TOKEN;
  const isFileDb = dbUrl.startsWith('file:');
  const isTurso = !isFileDb && dbUrl !== 'NOT SET';

  // Test the actual connection
  const connTest = await testConnection();

  const status: Record<string, unknown> = {
    connected: connTest.ok,
    databaseType: isFileDb ? 'local' : isTurso ? 'turso' : 'unknown',
    latencyMs: connTest.latencyMs,
  };

  if (!connTest.ok) {
    // Connection failed — provide specific, actionable error info
    const errorMsg = connTest.error || 'Unknown error';
    const is401 = errorMsg.includes('401') || errorMsg.includes('Unauthorized');
    const is403 = errorMsg.includes('403') || errorMsg.includes('Forbidden');
    const isNetwork = errorMsg.includes('ECONNREFUSED') || errorMsg.includes('fetch failed') ||
      errorMsg.includes('ENOTFOUND') || errorMsg.includes('timeout');

    status['errorType'] = is401 ? 'auth' : is403 ? 'forbidden' : isNetwork ? 'network' : 'unknown';

    if (is401 || is403) {
      status['action'] = 'update_token';
      status['message'] = 'Database service is temporarily unavailable.';
      status['tokenStatus'] = hasAuthToken ? 'set_but_invalid' : 'not_set';
    } else if (isNetwork) {
      status['action'] = 'check_url';
      status['message'] = 'Database service is temporarily unavailable.';
    } else {
      status['action'] = 'check_config';
      status['message'] = 'Database service is temporarily unavailable.';
    }

    return NextResponse.json(status, {
      status: 503,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  }

  // Connection is OK — check if we have data
  try {
    const productCount = await db.product.count();
    status['hasData'] = productCount > 0;
    status['productCount'] = productCount;

    if (productCount === 0) {
      status['action'] = 'seed';
      status['instructions'] = 'Database is connected but empty. The auto-seed should populate it on the next request, or visit /api/seed to seed manually.';
    }
  } catch (e) {
    status['hasData'] = false;
    status['action'] = 'seed';
    status['message'] = 'Database service is temporarily unavailable.';
  }

  return NextResponse.json(status, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
