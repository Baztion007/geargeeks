import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
export interface PersistentRateLimitPolicy { namespace: string; limit: number; windowMs: number; }
export interface RateLimitDecision { allowed: boolean; remaining: number; retryAfterSeconds: number; }
let schemaReady: Promise<void> | null = null;
let cleanupCounter = 0;
async function ensureRateLimitSchema(): Promise<void> {
  if (!schemaReady) schemaReady = db.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS ApiRequestRateLimit (bucketKey TEXT PRIMARY KEY, requestCount INTEGER NOT NULL, windowStart INTEGER NOT NULL, expiresAt INTEGER NOT NULL)').then(() => undefined).catch((error) => { schemaReady = null; throw error; });
  await schemaReady;
}
function clampInteger(value: number, fallback: number, minimum: number, maximum: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(maximum, Math.max(minimum, Math.floor(value)));
}
export function getRateLimitDecision(requestCount: number, limit: number, windowStart: number, now: number, windowMs: number): RateLimitDecision {
  const safeLimit = clampInteger(limit, 1, 1, 100000);
  const safeCount = clampInteger(requestCount, safeLimit + 1, 0, 1000000000);
  const retryAfterSeconds = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
  return { allowed: safeCount <= safeLimit, remaining: Math.max(0, safeLimit - safeCount), retryAfterSeconds };
}
/** Use Cloudflare's trusted client-IP header; never trust arbitrary X-Forwarded-For chains. */
export function getClientIp(request: NextRequest): string {
  const candidate = request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'unknown';
  const normalized = candidate.trim();
  return normalized && normalized.length <= 128 && !/[\u0000-\u001f\u007f]/.test(normalized) ? normalized : 'unknown';
}
async function hashIdentity(namespace: string, identity: string): Promise<string> {
  const secret = process.env.RATE_LIMIT_SECRET || process.env.ADMIN_SESSION_SECRET || process.env.DATABASE_AUTH_TOKEN || (process.env.NODE_ENV === 'production' ? '' : 'geargeekz-local-development-rate-limit-key');
  if (!secret) throw new Error('A secret is required to derive private rate-limit identities');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(namespace + ':' + identity));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return namespace + ':' + hex;
}
/** Atomically increments a fixed-window counter in Turso/SQLite. Raw IPs are not retained. */
export async function consumePersistentRateLimit(namespace: string, identity: string, policy: Pick<PersistentRateLimitPolicy, 'limit' | 'windowMs'>, now = Date.now()): Promise<RateLimitDecision> {
  const safeNamespace = /^[a-z0-9:_-]{1,48}$/i.test(namespace) ? namespace : 'request';
  const limit = clampInteger(policy.limit, 1, 1, 100000);
  const windowMs = clampInteger(policy.windowMs, 60000, 1000, 86400000);
  const bucketKey = await hashIdentity(safeNamespace, identity || 'unknown');
  await ensureRateLimitSchema();
  const sql = 'INSERT INTO ApiRequestRateLimit (bucketKey, requestCount, windowStart, expiresAt) VALUES (?, 1, ?, ?) ' +
    'ON CONFLICT(bucketKey) DO UPDATE SET ' +
    'requestCount = CASE WHEN ApiRequestRateLimit.windowStart + ? <= ? THEN 1 ELSE ApiRequestRateLimit.requestCount + 1 END, ' +
    'windowStart = CASE WHEN ApiRequestRateLimit.windowStart + ? <= ? THEN excluded.windowStart ELSE ApiRequestRateLimit.windowStart END, ' +
    'expiresAt = CASE WHEN ApiRequestRateLimit.windowStart + ? <= ? THEN excluded.expiresAt ELSE ApiRequestRateLimit.expiresAt END ' +
    'RETURNING requestCount, windowStart';
  const rows = await db.$queryRaw<Array<{ requestCount: number; windowStart: number }>>(sql, bucketKey, now, now + windowMs, windowMs, now, windowMs, now, windowMs, now);
  const row = rows[0];
  if (!row) throw new Error('Rate-limit counter did not return an updated row');
  const decision = getRateLimitDecision(Number(row.requestCount), limit, Number(row.windowStart), now, windowMs);
  cleanupCounter += 1;
  if (cleanupCounter % 100 === 0) void db.$executeRawUnsafe('DELETE FROM ApiRequestRateLimit WHERE expiresAt < ?', now).catch(() => undefined);
  return decision;
}
/** Returns a 429/503 response when blocked; null means the request may continue. */
export async function enforcePersistentRateLimit(request: NextRequest, policy: PersistentRateLimitPolicy): Promise<NextResponse | null> {
  try {
    const decision = await consumePersistentRateLimit(policy.namespace, getClientIp(request), policy);
    if (decision.allowed) return null;
    return NextResponse.json({ success: false, error: 'Too many requests. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(decision.retryAfterSeconds), 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ success: false, error: 'Request protection is temporarily unavailable. Please try again shortly.' }, { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });
  }
}
