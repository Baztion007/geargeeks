/**
 * Short-lived cache policy for public catalogue reads.
 *
 * Cloudflare's Workers Cache API makes JSON responses cacheable independently
 * of static-file extension rules. Admin sessions bypass shared cache entirely.
 */
export const PUBLIC_API_EDGE_TTL_SECONDS = 60;
export const PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS = 300;
export const ADMIN_SESSION_COOKIE_NAME = 'gs_admin_token';

export interface PublicApiEdgeCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

function hasAdminSession(cookieHeader: string | null | undefined): boolean {
  return (cookieHeader ?? '')
    .split(';')
    .some((cookie) => cookie.trim().startsWith(`${ADMIN_SESSION_COOKIE_NAME}=`));
}

function getDefaultEdgeCache(): PublicApiEdgeCache | undefined {
  const storage = (globalThis as typeof globalThis & {
    caches?: { default?: PublicApiEdgeCache };
  }).caches;
  return storage?.default;
}

export function getPublicApiCacheHeaders(cookieHeader: string | null | undefined): Record<string, string> {
  if (hasAdminSession(cookieHeader)) {
    return {
      'Cache-Control': 'private, no-store, max-age=0',
      'Cloudflare-CDN-Cache-Control': 'no-store',
    };
  }

  const policy = `public, max-age=${PUBLIC_API_EDGE_TTL_SECONDS}, stale-while-revalidate=${PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS}`;
  return {
    'Cache-Control': policy,
    'Cloudflare-CDN-Cache-Control': policy,
  };
}

/**
 * Cache successful anonymous GET responses by their complete URL, including
 * query parameters. If the Workers Cache API is unavailable (e.g. local
 * development), the handler still works normally with its response headers.
 */
export async function withPublicApiCache(
  request: Request,
  handler: () => Promise<Response>,
  edgeCache: PublicApiEdgeCache | undefined = getDefaultEdgeCache(),
): Promise<Response> {
  const url = new URL(request.url);
  const containsFreeTextSearch = url.searchParams.has('search');
  if (hasAdminSession(request.headers.get('cookie')) || containsFreeTextSearch || !edgeCache) {
    return handler();
  }

  const key = new Request(request.url, { method: 'GET' });
  try {
    const cached = await edgeCache.match(key);
    if (cached) return cached;
  } catch {
    // Cache failures must never take down a public catalogue request.
  }

  const response = await handler();
  const cacheControl = response.headers.get('cache-control')?.toLowerCase() ?? '';
  const explicitlyPrivate = cacheControl.includes('no-store') || cacheControl.includes('private');
  if (response.ok && !explicitlyPrivate) {
    try {
      await edgeCache.put(key, response.clone());
    } catch {
      // Cache write failures are non-fatal; return the fresh database response.
    }
  }
  return response;
}
