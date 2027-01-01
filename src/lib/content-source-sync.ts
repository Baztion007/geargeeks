export type ContentEntity = 'product' | 'article';
export type ContentSyncStatus = 'in-sync' | 'source-newer' | 'source-only' | 'database-only' | 'conflict';

export interface ContentSyncRecord {
  slug: string;
  title: string;
  sourceUpdatedAt?: string;
  databaseUpdatedAt?: string;
  sourceHash: string;
  databaseHash: string;
  sourceManaged?: boolean;
  contentOrigin?: string;
}
export interface ContentSyncFinding extends ContentSyncRecord {
  entity: ContentEntity;
  status: ContentSyncStatus;
  changedFields: string[];
  protectedFromAutomaticOverwrite: boolean;
  contentOrigin?: string;
}
const MANAGED_FIELDS: Record<ContentEntity, string[]> = {
  product: ['title','image','gallery','excerpt','category','categorySlug','subcategory','brand','brandSlug','features','pros','cons','asin','merchant','tags','authorSlug','reviewStatus','bestFor','summary','fullReview','whoIsItFor','whoShouldSkip','specifications','relatedProducts','modelIdentifier','researchSources'],
  article: ['title','excerpt','image','category','content','authorSlug','tags','sources','readingTime'],
};
function stable(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value as Record<string, unknown>).sort().map(k => JSON.stringify(k)+':'+stable((value as Record<string, unknown>)[k])).join(',') + '}';
  return JSON.stringify(value ?? null) ?? 'null';
}
export function contentFingerprint(record: Record<string, unknown>, entity: ContentEntity): string {
  const payload = MANAGED_FIELDS[entity].map(field => field + ':' + stable(record[field])).join('|');
  // Deterministic, non-cryptographic change detector; never used for security.
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) hash = Math.imul(hash ^ payload.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
export function buildContentSyncFinding(input: {
  entity: ContentEntity;
  slug: string;
  source: Record<string, unknown>;
  database: Record<string, unknown> | null;
  sourceManaged: boolean;
}): ContentSyncFinding {
  const { entity, slug, source, database, sourceManaged } = input;
  const sourceHash = contentFingerprint(source, entity);
  const databaseHash = database ? contentFingerprint(database, entity) : '';
  const changedFields = database ? MANAGED_FIELDS[entity].filter(field => stable(source[field]) !== stable(database[field])) : [...MANAGED_FIELDS[entity]];
  const status: ContentSyncStatus = !database ? 'source-only' : !changedFields.length ? 'in-sync' : sourceManaged ? 'source-newer' : 'conflict';
  return {
    entity, slug, title: String(source.title ?? database?.title ?? slug),
    sourceUpdatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : undefined,
    databaseUpdatedAt: typeof database?.updatedAt === 'string' ? database.updatedAt : undefined,
    sourceHash, databaseHash, status, changedFields,
    protectedFromAutomaticOverwrite: !!database && !sourceManaged && changedFields.length > 0,
  };
}
export function buildContentSyncReport(input: {
  products: Array<Record<string, unknown>>;
  databaseProducts: Array<Record<string, unknown>>;
  articles: Array<Record<string, unknown>>;
  databaseArticles: Array<Record<string, unknown>>;
  managedProductSlugs?: string[];
  managedArticleSlugs?: string[];
}): ContentSyncFinding[] {
  const products = new Map(input.databaseProducts.map(row => [String(row.slug), row]));
  const articles = new Map(input.databaseArticles.map(row => [String(row.slug), row]));
  const managedProducts = new Set(input.managedProductSlugs ?? []);
  const managedArticles = new Set(input.managedArticleSlugs ?? []);
  const sourceProductSlugs = new Set(input.products.map(row => String(row.slug)));
  const sourceArticleSlugs = new Set(input.articles.map(row => String(row.slug)));
  const databaseOnly = (entity: ContentEntity, row: Record<string, unknown>): ContentSyncFinding => ({
    entity,
    slug: String(row.slug ?? ''),
    title: String(row.title ?? row.slug ?? 'Untitled database record'),
    sourceHash: '',
    databaseHash: contentFingerprint(row, entity),
    status: 'database-only',
    changedFields: MANAGED_FIELDS[entity].filter(field => row[field] !== undefined),
    protectedFromAutomaticOverwrite: true,
    contentOrigin: typeof row.contentOrigin === 'string' ? row.contentOrigin : 'legacy',
  });
  const findings = [
    ...input.products.map(source => {
      const database = products.get(String(source.slug)) ?? null;
      const finding = buildContentSyncFinding({ entity: 'product', slug: String(source.slug), source, database, sourceManaged: managedProducts.has(String(source.slug)) });
      return { ...finding, contentOrigin: typeof database?.contentOrigin === 'string' ? database.contentOrigin : database ? 'legacy' : undefined };
    }),
    ...input.articles.map(source => {
      const database = articles.get(String(source.slug)) ?? null;
      const finding = buildContentSyncFinding({ entity: 'article', slug: String(source.slug), source, database, sourceManaged: managedArticles.has(String(source.slug)) });
      return { ...finding, contentOrigin: typeof database?.contentOrigin === 'string' ? database.contentOrigin : database ? 'legacy' : undefined };
    }),
    ...input.databaseProducts.filter(row => !sourceProductSlugs.has(String(row.slug))).map(row => databaseOnly('product', row)),
    ...input.databaseArticles.filter(row => !sourceArticleSlugs.has(String(row.slug))).map(row => databaseOnly('article', row)),
  ];
  return findings.sort((a, b) => {
    const priority: Record<ContentSyncStatus, number> = { conflict: 0, 'database-only': 1, 'source-newer': 2, 'source-only': 3, 'in-sync': 4 };
    return priority[a.status] - priority[b.status] || a.entity.localeCompare(b.entity) || a.slug.localeCompare(b.slug);
  });
}
export function getSafeContentSyncPatch(source: Record<string, unknown>, entity: ContentEntity, overriddenFields: string[] = []): Record<string, unknown> {
  const blocked = new Set(overriddenFields);
  const patch: Record<string, unknown> = {};
  for (const field of MANAGED_FIELDS[entity]) if (!blocked.has(field) && source[field] !== undefined) patch[field] = source[field];
  return patch;
}
