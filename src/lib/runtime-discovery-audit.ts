import { isValidSitemapUrl } from '@/lib/sitemap-utils';
import type { DiscoveryGraphReport } from '@/lib/internal-discovery-graph';

export interface RuntimeDiscoveryAuditInput {
  sitemapUrls: string[];
  graph: DiscoveryGraphReport;
  siteUrl: string;
  generatedAt?: string;
  knownStaticPaths?: string[];
}

export function buildRuntimeDiscoveryAudit(input: RuntimeDiscoveryAuditInput) {
  const origin = new URL(input.siteUrl).origin;
  const valid: string[] = [];
  const invalid: Array<{ url: string; reason: string }> = [];
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const raw of input.sitemapUrls) {
    let url: URL;
    try { url = new URL(raw); } catch { invalid.push({ url: raw, reason: 'Malformed URL.' }); continue; }
    if (!isValidSitemapUrl(raw, input.siteUrl)) {
      invalid.push({ url: raw, reason: url.origin !== origin ? 'URL is outside the canonical site origin.' : 'URL violates sitemap URL safety rules.' });
      continue;
    }
    if (seen.has(url.href)) { duplicates.push(url.href); continue; }
    seen.add(url.href);
    valid.push(url.href);
  }
  const graphPaths = new Set(input.graph.nodes.map(node => node.path));
  const knownStaticPaths = new Set(input.knownStaticPaths ?? []);
  const sitemapPaths = new Set(valid.map(url => new URL(url).pathname));
  const missingFromSitemap = input.graph.nodes
    .filter(node => node.entity !== 'home' && node.entity !== 'hub' && !sitemapPaths.has(node.path))
    .map(node => ({ path: node.path, entity: node.entity, title: node.title, depth: node.depth, inbound: node.inbound }));
  const sitemapWithoutGraph = valid
    .map(url => new URL(url).pathname)
    .filter(path => !graphPaths.has(path) && !knownStaticPaths.has(path))
    .map(path => ({ path, reason: 'Sitemap URL has no matching node in the modeled internal discovery graph.' }));
  const graphIssues = input.graph.issues.map(issue => ({
    code: issue.code, path: issue.path, message: issue.message,
  }));
  return {
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    canonicalOrigin: origin,
    totals: {
      sitemapUrls: input.sitemapUrls.length,
      validUniqueUrls: valid.length,
      invalidUrls: invalid.length,
      duplicateUrls: duplicates.length,
      graphPages: input.graph.totals.pages,
      graphReachable: input.graph.totals.reachable,
      graphOrphaned: input.graph.totals.orphaned,
      missingFromSitemap: missingFromSitemap.length,
      sitemapWithoutGraph: sitemapWithoutGraph.length,
      graphIssues: graphIssues.length,
    },
    validUrls: valid,
    invalidUrls: invalid,
    duplicateUrls: duplicates,
    missingFromSitemap,
    sitemapWithoutGraph,
    graphIssues,
  };
}
