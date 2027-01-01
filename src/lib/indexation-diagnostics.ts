import type { IndexationStatus } from '@/lib/indexation-recovery';

export type IndexationDiagnosisCode =
  | 'not-sitemap-eligible'
  | 'robots-blocked'
  | 'noindex-directive'
  | 'fetch-failure'
  | 'soft-404'
  | 'canonical-conflict'
  | 'crawled-quality-review'
  | 'discovery-review'
  | 'unknown-to-google'
  | 'indexed'
  | 'needs-manual-review';

export interface IndexationDiagnosisInput {
  status: IndexationStatus | 'not-inspected';
  coverageState?: string;
  indexingState?: string;
  robotsTxtState?: string;
  pageFetchState?: string;
  googleCanonical?: string;
  userCanonical?: string;
  sitemapEligible?: boolean;
  eligibilityReasons?: string[];
}

export interface IndexationDiagnosis {
  code: IndexationDiagnosisCode;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  explanation: string;
  action: string;
  requestReinspection: boolean;
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const normalizeUrl = (value: string): string => {
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    return url.origin.toLowerCase() + path;
  } catch { return value.replace(/\/+$/, '').toLowerCase(); }
};

/** Distinguishes site-controlled blockers from Google's independent quality/discovery decisions. */
export function diagnoseIndexation(input: IndexationDiagnosisInput): IndexationDiagnosis {
  const coverage = clean(input.coverageState).toLowerCase();
  const indexing = clean(input.indexingState).toLowerCase();
  const robots = clean(input.robotsTxtState).toLowerCase();
  const fetch = clean(input.pageFetchState).toLowerCase();
  const eligibilityReasons = (input.eligibilityReasons ?? []).filter(Boolean);

  if (input.sitemapEligible === false) {
    return {
      code: 'not-sitemap-eligible', severity: 'info', title: 'Not eligible for the sitemap',
      explanation: eligibilityReasons.length
        ? 'GearGeekz currently excludes this page from its sitemap/indexability policy: ' + eligibilityReasons.join(' ')
        : 'GearGeekz currently excludes this page from its sitemap/indexability policy.',
      action: 'Resolve the page-specific eligibility findings first. Do not request indexing while the page is intentionally excluded.',
      requestReinspection: false,
    };
  }
  if (/blocked|disallowed/.test(robots) || /blocked_by_robots|robots_txt.*blocked/.test(indexing + ' ' + fetch)) {
    return { code: 'robots-blocked', severity: 'critical', title: 'Blocked by robots.txt', explanation: 'Google reports a robots.txt or crawl-access restriction.', action: 'Check the production robots.txt rule and confirm this exact URL is allowed before reinspection.', requestReinspection: true };
  }
  if (/noindex|excluded_by_noindex|blocked_by_meta_tag|blocked_by_http_header/.test(indexing + ' ' + coverage)) {
    return { code: 'noindex-directive', severity: 'critical', title: 'Noindex directive detected', explanation: 'Google reports a noindex directive. This can be intentional for pages excluded by the site quality policy.', action: 'Compare the page with the current indexability report. If it should rank, improve the content and remove the unintended meta or X-Robots-Tag noindex; otherwise keep it excluded.', requestReinspection: true };
  }
  if (/soft.?404/.test(fetch + ' ' + coverage)) {
    return { code: 'soft-404', severity: 'high', title: 'Google detected a soft 404', explanation: 'The response may look like a missing or empty page even if the HTTP status is 200.', action: 'Check the rendered page body, product/content availability and HTTP status. Restore useful content or return a genuine 404/410 when the resource no longer exists.', requestReinspection: true };
  }
  if (/error|failed|not_found|not found|timeout|unreachable|server_error/.test(fetch)) {
    return { code: 'fetch-failure', severity: 'critical', title: 'Google could not fetch the page', explanation: 'The Search Console inspection reports a page-fetch failure.', action: 'Verify the deployed URL responds with HTTP 200 HTML, inspect Worker/runtime logs and resolve redirects or transient errors before reinspection.', requestReinspection: true };
  }
  const googleCanonical = clean(input.googleCanonical);
  const userCanonical = clean(input.userCanonical);
  if (googleCanonical && userCanonical && normalizeUrl(googleCanonical) !== normalizeUrl(userCanonical)) {
    return { code: 'canonical-conflict', severity: 'high', title: 'Google selected a different canonical', explanation: 'Google-selected canonical and user-declared canonical do not match.', action: 'Compare page content, internal links, sitemap URL and canonical tags. Consolidate true duplicates or correct inconsistent canonical signals; do not blindly force a canonical.', requestReinspection: true };
  }
  if (input.status === 'crawled-not-indexed') {
    return { code: 'crawled-quality-review', severity: 'high', title: 'Crawled but not indexed', explanation: 'Google fetched the page but has not selected it for indexing. This is not necessarily a technical error.', action: 'Review page uniqueness, usefulness, evidence, search intent and duplicate overlap. Improve the page materially before asking Google to recrawl.', requestReinspection: true };
  }
  if (input.status === 'discovered-not-indexed') {
    return { code: 'discovery-review', severity: 'medium', title: 'Discovered but not yet indexed', explanation: 'Google knows the URL but has not yet crawled/indexed it.', action: 'Confirm sitemap eligibility, self-canonical, HTTP 200 and meaningful contextual internal links. Avoid repeated submission without a material change.', requestReinspection: true };
  }
  if (input.status === 'unknown') {
    return { code: 'unknown-to-google', severity: 'medium', title: 'Unknown to Google', explanation: 'Google has not confirmed discovery of this exact URL.', action: 'Verify that the exact canonical URL is in the sitemap and linked from a relevant crawlable hub. Recheck redirects, canonical host and robots rules.', requestReinspection: true };
  }
  if (input.status === 'indexed') {
    return { code: 'indexed', severity: 'low', title: 'Indexed', explanation: 'Google currently reports this URL as indexed.', action: 'Monitor impressions, clicks and canonical consistency; avoid unnecessary URL or content changes.', requestReinspection: false };
  }
  return { code: 'needs-manual-review', severity: 'medium', title: input.status === 'not-inspected' ? 'Awaiting Google inspection' : 'Manual review required', explanation: input.status === 'not-inspected' ? 'No Google URL Inspection snapshot has been imported for this URL.' : clean(input.coverageState) || 'Google returned a status that needs manual interpretation.', action: input.status === 'not-inspected' ? 'Inspect the exact canonical URL in Search Console and import the genuine result.' : 'Review the full Search Console coverage and indexing details before changing the page.', requestReinspection: input.status === 'not-inspected' };
}

export interface IndexationHistorySnapshot {
  path: string;
  status: string;
  inspectedAt: string;
}

export interface IndexationHistoryPathSummary {
  path: string;
  snapshots: number;
  latestStatus: string;
  previousStatus: string;
  changed: boolean;
  transition: 'recovered' | 'deteriorated' | 'changed' | 'unchanged' | 'new';
  latestInspectedAt: string;
}

export interface IndexationHistorySummary {
  snapshots: number;
  urlsWithHistory: number;
  recovered: number;
  deteriorated: number;
  changed: number;
  paths: IndexationHistoryPathSummary[];
}

/** Summarizes append-only inspection history without treating a missing snapshot as an exclusion. */
export function buildIndexationHistorySummary(records: IndexationHistorySnapshot[]): IndexationHistorySummary {
  const grouped = new Map<string, IndexationHistorySnapshot[]>();
  for (const record of records) {
    if (!record || !clean(record.path) || !clean(record.status) || !Number.isFinite(Date.parse(record.inspectedAt))) continue;
    const rows = grouped.get(record.path) ?? [];
    rows.push(record);
    grouped.set(record.path, rows);
  }
  const paths = [...grouped.entries()].map(([path, rows]) => {
    rows.sort((a, b) => Date.parse(b.inspectedAt) - Date.parse(a.inspectedAt));
    const latest = rows[0];
    const previous = rows[1];
    const latestIsIndexed = latest.status === 'indexed';
    const previousIsIndexed = previous?.status === 'indexed';
    const changed = !!previous && latest.status !== previous.status;
    const transition: IndexationHistoryPathSummary['transition'] = !previous ? 'new' : !changed ? 'unchanged'
      : latestIsIndexed && !previousIsIndexed ? 'recovered'
      : !latestIsIndexed && previousIsIndexed ? 'deteriorated' : 'changed';
    return { path, snapshots: rows.length, latestStatus: latest.status, previousStatus: previous?.status ?? '', changed, transition, latestInspectedAt: latest.inspectedAt };
  }).sort((a, b) => b.latestInspectedAt.localeCompare(a.latestInspectedAt) || a.path.localeCompare(b.path));
  return {
    snapshots: paths.reduce((total, item) => total + item.snapshots, 0), urlsWithHistory: paths.length,
    recovered: paths.filter((item) => item.transition === 'recovered').length,
    deteriorated: paths.filter((item) => item.transition === 'deteriorated').length,
    changed: paths.filter((item) => item.changed).length,
    paths,
  };
}
