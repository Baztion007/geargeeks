import { describe, expect, test } from 'bun:test';
import {
  ADMIN_SESSION_COOKIE_NAME,
  getPublicApiCacheHeaders,
  withPublicApiCache,
  PUBLIC_API_EDGE_TTL_SECONDS,
  PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS,
  type PublicApiEdgeCache,
} from './public-api-cache';

function createMemoryCache(): PublicApiEdgeCache {
  const entries = new Map<string, Response>();
  return {
    async match(request) {
      const response = entries.get(request.url);
      return response?.clone();
    },
    async put(request, response) {
      entries.set(request.url, response.clone());
    },
  };
}

describe('public API edge cache policy', () => {
  test('sets a short public cache lifetime with stale-while-revalidate', () => {
    const headers = getPublicApiCacheHeaders(null);
    const expected = `public, max-age=${PUBLIC_API_EDGE_TTL_SECONDS}, stale-while-revalidate=${PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS}`;
    expect(headers['Cache-Control']).toBe(expected);
    expect(headers['Cloudflare-CDN-Cache-Control']).toBe(expected);
  });

  test('marks authenticated admin responses private and non-cacheable', () => {
    const headers = getPublicApiCacheHeaders(`theme=dark; ${ADMIN_SESSION_COOKIE_NAME}=session-token`);
    expect(headers['Cache-Control']).toBe('private, no-store, max-age=0');
    expect(headers['Cloudflare-CDN-Cache-Control']).toBe('no-store');
  });

  test('does not mistake analytics or preference cookies for admin sessions', () => {
    expect(getPublicApiCacheHeaders('_ga=analytics; theme=dark')['Cache-Control']).toContain('public');
  });

  test('caches anonymous successful responses by full URL and serves cache hits', async () => {
    const cache = createMemoryCache();
    let calls = 0;
    const request = new Request('https://geargeekz.ridgepix.workers.dev/api/products?category=travel&limit=20');
    const handler = async () => {
      calls += 1;
      return new Response(JSON.stringify({ products: [{ slug: 'sample' }] }), {
        headers: getPublicApiCacheHeaders(null),
      });
    };
    const first = await withPublicApiCache(request, handler, cache);
    const second = await withPublicApiCache(request, handler, cache);
    expect(await first.json()).toEqual({ products: [{ slug: 'sample' }] });
    expect(await second.json()).toEqual({ products: [{ slug: 'sample' }] });
    expect(calls).toBe(1);
  });

  test('keeps query variants separate in the edge cache', async () => {
    const cache = createMemoryCache();
    let calls = 0;
    const handler = async () => new Response(String(++calls), { headers: getPublicApiCacheHeaders(null) });
    const base = 'https://geargeekz.ridgepix.workers.dev/api/products';
    await withPublicApiCache(new Request(`${base}?limit=10`), handler, cache);
    await withPublicApiCache(new Request(`${base}?limit=20`), handler, cache);
    expect(calls).toBe(2);
  });

  test('does not cache free-text search requests', async () => {
    const cache = createMemoryCache();
    let calls = 0;
    const request = new Request('https://geargeekz.ridgepix.workers.dev/api/products?search=personal+query');
    const handler = async () => new Response(String(++calls), { headers: getPublicApiCacheHeaders(null) });
    await withPublicApiCache(request, handler, cache);
    await withPublicApiCache(request, handler, cache);
    expect(calls).toBe(2);
  });

  test('never reads or writes the shared cache for an admin session', async () => {
    const cache = createMemoryCache();
    let calls = 0;
    const request = new Request('https://geargeekz.ridgepix.workers.dev/api/products', {
      headers: { Cookie: `${ADMIN_SESSION_COOKIE_NAME}=secret` },
    });
    const handler = async () => new Response(String(++calls));
    await withPublicApiCache(request, handler, cache);
    await withPublicApiCache(request, handler, cache);
    expect(calls).toBe(2);
  });

  test('does not cache successful responses explicitly marked no-store', async () => {
    const cache = createMemoryCache();
    let calls = 0;
    const request = new Request('https://geargeekz.ridgepix.workers.dev/api/blog');
    const handler = async () => {
      calls += 1;
      return new Response('empty fallback', { headers: { 'Cache-Control': 'no-store, max-age=0' } });
    };
    await withPublicApiCache(request, handler, cache);
    await withPublicApiCache(request, handler, cache);
    expect(calls).toBe(2);
  });

  test('does not cache failed responses', async () => {
    const cache = createMemoryCache();
    let calls = 0;
    const request = new Request('https://geargeekz.ridgepix.workers.dev/api/products');
    const handler = async () => {
      calls += 1;
      return new Response('temporary failure', { status: 503 });
    };
    await withPublicApiCache(request, handler, cache);
    await withPublicApiCache(request, handler, cache);
    expect(calls).toBe(2);
  });
});
