import type { DiscoveryGraphReport } from '@/lib/internal-discovery-graph';
import { normalizeSiteUrl } from '@/lib/site-config';
import { buildIndexationHistorySummary, diagnoseIndexation, type IndexationDiagnosis } from '@/lib/indexation-diagnostics';

export type IndexationStatus =
  | 'indexed'
  | 'discovered-not-indexed'
  | 'crawled-not-indexed'
  | 'blocked'
  | 'duplicate-canonical'
  | 'unknown'
  | 'other-not-indexed';

export interface IndexationInspection {
  path: string;
  coverageState: string;
  verdict: string;
  indexingState: string;
  robotsTxtState: string;
  pageFetchState: string;
  lastCrawlTime: string;
  googleCanonical: string;
  userCanonical: string;
  sitemap: string;
  inspectedAt: string;
  source: 'search-console';
}

export interface IndexationQueueItem {
  path: string;
  title: string;
  entity: string;
  status: IndexationStatus | 'not-inspected';
  priority: number;
  depth: number | null;
  inbound: number;
  coverageState: string;
  lastCrawlTime: string;
  inspectedAt: string;
  stale: boolean;
  googleCanonical: string;
  userCanonical: string;
  action: string;
  inspectionUrl: string;
  sitemapEligible: boolean;
  eligibilityReasons: string[];
  diagnosis: IndexationDiagnosis;
  historyCount: number;
  previousStatus: string;
  statusChanged: boolean;
  transition: string;
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim().slice(0, 2000) : '';
const dateOrEmpty = (value: unknown): string => {
  const candidate = clean(value);
  return candidate && Number.isFinite(Date.parse(candidate)) ? new Date(candidate).toISOString() : '';
};

export function normalizeInspectionUrl(value: unknown, siteUrl: string): string | null {
  const raw = clean(value);
  if (!raw || raw.length > 2083 || /%2e|%2f|%5c/i.test(raw)) return null;
  const rawPath = raw.split(/[?#]/, 1)[0];
  if (rawPath.split('/').some((segment) => segment === '.' || segment === '..')) return null;
  try {
    const base = normalizeSiteUrl(siteUrl);
    const url = new URL(raw, base);
    if (url.origin !== base || url.username || url.password || url.search || url.hash) return null;
    if (!url.pathname.startsWith('/') || url.pathname.includes(String.fromCharCode(92))) return null;
    const decoded = decodeURIComponent(url.pathname);
    if (decoded.split('/').some((segment) => segment === '.' || segment === '..') || [...decoded].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 || character.charCodeAt(0) === 92)) return null;
    const normalizedPath = url.pathname.split('/').filter(Boolean).join('/');
    return normalizedPath ? '/' + normalizedPath : '/';
  } catch {
    return null;
  }
}

export function classifyIndexationStatus(input: Pick<IndexationInspection, 'coverageState' | 'indexingState' | 'robotsTxtState' | 'verdict'> & Partial<Pick<IndexationInspection, 'googleCanonical' | 'userCanonical'>>): IndexationStatus {
  const text = [input.coverageState, input.indexingState, input.robotsTxtState, input.verdict].join(' ').toLowerCase();
  if (/blocked|robots.*blocked|excluded by.*noindex|indexing.*disallowed/.test(text)) return 'blocked';
  if (/duplicate|google chose different canonical|alternate page with proper canonical/.test(text)) return 'duplicate-canonical';
  const trimTrailingSlash = (value: unknown) => { let normalized = clean(value); while (normalized.endsWith('/')) normalized = normalized.slice(0, -1); return normalized; };
  const googleCanonical = trimTrailingSlash(input.googleCanonical);
  const userCanonical = trimTrailingSlash(input.userCanonical);
  if (googleCanonical && userCanonical && googleCanonical !== userCanonical) return 'duplicate-canonical';
  if (/crawled.*currently not indexed|crawled - currently not indexed/.test(text)) return 'crawled-not-indexed';
  if (/discovered.*currently not indexed|discovered - currently not indexed/.test(text)) return 'discovered-not-indexed';
  if (/submitted and indexed|indexed, though blocked|^indexed$/.test(text.trim()) || (/indexed/.test(text) && !/not indexed|unknown|duplicate/.test(text))) return 'indexed';
  if (/unknown to google|url is unknown|inspection.*unknown/.test(text)) return 'unknown';
  return 'other-not-indexed';
}

function unwrapInspection(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') return {};
  const record = value as Record<string, unknown>;
  const result = record.result && typeof record.result === 'object' ? record.result as Record<string, unknown> : record;
  const inspection = result.inspectionResult && typeof result.inspectionResult === 'object'
    ? result.inspectionResult as Record<string, unknown> : result;
  const index = inspection.indexStatusResult && typeof inspection.indexStatusResult === 'object'
    ? inspection.indexStatusResult as Record<string, unknown> : inspection;
  return { ...index, url: record.url ?? result.url ?? inspection.url ?? index.url };
}

export function normalizeInspectionImport(payload: unknown, siteUrl: string, inspectedAt = new Date().toISOString()): { records: IndexationInspection[]; rejected: number } {
  const source = Array.isArray(payload) ? payload
    : payload && typeof payload === 'object' && Array.isArray((payload as Record<string, unknown>).results)
      ? (payload as { results: unknown[] }).results : [];
  const records = new Map<string, IndexationInspection>();
  let rejected = 0;
  for (const raw of source.slice(0, 250)) {
    const item = unwrapInspection(raw);
    const path = normalizeInspectionUrl(item.url, siteUrl);
    if (!path) { rejected++; continue; }
    const sitemapValue = Array.isArray(item.sitemap) ? item.sitemap.filter((entry): entry is string => typeof entry === 'string').slice(0, 10).join(', ') : clean(item.sitemap);
    records.set(path, {
      path,
      coverageState: clean(item.coverageState),
      verdict: clean(item.verdict),
      indexingState: clean(item.indexingState),
      robotsTxtState: clean(item.robotsTxtState),
      pageFetchState: clean(item.pageFetchState),
      lastCrawlTime: dateOrEmpty(item.lastCrawlTime),
      googleCanonical: clean(item.googleCanonical),
      userCanonical: clean(item.userCanonical),
      sitemap: sitemapValue,
      inspectedAt: dateOrEmpty(item.inspectedAt) || inspectedAt,
      source: 'search-console',
    });
  }
  if (source.length > 250) rejected += source.length - 250;
  return { records: [...records.values()], rejected };
}

function statusAction(status: IndexationStatus | 'not-inspected'): string {
  switch (status) {
    case 'blocked': return 'Check robots.txt, meta robots and response headers before requesting another crawl.';
    case 'duplicate-canonical': return 'Compare Google-selected and declared canonicals; consolidate duplicates or correct canonical signals.';
    case 'crawled-not-indexed': return 'Review page uniqueness, usefulness, canonical signals and internal links; improve the page before reinspection.';
    case 'discovered-not-indexed': return 'Strengthen contextual internal links, confirm sitemap inclusion and review crawl demand.';
    case 'unknown': return 'Confirm the exact canonical URL, sitemap inclusion and inbound links, then inspect again.';
    case 'indexed': return 'Keep the page stable and monitor impressions, clicks and canonical consistency.';
    case 'not-inspected': return "Run URL Inspection in Search Console and import the result to record Google's current status.";
    default: return 'Review the full Search Console coverage reason and choose a corrective action before reinspection.';
  }
}

export function buildIndexationRecoveryQueue(
  graph: DiscoveryGraphReport,
  inspections: IndexationInspection[],
  siteUrl: string,
  excluded: Array<{ entity: string; slug: string; reasons: string[] }> = [],
  historyRecords: Array<{ path: string; status: string; inspectedAt: string }> = [],
): {
  generatedAt: string;
  totals: Record<string, number>;
  history: ReturnType<typeof buildIndexationHistorySummary>;
  queue: IndexationQueueItem[];
} {
  const byPath = new Map(inspections.map((entry) => [entry.path, entry]));
  const history = buildIndexationHistorySummary(historyRecords);
  const historyByPath = new Map(history.paths.map((entry) => [entry.path, entry]));
  const excludedByPath = new Map<string, string[]>();
  const pathFor = (entity: string, slug: string) => {
    const prefixes: Record<string, string> = { product: '/products/', category: '/categories/', brand: '/brands/', guide: '/guides/', article: '/blog/' };
    return prefixes[entity] ? prefixes[entity] + slug : '';
  };
  for (const item of excluded) {
    const path = pathFor(item.entity, item.slug);
    if (path) excludedByPath.set(path, item.reasons);
  }
  const origin = normalizeSiteUrl(siteUrl);
  const queue = graph.nodes.map((node): IndexationQueueItem => {
    const inspection = byPath.get(node.path);
    const status = inspection ? classifyIndexationStatus(inspection) : 'not-inspected';
    const inspectedTime = inspection?.inspectedAt ? Date.parse(inspection.inspectedAt) : Number.NaN;
    const stale = Number.isFinite(inspectedTime) && Date.now() - inspectedTime > 30 * 86400000;
    const eligibilityReasons = excludedByPath.get(node.path) ?? [];
    const sitemapEligible = eligibilityReasons.length === 0;
    const diagnosis = diagnoseIndexation({ status, coverageState: inspection?.coverageState, indexingState: inspection?.indexingState, robotsTxtState: inspection?.robotsTxtState, pageFetchState: inspection?.pageFetchState, googleCanonical: inspection?.googleCanonical, userCanonical: inspection?.userCanonical, sitemapEligible, eligibilityReasons });
    const historyEntry = historyByPath.get(node.path);
    const basePriority: Record<IndexationQueueItem['status'], number> = {
      blocked: 100, 'duplicate-canonical': 98, 'crawled-not-indexed': 92,
      'discovered-not-indexed': 85, unknown: 78, 'other-not-indexed': 75,
      'not-inspected': 65, indexed: 10,
    };
    const graphAdjustment = (node.depth === null ? 15 : node.depth > 4 ? 8 : 0) + (node.inbound === 0 && node.entity !== 'home' && node.entity !== 'hub' ? 10 : 0);
    const pathUrl = new URL(node.path, origin).toString();
    const inspectionUrl = 'https://search.google.com/search-console/inspect?resource_id=' + encodeURIComponent(origin + '/') + '&id=' + encodeURIComponent(pathUrl);
    return {
      path: node.path, title: node.title, entity: node.entity, status,
      priority: sitemapEligible ? Math.min(100, basePriority[status] + graphAdjustment) : 5,
      depth: node.depth, inbound: node.inbound,
      coverageState: inspection?.coverageState ?? '',
      lastCrawlTime: inspection?.lastCrawlTime ?? '',
      inspectedAt: inspection?.inspectedAt ?? '', stale,
      googleCanonical: inspection?.googleCanonical ?? '', userCanonical: inspection?.userCanonical ?? '',
      action: diagnosis.action, inspectionUrl, sitemapEligible, eligibilityReasons, diagnosis,
      historyCount: historyEntry?.snapshots ?? 0,
      previousStatus: historyEntry?.previousStatus ?? '',
      statusChanged: historyEntry?.changed ?? false,
      transition: historyEntry?.transition ?? 'new',
    };
  }).sort((a, b) => b.priority - a.priority || a.path.localeCompare(b.path));
  const totals: Record<string, number> = { pages: queue.length, inspected: 0, uninspected: 0 };
  for (const item of queue) {
    totals[item.status] = (totals[item.status] ?? 0) + 1;
    if (item.status === 'not-inspected') totals.uninspected++;
    else totals.inspected++;
  }
  totals.excludedByPolicy = queue.filter((item) => !item.sitemapEligible).length;
  return { generatedAt: new Date().toISOString(), totals, history, queue };
}
