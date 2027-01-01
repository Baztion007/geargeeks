/**
 * Cache policy for public catalogue reads.
 *
 * Anonymous visitors may use Cloudflare's shared edge cache. Authenticated
 * admin sessions bypass it so edits and operational checks always see fresh
 * database state. Browser caching remains disabled to keep changes visible
 * promptly after the short edge TTL expires.
 */
export const PUBLIC_API_EDGE_TTL_SECONDS = 60;
export const PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS = 300;
export const ADMIN_SESSION_COOKIE_NAME = 'gs_admin_token';

export function getPublicApiCacheHeaders(cookieHeader: string | null | undefined): Record<string, string> {
  const hasAdminSession = (cookieHeader ?? '')
    .split(';')
    .some((cookie) => cookie.trim().startsWith(`${ADMIN_SESSION_COOKIE_NAME}=`));

  if (hasAdminSession) {
    return {
      'Cache-Control': 'private, no-store, max-age=0',
      'Cloudflare-CDN-Cache-Control': 'no-store',
    };
  }

  return {
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Cloudflare-CDN-Cache-Control': `public, max-age=${PUBLIC_API_EDGE_TTL_SECONDS}, stale-while-revalidate=${PUBLIC_API_STALE_WHILE_REVALIDATE_SECONDS}`,
  };
}
