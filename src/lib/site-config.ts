export const DEFAULT_SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

/** Normalize the public canonical origin; reject credentials, paths, queries and non-HTTPS origins. */
export function normalizeSiteUrl(value: unknown, fallback = DEFAULT_SITE_URL): string {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash) return fallback;
    return url.origin;
  } catch {
    return fallback;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** Build a same-origin absolute URL for canonical metadata, feeds and structured data. */
export function absoluteSiteUrl(path: string, origin = SITE_URL): string {
  const invalidShape = typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')
    || /[?#]/.test(path) || path.includes(String.fromCharCode(92)) || /%2f|%5c|%2e/i.test(path)
    || [...path].some((character) => character.charCodeAt(0) <= 0x20);
  if (invalidShape) throw new Error('Site URL paths must be safe absolute paths without query, fragment, traversal or encoded separators.');
  let decodedPath: string;
  try { decodedPath = decodeURIComponent(path); } catch { throw new Error('Site URL path contains malformed encoding.'); }
  if (decodedPath.includes(String.fromCharCode(92)) || decodedPath.split('/').some((segment) => segment === '.' || segment === '..')
    || [...decodedPath].some((character) => character.charCodeAt(0) < 0x20 || character.charCodeAt(0) === 0x7f)) {
    throw new Error('Site URL path contains unsafe characters or traversal segments.');
  }
  const normalizedOrigin = normalizeSiteUrl(origin);
  const url = new URL(path, normalizedOrigin);
  if (url.origin !== normalizedOrigin) throw new Error('Site URL path must remain on the configured origin.');
  return url.toString();
}
