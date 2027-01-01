import type { BlogPost, BuyingGuide, Product, ProductResearchSource } from '@/lib/types';
import { auditProductResearch } from '@/lib/product-research-evidence';

export type EditorialEvidenceEntity = 'product' | 'guide' | 'article';
export interface EditorialEvidenceIssue {
  code: string;
  severity: 'error' | 'warning';
  entity: EditorialEvidenceEntity;
  slug: string;
  message: string;
}
export interface EditorialEvidenceTotals {
  pages: number;
  sourcedPages: number;
  missingSources: number;
  missingModelIdentifiers: number;
  missingIndependentCorroboration: number;
  invalidSources: number;
  staleSources: number;
  unsupportedTestingClaims: number;
}
export interface EditorialEvidenceReport {
  generatedAt: string;
  totals: EditorialEvidenceTotals;
  issues: EditorialEvidenceIssue[];
  byCode: Record<string, number>;
}
export type EditorialSource = ProductResearchSource;

const SOURCE_TYPES = new Set(['manufacturer', 'support', 'independent', 'retailer']);
const HANDS_ON_PATTERNS = [
  /\bwe\s+(?:personally\s+)?(?:tested|test-drove|benchmarked|used|tried)\b/i,
  /\bour\s+(?:hands[- ]on|lab|real[- ]world)\s+(?:testing|tests?)\b/i,
  /\btested\s+by\s+our\s+(?:team|staff|editors)\b/i,
  /\bhands[- ]on\s+(?:review|testing|test)\b/i,
];
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
function hasPositiveHandsOnClaim(value: string): boolean {
  for (const pattern of HANDS_ON_PATTERNS) {
    for (const match of value.matchAll(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g'))) {
      const prefix = value.slice(Math.max(0, (match.index ?? 0) - 65), match.index ?? 0);
      if (/\\b(?:not|never|without|no|doesn't|does not|isn't|is not|wasn't|was not|aren't|are not)\\b(?:[\\w\\s'-]{0,45})$/i.test(prefix)) continue;
      return true;
    }
  }
  return false;
}
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function validHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password && !url.port;
  } catch { return false; }
}

/** Strictly normalize admin-submitted references without fetching or trusting their contents. */
export function normalizeEditorialSources(value: unknown): { valid: true; sources: EditorialSource[] } | { valid: false; error: string } {
  if (value === undefined || value === null) return { valid: true, sources: [] };
  if (!Array.isArray(value) || value.length > 30) return { valid: false, error: 'Sources must be an array containing no more than 30 references.' };
  const sources: EditorialSource[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return { valid: false, error: 'Each source must be an object with a label and HTTPS URL.' };
    const row = entry as Record<string, unknown>;
    const label = clean(row.label);
    const url = clean(row.url);
    const supports = clean(row.supports);
    const accessedAt = clean(row.accessedAt);
    const sourceType = clean(row.sourceType);
    if (!label || label.length > 160) return { valid: false, error: 'Each source label must contain 1–160 characters.' };
    if (!validHttpsUrl(url) || url.length > 2048) return { valid: false, error: 'Each source URL must be a valid HTTPS URL without credentials or a custom port.' };
    if (supports.length > 600) return { valid: false, error: 'Source claim context must be 600 characters or fewer.' };
    if (accessedAt && !validDate(accessedAt)) return { valid: false, error: 'Source access dates must be real dates in YYYY-MM-DD format.' };
    if (sourceType && !SOURCE_TYPES.has(sourceType)) return { valid: false, error: 'Source type must be manufacturer, support, independent or retailer.' };
    sources.push({ label, url, ...(supports ? { supports } : {}), ...(accessedAt ? { accessedAt } : {}), ...(sourceType ? { sourceType: sourceType as EditorialSource['sourceType'] } : {}) });
  }
  const seen = new Set<string>();
  for (const source of sources) {
    const key = source.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(key)) return { valid: false, error: 'Duplicate source URLs are not allowed.' };
    seen.add(key);
  }
  return { valid: true, sources };
}

export function auditEditorialSources(input: {
  entity: 'guide' | 'article';
  slug: string;
  body: string;
  sources?: EditorialSource[];
  generatedAt?: string;
}): EditorialEvidenceIssue[] {
  const issues: EditorialEvidenceIssue[] = [];
  const sources = input.sources ?? [];
  const add = (code: string, severity: 'error' | 'warning', message: string) => issues.push({ code, severity, entity: input.entity, slug: input.slug, message });
  if (sources.length === 0) add('missing-editorial-sources', 'warning', 'No source references are recorded for this editorial page. Add references for factual, technical or time-sensitive claims.');
  else if (sources.length < 2) add('limited-editorial-sources', 'warning', 'Only one source is recorded. Corroborate important claims where practical.');
  let hasPrimary = false;
  let hasIndependent = false;
  const seen = new Set<string>();
  const now = new Date(input.generatedAt ?? new Date().toISOString());
  for (const source of sources) {
    const label = clean(source.label);
    const url = clean(source.url);
    if (!label) add('editorial-source-missing-label', 'error', 'A source is missing its descriptive label.');
    if (!validHttpsUrl(url)) {
      add('editorial-source-invalid-url', 'error', 'A source must use a valid HTTPS URL without embedded credentials or a custom port.');
      continue;
    }
    if (source.sourceType && !SOURCE_TYPES.has(source.sourceType)) add('editorial-source-invalid-type', 'error', 'Source type must be manufacturer, support, independent or retailer.');
    if (!source.sourceType) add('editorial-source-type-missing', 'warning', 'Classify this reference as manufacturer, support, independent or retailer.');
    if (source.sourceType === 'manufacturer' || source.sourceType === 'support') hasPrimary = true;
    if (source.sourceType === 'independent') hasIndependent = true;
    const key = url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(key)) add('duplicate-editorial-source', 'warning', 'The same source URL is listed more than once.');
    seen.add(key);
    if (!clean(source.supports)) add('editorial-source-no-claim-context', 'warning', 'Explain which claim, specification or guidance this source supports.');
    const accessedAt = clean(source.accessedAt);
    if (!accessedAt) add('editorial-source-missing-access-date', 'warning', 'Record when this source was last checked.');
    else if (!validDate(accessedAt)) add('editorial-source-invalid-access-date', 'error', 'Source access date must be a real YYYY-MM-DD calendar date.');
    else if (Number.isFinite(now.getTime()) && now.getTime() - new Date(accessedAt + 'T00:00:00.000Z').getTime() > 548 * 86400000) {
      add('stale-editorial-source', 'warning', 'This source has not been checked in over 18 months; verify that the referenced information is still current.');
    }
  }
  if (sources.length && !hasPrimary) add('editorial-source-missing-primary', 'warning', 'Add an official manufacturer, standards-body or primary documentation source where relevant.');
  if (sources.length > 1 && !hasIndependent) add('editorial-source-missing-independent', 'warning', 'Add independent corroboration where practical; multiple retailer listings are not independent evidence.');
  if (hasPositiveHandsOnClaim(input.body)) add('unsupported-editorial-testing-claim', 'error', 'Copy implies hands-on testing. Describe desk research accurately unless documented physical testing took place.');
  return issues;
}

export function getGuideEvidenceSources(guide: BuyingGuide, products: Product[]): EditorialSource[] {
  const byUrl = new Map<string, EditorialSource>();
  for (const source of guide.sources ?? []) byUrl.set(source.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase(), source);
  const productBySlug = new Map(products.map((product) => [product.slug, product]));
  for (const slug of guide.recommendedProducts) {
    for (const source of productBySlug.get(slug)?.researchSources ?? []) {
      const key = source.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
      if (!byUrl.has(key)) byUrl.set(key, source);
    }
  }
  return [...byUrl.values()];
}

export function buildEditorialEvidenceReport(input: {
  products: Product[];
  guides: BuyingGuide[];
  posts: BlogPost[];
  generatedAt?: string;
}): EditorialEvidenceReport {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const issues: EditorialEvidenceIssue[] = [];
  for (const product of input.products) {
    for (const finding of auditProductResearch(product, generatedAt)) {
      issues.push({ code: finding.code, severity: finding.severity, entity: 'product', slug: product.slug, message: finding.message });
    }
  }
  for (const guide of input.guides) issues.push(...auditEditorialSources({
    entity: 'guide', slug: guide.slug, body: [guide.introduction, ...guide.faq.map((item) => item.question + ' ' + item.answer), ...guide.decisionGuide.map((item) => item.recommendation + ' ' + item.reason)].join(' '),
    sources: getGuideEvidenceSources(guide, input.products), generatedAt,
  }));
  for (const post of input.posts) issues.push(...auditEditorialSources({ entity: 'article', slug: post.slug, body: post.content, sources: post.sources, generatedAt }));
  const pages = input.products.length + input.guides.length + input.posts.length;
  const sourcedPages = pages - new Set(issues.filter((issue) => issue.code === 'missing-research-sources' || issue.code === 'missing-editorial-sources').map((issue) => issue.entity + ':' + issue.slug)).size;
  const count = (codes: string[]) => issues.filter((issue) => codes.includes(issue.code)).length;
  return {
    generatedAt,
    totals: {
      pages, sourcedPages,
      missingSources: count(['missing-research-sources', 'missing-editorial-sources']),
      missingModelIdentifiers: count(['missing-model-identifier']),
      missingIndependentCorroboration: count(['missing-independent-corroboration', 'editorial-source-missing-independent']),
      invalidSources: count(['research-source-invalid-url', 'editorial-source-invalid-url', 'editorial-source-invalid-access-date', 'research-source-invalid-access-date']),
      staleSources: count(['stale-editorial-source', 'stale-research-source']),
      unsupportedTestingClaims: count(['unsupported-editorial-testing-claim', 'unsupported-hands-on-testing-claim']),
    },
    issues,
    byCode: issues.reduce<Record<string, number>>((result, issue) => { result[issue.code] = (result[issue.code] ?? 0) + 1; return result; }, {}),
  };
}
