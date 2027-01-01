import { normalizeInspectionUrl } from '@/lib/indexation-recovery';
import type { DiscoveryGraphReport } from '@/lib/internal-discovery-graph';

export type SearchOpportunityType = 'striking-distance' | 'low-ctr' | 'page-one-opportunity' | 'content-relevance' | 'multi-page-query';

export interface SearchPerformanceRow {
  query: string;
  path: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  periodStart: string;
  periodEnd: string;
  importedAt: string;
}

export interface SearchOpportunity {
  query: string;
  path: string;
  title: string;
  type: SearchOpportunityType;
  priority: number;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  benchmarkClickGap: number;
  depth: number | null;
  inbound: number;
  relatedPages: string[];
  action: string;
}

const cleanText = (value: unknown, max = 200): string =>
  typeof value === 'string' ? value.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : '';
const validDate = (value: unknown): string | null => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : null;
};
const containsPotentialPersonalData = (query: string): boolean =>
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(query) || /(?:\+?\d[\d ().-]{6,}\d)/.test(query) || /\d{8,}/.test(query);
const numberValue = (value: unknown): number | null => {
  const number = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : Number.NaN;
  return Number.isFinite(number) && number >= 0 ? number : null;
};

function unwrapRows(payload: unknown): { rows: unknown[]; startDate: unknown; endDate: unknown } {
  if (Array.isArray(payload)) return { rows: payload, startDate: undefined, endDate: undefined };
  if (!payload || typeof payload !== 'object') return { rows: [], startDate: undefined, endDate: undefined };
  const value = payload as Record<string, unknown>;
  const rows = Array.isArray(value.rows) ? value.rows : Array.isArray(value.results) ? value.results : [];
  return { rows, startDate: value.startDate ?? value.start_date, endDate: value.endDate ?? value.end_date };
}

/** Accepts query+page Search Console rows and rejects off-site or incomplete data. */
export function normalizeSearchPerformanceImport(
  payload: unknown,
  siteUrl: string,
  importedAt = new Date().toISOString(),
): { records: SearchPerformanceRow[]; rejected: number } {
  const envelope = unwrapRows(payload);
  const startDate = validDate(envelope.startDate);
  const endDate = validDate(envelope.endDate);
  if (!startDate || !endDate || startDate > endDate) return { records: [], rejected: Math.max(1, envelope.rows.length) };
  const grouped = new Map<string, SearchPerformanceRow>();
  let rejected = 0;
  for (const raw of envelope.rows.slice(0, 1000)) {
    if (!raw || typeof raw !== 'object') { rejected++; continue; }
    const item = raw as Record<string, unknown>;
    const keys = Array.isArray(item.keys) ? item.keys : [];
    const query = cleanText(item.query ?? keys[0]).toLocaleLowerCase();
    const path = normalizeInspectionUrl(item.page ?? item.url ?? keys[1], siteUrl);
    const clicks = numberValue(item.clicks);
    const impressions = numberValue(item.impressions);
    const position = numberValue(item.position);
    if (!query || containsPotentialPersonalData(query) || !path || clicks === null || impressions === null || position === null || impressions < clicks || position < 1 || position > 1000) {
      rejected++; continue;
    }
    const ctr = impressions > 0 ? clicks / impressions : 0;
    const key = query.toLowerCase() + '|' + path;
    const previous = grouped.get(key);
    if (previous) {
      previous.clicks += clicks;
      previous.impressions += impressions;
      previous.ctr = previous.impressions > 0 ? previous.clicks / previous.impressions : 0;
      previous.position = (previous.position * (previous.impressions - impressions) + position * impressions) / previous.impressions;
    } else {
      grouped.set(key, { query, path, clicks, impressions, ctr, position, periodStart: startDate, periodEnd: endDate, importedAt });
    }
  }
  if (envelope.rows.length > 1000) rejected += envelope.rows.length - 1000;
  return { records: [...grouped.values()], rejected };
}

/** Broad position-based CTR references are heuristics, not promises or site-specific forecasts. */
function referenceCtr(position: number): number {
  if (position <= 1) return 0.28;
  if (position <= 2) return 0.15;
  if (position <= 3) return 0.10;
  if (position <= 4) return 0.07;
  if (position <= 5) return 0.055;
  if (position <= 6) return 0.045;
  if (position <= 7) return 0.035;
  if (position <= 8) return 0.03;
  if (position <= 10) return 0.025;
  if (position <= 20) return 0.012;
  return 0.004;
}

function classify(row: SearchPerformanceRow): SearchOpportunityType | null {
  if (row.impressions < 10) return null;
  const expected = referenceCtr(row.position);
  if (row.position >= 4 && row.position <= 10 && row.impressions >= 10) return 'striking-distance';
  if (row.position > 10 && row.position <= 20 && row.impressions >= 10) return 'page-one-opportunity';
  if (row.position <= 10 && row.ctr < expected * 0.55 && row.impressions >= 25) return 'low-ctr';
  if (row.position > 20 && row.impressions >= 50) return 'content-relevance';
  return null;
}

const actionFor = (type: SearchOpportunityType): string => {
  switch (type) {
    case 'striking-distance': return 'Review the page against this exact query, strengthen useful coverage and add relevant contextual internal links.';
    case 'low-ctr': return 'Review title and meta description against the query intent; improve clarity and differentiation without clickbait.';
    case 'page-one-opportunity': return 'Check whether the page fully answers this query, improve supporting sections and connect it to the relevant topic cluster.';
    case 'content-relevance': return 'Review intent match, topical coverage, page usefulness and internal discovery before deciding whether a substantive update is justified.';
    case 'multi-page-query': return 'Review the pages together for overlapping intent and clarify their distinct purposes; multiple ranking URLs are a review signal, not proof of cannibalization.';
  }
};

export function buildOrganicSearchOpportunities(
  rows: SearchPerformanceRow[],
  graph: DiscoveryGraphReport,
): {
  generatedAt: string;
  totals: { rows: number; queries: number; pages: number; clicks: number; impressions: number; opportunities: number; multiPageQueries: number };
  queue: SearchOpportunity[];
  topQueries: Array<{ query: string; clicks: number; impressions: number; pages: number }>;
  periods: Array<{ startDate: string; endDate: string }>;
} {
  const nodes = new Map(graph.nodes.map((node) => [node.path, node]));
  const opportunities: SearchOpportunity[] = [];
  const byQuery = new Map<string, SearchPerformanceRow[]>();
  for (const row of rows) {
    const list = byQuery.get(row.query.toLowerCase()) ?? [];
    list.push(row);
    byQuery.set(row.query.toLowerCase(), list);
    const type = classify(row);
    if (!type) continue;
    const node = nodes.get(row.path);
    const expectedClicks = row.impressions * referenceCtr(row.position);
    const benchmarkClickGap = Math.max(0, Math.round(expectedClicks - row.clicks));
    const positionFactor = row.position <= 10 ? 1 : row.position <= 20 ? 0.82 : 0.58;
    const demandFactor = Math.min(1, Math.log10(row.impressions + 1) / 3);
    const ctrFactor = row.ctr < referenceCtr(row.position) * 0.55 ? 1 : 0.65;
    const priority = Math.max(1, Math.min(100, Math.round(30 + 45 * demandFactor + 15 * positionFactor + 10 * ctrFactor)));
    opportunities.push({
      query: row.query, path: row.path, title: node?.title ?? row.path, type, priority,
      clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position,
      benchmarkClickGap, depth: node?.depth ?? null, inbound: node?.inbound ?? 0,
      relatedPages: [], action: actionFor(type),
    });
  }
  let multiPageQueries = 0;
  for (const queryRows of byQuery.values()) {
    const uniquePaths = [...new Set(queryRows.map((row) => row.path))];
    if (uniquePaths.length < 2) continue;
    multiPageQueries++;
    const impressions = queryRows.reduce((sum, row) => sum + row.impressions, 0);
    if (impressions < 20) continue;
    const clicks = queryRows.reduce((sum, row) => sum + row.clicks, 0);
    const best = [...queryRows].sort((a, b) => a.position - b.position)[0];
    const node = nodes.get(best.path);
    opportunities.push({
      query: best.query, path: best.path, title: node?.title ?? best.path, type: 'multi-page-query',
      priority: Math.min(100, 48 + Math.round(Math.min(30, Math.log10(impressions + 1) * 10))),
      clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: best.position,
      benchmarkClickGap: 0, depth: node?.depth ?? null, inbound: node?.inbound ?? 0,
      relatedPages: uniquePaths.filter((path) => path !== best.path).slice(0, 8),
      action: actionFor('multi-page-query'),
    });
  }
  const topQueries = [...byQuery.values()].map((items) => ({
    query: items[0].query,
    clicks: items.reduce((sum, row) => sum + row.clicks, 0),
    impressions: items.reduce((sum, row) => sum + row.impressions, 0),
    pages: new Set(items.map((row) => row.path)).size,
  })).sort((a, b) => b.impressions - a.impressions).slice(0, 20);
  const periods = [...new Map(rows.map((row) => [row.periodStart + '|' + row.periodEnd, { startDate: row.periodStart, endDate: row.periodEnd }])).values()];
  return {
    generatedAt: new Date().toISOString(),
    totals: {
      rows: rows.length, queries: byQuery.size, pages: new Set(rows.map((row) => row.path)).size,
      clicks: rows.reduce((sum, row) => sum + row.clicks, 0),
      impressions: rows.reduce((sum, row) => sum + row.impressions, 0),
      opportunities: opportunities.length, multiPageQueries,
    },
    queue: opportunities.sort((a, b) => b.priority - a.priority || b.impressions - a.impressions).slice(0, 100),
    topQueries, periods,
  };
}


export interface SearchTrendItem {
  query: string;
  path: string;
  trend: 'gaining' | 'declining' | 'stable' | 'new-query' | 'lost-query';
  currentClicks: number;
  previousClicks: number;
  currentImpressions: number;
  previousImpressions: number;
  clickChangePercent: number | null;
  impressionChangePercent: number | null;
  positionChange: number | null;
}

export function compareOrganicSearchWindows(
  currentRows: SearchPerformanceRow[],
  previousRows: SearchPerformanceRow[],
): { available: boolean; reason: string; currentDays: number; previousDays: number; items: SearchTrendItem[] } {
  if (!currentRows.length || !previousRows.length) {
    return { available: false, reason: 'Import two reporting windows before comparing search trends.', currentDays: 0, previousDays: 0, items: [] };
  }
  const days = (start: string, end: string) => {
    const first = Date.parse(start + 'T00:00:00.000Z');
    const last = Date.parse(end + 'T00:00:00.000Z');
    return Number.isFinite(first) && Number.isFinite(last) && last >= first
      ? Math.floor((last - first) / 86400000) + 1 : 0;
  };
  const currentDays = days(currentRows[0].periodStart, currentRows[0].periodEnd);
  const previousDays = days(previousRows[0].periodStart, previousRows[0].periodEnd);
  const previousEnd = Date.parse(previousRows[0].periodEnd + 'T00:00:00.000Z');
  const currentStart = Date.parse(currentRows[0].periodStart + 'T00:00:00.000Z');
  const consecutive = Number.isFinite(previousEnd) && Number.isFinite(currentStart) && previousEnd + 86400000 === currentStart;
  if (!currentDays || !previousDays || currentDays !== previousDays || !consecutive) {
    return { available: false, reason: 'Trend comparison requires two consecutive, non-overlapping reporting windows of equal length.', currentDays, previousDays, items: [] };
  }
  const mapRows = (items: SearchPerformanceRow[]) => new Map(items.map((row) => [row.query.toLowerCase() + '|' + row.path, row]));
  const current = mapRows(currentRows);
  const previous = mapRows(previousRows);
  const keys = new Set([...current.keys(), ...previous.keys()]);
  const items: SearchTrendItem[] = [];
  for (const key of keys) {
    const now = current.get(key);
    const before = previous.get(key);
    const currentImpressions = now?.impressions ?? 0;
    const previousImpressions = before?.impressions ?? 0;
    const currentClicks = now?.clicks ?? 0;
    const previousClicks = before?.clicks ?? 0;
    const percent = (next: number, prior: number) => prior > 0 ? Math.round(((next - prior) / prior) * 100) : null;
    const positionChange = now && before ? Number((now.position - before.position).toFixed(1)) : null;
    const impressionChangePercent = percent(currentImpressions, previousImpressions);
    const clickChangePercent = percent(currentClicks, previousClicks);
    let trend: SearchTrendItem['trend'];
    if (!before) trend = 'new-query';
    else if (!now) trend = 'lost-query';
    else if ((positionChange !== null && positionChange <= -1) || (impressionChangePercent !== null && impressionChangePercent >= 20 && currentClicks >= previousClicks)) trend = 'gaining';
    else if ((positionChange !== null && positionChange >= 1) || (impressionChangePercent !== null && impressionChangePercent <= -20)) trend = 'declining';
    else trend = 'stable';
    items.push({
      query: now?.query ?? before!.query, path: now?.path ?? before!.path, trend,
      currentClicks, previousClicks, currentImpressions, previousImpressions,
      clickChangePercent, impressionChangePercent, positionChange,
    });
  }
  const trendOrder: Record<SearchTrendItem['trend'], number> = { declining: 0, 'new-query': 1, gaining: 2, 'lost-query': 3, stable: 4 };
  items.sort((a, b) => trendOrder[a.trend] - trendOrder[b.trend]
    || Math.abs(b.currentImpressions - b.previousImpressions) - Math.abs(a.currentImpressions - a.previousImpressions));
  return { available: true, reason: 'Compared equal-length, non-overlapping reporting windows using query + page pairs.', currentDays, previousDays, items: items.slice(0, 50) };
}
