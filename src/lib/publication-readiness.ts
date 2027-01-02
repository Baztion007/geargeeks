import type { BlogPost, BuyingGuide, Product } from '@/lib/types';
import { buildCatalogueQualityReport, type CatalogueBrandRecord, type CatalogueCategoryRecord } from '@/lib/catalogue-quality';
import { buildEditorialEvidenceReport } from '@/lib/editorial-evidence';

export type PublicationIssue = {
  id: string; entity: 'product' | 'guide' | 'article' | 'category' | 'brand';
  slug: string; title: string; severity: 'error' | 'warning'; code: string; message: string;
  action: string; blocksIndexation: boolean;
};
export interface PublicationReadinessReport {
  generatedAt: string;
  totals: { entities: number; ready: number; needsWork: number; errors: number; warnings: number; indexationBlockers: number; products: number; guides: number; articles: number };
  score: number;
  issues: PublicationIssue[];
  byEntity: Record<string, { errors: number; warnings: number; affected: number }>;
}
const productPath = (slug: string) => '/products/' + slug;
const issueAction = (code: string, entity: PublicationIssue['entity']) => {
  if (code.includes('unsupported') || code.includes('hands-on')) return 'Rewrite the claim to describe documented desk research accurately; do not imply physical testing.';
  if (code.includes('affiliate') || code.includes('asin') || code.includes('amazon-search')) return 'Verify the exact product, model and destination. Replace a search fallback only after confirming the matching item.';
  if (code.includes('source') || code.includes('research')) return 'Add and classify reliable references, record the claims they support, and verify access dates.';
  if (code.includes('image')) return 'Add a valid product or category image asset and confirm it loads.';
  if (code.includes('category') || code.includes('brand') || code.includes('related')) return 'Repair the catalogue relationship using an existing, verified entity.';
  if (code.includes('title') || code.includes('excerpt') || code.includes('summary') || code.includes('content')) return 'Improve the page with specific, useful information rather than filler or keyword repetition.';
  return entity === 'article' || entity === 'guide' ? 'Review the editorial page for completeness, factual support and reader usefulness.' : 'Review the affected catalogue record and correct the underlying data.';
};
export function buildPublicationReadinessReport(input: {
  products: Product[]; categories: CatalogueCategoryRecord[]; brands: CatalogueBrandRecord[];
  guides: BuyingGuide[]; posts: BlogPost[]; generatedAt?: string;
}): PublicationReadinessReport {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const catalogue = buildCatalogueQualityReport({ products: input.products, categories: input.categories, brands: input.brands, generatedAt });
  const editorial = buildEditorialEvidenceReport({ products: input.products, guides: input.guides, posts: input.posts, generatedAt });
  const titles = new Map<string, string>();
  for (const p of input.products) titles.set('product:' + p.slug, p.title);
  for (const g of input.guides) titles.set('guide:' + g.slug, g.title);
  for (const p of input.posts) titles.set('article:' + p.slug, p.title);
  for (const c of input.categories) titles.set('category:' + c.slug, c.name);
  for (const b of input.brands) titles.set('brand:' + b.slug, b.name);
  const issues: PublicationIssue[] = [];
  for (const item of catalogue.issues) {
    const entity = item.entity as PublicationIssue['entity'];
    const id = [entity, item.slug, item.code].join(':');
    issues.push({ id, entity, slug: item.slug, title: titles.get(entity + ':' + item.slug) ?? item.slug, severity: item.severity, code: item.code, message: item.message, action: issueAction(item.code, entity), blocksIndexation: item.severity === 'error' });
  }
  for (const item of editorial.issues) {
    const entity = item.entity;
    const id = [entity, item.slug, item.code].join(':');
    if (issues.some((existing) => existing.id === id)) continue;
    issues.push({ id, entity, slug: item.slug, title: titles.get(entity + ':' + item.slug) ?? item.slug, severity: item.severity, code: item.code, message: item.message, action: issueAction(item.code, entity), blocksIndexation: item.severity === 'error' });
  }
  const uniqueEntities = new Set([
    ...input.products.map((x) => 'product:' + x.slug), ...input.guides.map((x) => 'guide:' + x.slug),
    ...input.posts.map((x) => 'article:' + x.slug), ...input.categories.map((x) => 'category:' + x.slug),
    ...input.brands.map((x) => 'brand:' + x.slug),
  ]);
  const affected = new Set(issues.map((x) => x.entity + ':' + x.slug));
  const errors = issues.filter((x) => x.severity === 'error').length;
  const warnings = issues.filter((x) => x.severity === 'warning').length;
  const byEntity: PublicationReadinessReport['byEntity'] = {};
  for (const entity of ['product', 'guide', 'article', 'category', 'brand']) {
    const rows = issues.filter((x) => x.entity === entity);
    byEntity[entity] = { errors: rows.filter((x) => x.severity === 'error').length, warnings: rows.filter((x) => x.severity === 'warning').length, affected: new Set(rows.map((x) => x.slug)).size };
  }
  const score = uniqueEntities.size ? Math.max(0, Math.round(100 * (uniqueEntities.size - affected.size) / uniqueEntities.size)) : 100;
  return {
    generatedAt, score,
    totals: { entities: uniqueEntities.size, ready: uniqueEntities.size - affected.size, needsWork: affected.size, errors, warnings, indexationBlockers: issues.filter((x) => x.blocksIndexation).length, products: input.products.length, guides: input.guides.length, articles: input.posts.length },
    issues: issues.sort((a, b) => (a.severity === b.severity ? a.entity.localeCompare(b.entity) : a.severity === 'error' ? -1 : 1) || a.slug.localeCompare(b.slug)),
    byEntity,
  };
}
