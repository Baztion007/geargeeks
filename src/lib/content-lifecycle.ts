import type { BlogPost, BuyingGuide, Product } from '@/lib/types';

export type ContentRefreshEntity = 'product' | 'guide' | 'article';
export interface ContentRefreshItem {
  path: string;
  slug: string;
  title: string;
  entity: ContentRefreshEntity;
  priority: number;
  reason: string;
  evidence: string[];
  recommendedAction: string;
}
const DAY = 86400000;
const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
function parseDate(value: unknown): number | null {
  const text = clean(value);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(text)) return null;
  const date = new Date(text + 'T00:00:00.000Z');
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text ? null : date.getTime();
}
function sourceFindings(sources: unknown, now: number) {
  if (!Array.isArray(sources)) return { stale: 0, invalid: 0, missing: true };
  let stale = 0, invalid = 0;
  for (const source of sources) {
    if (!source || typeof source !== 'object') { invalid++; continue; }
    const row = source as Record<string, unknown>;
    const url = clean(row.url);
    let safe = false;
    try { const parsed = new URL(url); safe = parsed.protocol === 'https:' && !parsed.username && !parsed.password; } catch { /* invalid */ }
    if (!clean(row.label) || !safe) invalid++;
    const accessed = parseDate(row.accessedAt);
    if (row.accessedAt && accessed === null) invalid++;
    if (accessed !== null && now - accessed > 365 * DAY) stale++;
  }
  return { stale, invalid, missing: sources.length === 0 };
}
function add(
  output: ContentRefreshItem[], input: { path: string; slug: string; title: string; entity: ContentRefreshEntity; updatedAt: unknown; sources: unknown; now: number },
) {
  const updated = parseDate(input.updatedAt);
  const ageDays = updated === null ? null : Math.floor((input.now - updated) / DAY);
  const source = sourceFindings(input.sources, input.now);
  const reasons: string[] = [];
  if (ageDays === null) reasons.push('Content update date is missing or invalid.');
  else if (ageDays > 365) reasons.push('Content has not been reviewed for ' + ageDays + ' days.');
  if (source.missing) reasons.push('No source references are recorded.');
  if (source.stale) reasons.push(source.stale + ' source reference(s) have not been rechecked for over a year.');
  if (source.invalid) reasons.push(source.invalid + ' source reference(s) need URL, label or date correction.');
  if (!reasons.length) return;
  const priority = Math.min(96, 45 + (ageDays === null ? 18 : Math.min(25, Math.floor(ageDays / 30))) + source.stale * 5 + source.invalid * 8 + (source.missing ? 10 : 0));
  output.push({
    path: input.path, slug: input.slug, title: input.title, entity: input.entity, priority,
    reason: reasons.join(' '), evidence: [
      'Last recorded content update: ' + (clean(input.updatedAt) || 'not recorded'),
      'Source references: ' + (Array.isArray(input.sources) ? input.sources.length : 0),
      'Stale source references: ' + source.stale,
      'Invalid source references: ' + source.invalid,
    ],
    recommendedAction: 'Recheck model-specific facts, compatibility, specifications and every cited source. Update the content only when the underlying information has changed; never change the date merely to appear fresh.',
  });
}
export function buildContentRefreshQueue(input: {
  products: Product[]; guides: BuyingGuide[]; posts: BlogPost[]; generatedAt?: string;
}): ContentRefreshItem[] {
  const now = Date.parse(input.generatedAt ?? new Date().toISOString());
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const output: ContentRefreshItem[] = [];
  for (const product of input.products) add(output, {
    path: '/products/' + product.slug, slug: product.slug, title: product.title, entity: 'product',
    updatedAt: product.updatedAt, sources: product.researchSources, now: safeNow,
  });
  for (const guide of input.guides) add(output, {
    path: '/guides/' + guide.slug, slug: guide.slug, title: guide.title, entity: 'guide',
    updatedAt: guide.updatedAt, sources: guide.sources, now: safeNow,
  });
  for (const post of input.posts) add(output, {
    path: '/blog/' + post.slug, slug: post.slug, title: post.title, entity: 'article',
    updatedAt: post.updatedAt, sources: post.sources, now: safeNow,
  });
  return output.sort((a, b) => b.priority - a.priority || a.path.localeCompare(b.path));
}
