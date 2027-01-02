export interface IndexationReadinessCandidate {
  path: string;
  entity: string;
  status: string;
  sitemapEligible: boolean;
  depth: number | null;
  inbound: number;
}
export interface SeoQualityPageInput {
  path: string;
  score: number;
  wordCount: number;
}
export interface SeoQualityIssueInput {
  entity: string;
  slug: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
}
export interface IndexationReadiness {
  qualityScore: number | null;
  qualityBand: 'strong' | 'review' | 'weak' | 'excluded' | 'unscored';
  qualityWordCount: number | null;
  qualityFindings: Array<{ code: string; severity: 'error' | 'warning'; message: string }>;
  readinessActions: string[];
}
const prefixes: Record<string, string> = {
  product: '/products/', category: '/categories/', brand: '/brands/',
  guide: '/guides/', article: '/blog/',
};
function pathFor(issue: SeoQualityIssueInput): string {
  return prefixes[issue.entity] ? prefixes[issue.entity] + issue.slug : '';
}
/** Combines current site-owned quality evidence with indexation status without treating a score as a Google ranking signal. */
export function buildIndexationReadiness<T extends IndexationReadinessCandidate>(
  queue: T[],
  pages: SeoQualityPageInput[],
  issues: SeoQualityIssueInput[],
): Array<T & IndexationReadiness> {
  const pageByPath = new Map(pages.map(page => [page.path, page]));
  const issuesByPath = new Map<string, SeoQualityIssueInput[]>();
  for (const issue of issues) {
    const path = pathFor(issue);
    if (!path) continue;
    const current = issuesByPath.get(path) ?? [];
    current.push(issue);
    issuesByPath.set(path, current);
  }
  return queue.map(item => {
    const page = pageByPath.get(item.path);
    const findings = issuesByPath.get(item.path) ?? [];
    const qualityBand: IndexationReadiness['qualityBand'] = !item.sitemapEligible ? 'excluded'
      : !page ? 'unscored' : page.score >= 85 && findings.filter(f => f.severity === 'error').length === 0 ? 'strong'
      : page.score >= 60 ? 'review' : 'weak';
    const readinessActions: string[] = [];
    if (!item.sitemapEligible) readinessActions.push('Resolve the existing sitemap eligibility reasons before pursuing indexing.');
    if (findings.some(f => f.code === 'thin-content')) readinessActions.push('Expand this page with distinct, useful information that addresses its search intent; do not pad it with generic text.');
    if (findings.some(f => f.code === 'duplicate-title' || f.code === 'duplicate-description')) readinessActions.push('Differentiate the page title and description from overlapping GearGeekz pages.');
    if (findings.some(f => f.code === 'missing-affiliate-destination')) readinessActions.push('Verify the product has a working, compliant merchant destination before promoting the page.');
    if (item.depth === null || item.inbound === 0) readinessActions.push('Add relevant contextual internal links from an established, crawlable hub or related page.');
    else if (item.depth > 3) readinessActions.push('Improve contextual internal linking so the page is reachable in fewer clicks.');
    if (findings.some(f => f.code === 'stale-content-review' || f.code === 'invalid-updated-date')) readinessActions.push('Review source evidence and dates; only update the displayed date when the content materially changes.');
    if (!readinessActions.length && qualityBand === 'strong') readinessActions.push('No major site-owned quality blocker is flagged. Use the imported Google inspection status to decide whether to recheck or monitor.');
    if (!readinessActions.length) readinessActions.push('Review the page-level quality findings and Google inspection details before making changes.');
    return {
      ...item,
      qualityScore: page?.score ?? null,
      qualityBand,
      qualityWordCount: page?.wordCount ?? null,
      qualityFindings: findings.slice(0, 8).map(({ code, severity, message }) => ({ code, severity, message })),
      readinessActions,
    };
  });
}
