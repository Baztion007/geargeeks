import { describe, expect, test } from 'bun:test';
import {
  ADMIN_SESSION_COOKIE_NAME,
  getPublicApiCacheHeaders,
  PUBLIC_API_EDGE_TTL_SECONDS,
  PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS,
} from './public-api-cache';

describe('public API edge cache policy', () => {
  test('allows short Cloudflare edge caching for anonymous public reads', () => {
    const headers = getPublicApiCacheHeaders(null);
    expect(headers['Cache-Control']).toBe('public, max-age=0, must-revalidate');
    expect(headers['Cloudflare-CDN-Cache-Control']).toBe(
      `public, max-age=${PUBLIC_API_EDGE_TTL_SECONDS}, stale-while-revalidate=${PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS}`,
    );
  });

  test('bypasses shared caching for authenticated admin sessions', () => {
    const headers = getPublicApiCacheHeaders(`theme=dark; ${ADMIN_SESSION_COOKIE_NAME}=session-token`);
    expect(headers['Cache-Control']).toBe('private, no-store, max-age=0');
    expect(headers['Cloudflare-CDN-Cache-Control']).toBe('no-store');
  });

  test('does not mistake unrelated analytics or preference cookies for admin sessions', () => {
    const headers = getPublicApiCacheHeaders('_ga=analytics; theme=dark');
    expect(headers['Cache-Control']).toBe('public, max-age=0, must-revalidate');
  });

  test('matches the admin cookie name exactly', () => {
    const headers = getPublicApiCacheHeaders('not_gs_admin_token=value');
    expect(headers['Cloudflare-CDN-Cache-Control']).toContain('max-age=60');
  });
});
