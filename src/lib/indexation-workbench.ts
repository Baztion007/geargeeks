export interface InspectionBatchCandidate {
  path: string;
  status: string;
  priority: number;
  sitemapEligible: boolean;
  inspectionUrl: string;
}

export function selectInspectionBatch<T extends InspectionBatchCandidate>(items: T[], limit = 10): T[] {
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(10, Math.floor(limit))) : 10;
  const seen = new Set<string>();
  return [...items]
    .filter(item => item.sitemapEligible && item.status !== 'indexed' && item.inspectionUrl)
    .sort((a, b) => b.priority - a.priority || a.path.localeCompare(b.path))
    .filter(item => {
      if (seen.has(item.path)) return false;
      seen.add(item.path);
      return true;
    })
    .slice(0, safeLimit);
}

export function inspectionBatchUrls(items: InspectionBatchCandidate[], limit = 10): string[] {
  return selectInspectionBatch(items, limit).map(item => {
    try {
      const inspection = new URL(item.inspectionUrl);
      const inspectedUrl = inspection.searchParams.get('id');
      return inspectedUrl && /^https?:\/\//i.test(inspectedUrl) ? inspectedUrl : '';
    } catch {
      return '';
    }
  }).filter(Boolean);
}
