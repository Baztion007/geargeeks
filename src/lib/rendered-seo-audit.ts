export interface RenderedSeoAuditInput {
  url: string;
  status: number;
  contentType: string;
  html: string;
  xRobotsTag?: string;
  expectedIndexable?: boolean;
  canonicalOrigin?: string;
}
export interface RenderedSeoAuditResult {
  url: string; title: string; description: string; canonical: string; noindex: boolean;
  h1Count: number; internalLinks: string[]; validStructuredData: number; issues: string[];
}
function decodeHtml(value: string): string {
  return value.replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&#x2f;/gi, '/');
}
function attributes(tag: string): Record<string, string> {
  const result: Record<string, string> = {};
  const expression = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const match of tag.matchAll(expression)) result[match[1].toLowerCase()] = decodeHtml(match[2] ?? match[3] ?? match[4] ?? '');
  return result;
}
function findTag(html: string, tagName: string): string[] {
  return [...html.matchAll(new RegExp('<' + tagName + '\\b[^>]*>', 'gi'))].map((match) => match[0]);
}
function findMetaContent(html: string, name: string): string {
  for (const tag of findTag(html, 'meta')) {
    const attr = attributes(tag);
    if ((attr.name ?? '').toLowerCase() === name.toLowerCase()) return attr.content ?? '';
  }
  return '';
}
function normalizedPath(value: string, origin: string): string | null {
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || url.username || url.password || url.search || url.hash) return null;
    let path = decodeURIComponent(url.pathname);
    if (path.includes('\\') || path.split('/').some((segment) => segment === '.' || segment === '..')) return null;
    if (path !== '/') path = path.replace(/\/+$/, '');
    return path || '/';
  } catch { return null; }
}
export function auditRenderedSeoPage(input: RenderedSeoAuditInput): RenderedSeoAuditResult {
  const issues: string[] = [];
  let origin = '';
  let canonicalOrigin = '';
  try { origin = new URL(input.url).origin; } catch { issues.push('Requested URL is invalid.'); }
  try { canonicalOrigin = new URL(input.canonicalOrigin || input.url).origin; } catch { issues.push('Canonical origin is invalid.'); }
  if (input.status !== 200) issues.push('Expected HTTP 200 but received ' + input.status + '.');
  if (!input.contentType.toLowerCase().includes('text/html')) issues.push('Response is not served as HTML.');
  const titleMatch = input.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtml(titleMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) : '';
  const description = findMetaContent(input.html, 'description');
  if (!title) issues.push('Rendered HTML has no title element.');
  if (!description) issues.push('Rendered HTML has no meta description.');
  if (title.length > 60) issues.push('Rendered title exceeds 60 characters (' + title.length + ').');
  if (/(?:\\s*[|—-]\\s*GearGeekz){2,}$/i.test(title)) issues.push('Rendered title repeats the GearGeekz site suffix.');
  if (description && description.length < 70) issues.push('Meta description is shorter than 70 characters (' + description.length + ').');
  if (description.length > 160) issues.push('Meta description exceeds 160 characters (' + description.length + ').');
  let canonical = '';
  for (const tag of findTag(input.html, 'link')) {
    const attr = attributes(tag);
    if ((attr.rel ?? '').toLowerCase().split(/\s+/).includes('canonical')) { canonical = attr.href ?? ''; break; }
  }
  if (!canonical) issues.push('Rendered HTML has no canonical link.');
  else if (!canonicalOrigin || normalizedPath(canonical, canonicalOrigin) !== normalizedPath(new URL(input.url).pathname, canonicalOrigin)) issues.push('Canonical URL is not a same-origin self-canonical.');
  const robots = [findMetaContent(input.html, 'robots'), findMetaContent(input.html, 'googlebot'), input.xRobotsTag ?? ''].join(',').toLowerCase();
  const noindex = /(^|[\s,])noindex([\s,]|$)/.test(robots);
  if (input.expectedIndexable === true && noindex) issues.push('Indexable page is blocked by a noindex directive.');
  if (input.expectedIndexable === false && !noindex) issues.push('Page excluded by the indexability policy is missing noindex.');
  const h1Count = findTag(input.html, 'h1').length;
  if (h1Count !== 1) issues.push('Expected exactly one rendered H1; found ' + h1Count + '.');
  const internalLinks = new Set<string>();
  for (const tag of findTag(input.html, 'a')) {
    const href = attributes(tag).href;
    if (!href || /^(?:mailto:|tel:|javascript:|data:)/i.test(href) || href.startsWith('#')) continue;
    const path = normalizedPath(href, origin);
    if (path) internalLinks.add(path);
  }
  let validStructuredData = 0;
  for (const match of input.html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attr = attributes('<script ' + match[1] + '>');
    if ((attr.type ?? '').toLowerCase() !== 'application/ld+json') continue;
    try { JSON.parse(match[2].replace(/^\s*<!--|-->\s*$/g, '').trim()); validStructuredData++; }
    catch { issues.push('A JSON-LD script contains invalid JSON.'); }
  }
  return { url: input.url, title, description, canonical, noindex, h1Count, internalLinks: [...internalLinks], validStructuredData, issues };
}
export function findUnreachableSitemapPaths(rootPath: string, sitemapPaths: string[], linksByPath: Map<string, string[]>): string[] {
  const reachable = new Set<string>();
  const queue = [rootPath];
  while (queue.length) {
    const current = queue.shift()!;
    if (reachable.has(current)) continue;
    reachable.add(current);
    for (const target of linksByPath.get(current) ?? []) if (!reachable.has(target)) queue.push(target);
  }
  return sitemapPaths.filter((path) => !reachable.has(path));
}
