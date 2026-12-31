'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface CatalogueIssue {
  code: string; severity: 'error' | 'warning'; entity: string; slug: string; message: string;
}
interface CatalogueReport {
  generatedAt: string;
  totals: { products: number; categories: number; brands: number; errors: number; warnings: number; score: number };
  issues: CatalogueIssue[];
  byCode: Record<string, number>;
}
const ISSUE_LABELS: Record<string, string> = {
  'duplicate-product-id': 'Duplicate product ID',
  'invalid-category-image': 'Invalid category image URL',
  'missing-category-image': 'Missing category image',
  'invalid-brand-image': 'Invalid brand logo URL',
  'missing-brand-image': 'Missing brand logo',
  'stale-brand-count': 'Stale brand product count',
  'missing-summary': 'Missing product research summary',
  'missing-research-body': 'Missing product research content',
  'missing-audience-guidance': 'Missing buyer suitability guidance',
  'missing-specifications': 'Missing product specifications',
  'missing-gallery': 'Missing product gallery image',
  'missing-research-sources': 'No product research sources recorded',
  'missing-model-identifier': 'Exact model or variant not recorded',
  'missing-manufacturer-source': 'Manufacturer documentation missing',
  'missing-independent-corroboration': 'Independent corroboration missing',
  'research-source-type-missing': 'Research source type not classified',
  'research-source-invalid-type': 'Research source type is invalid',
  'limited-research-sources': 'Research needs independent corroboration',
  'research-source-missing-label': 'Research source needs a label',
  'research-source-invalid-url': 'Research source URL is invalid',
  'duplicate-research-source': 'Duplicate research source',
  'research-source-no-claim-context': 'Research source needs claim context',
  'research-source-invalid-access-date': 'Research source access date is invalid',
  'rating-method-undocumented': 'Product rating has no documented method',
  'unsupported-hands-on-testing-claim': 'Copy implies unsupported hands-on testing',
};
const labelForCode = (code: string) => ISSUE_LABELS[code] ?? code.replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
const csvCell = (value: string) => `"${value.replace(/"/g, '""')}"`;

export function CatalogueHealthPanel() {
  const [report, setReport] = useState<CatalogueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [severity, setSeverity] = useState<'all' | 'error' | 'warning'>('all');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/admin/catalogue-health', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401
        ? 'Admin session expired. Sign in again to view catalogue health.'
        : 'Catalogue health report is temporarily unavailable.');
      setReport(await response.json() as CatalogueReport);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load catalogue health.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const filteredIssues = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (report?.issues ?? []).filter((issue) =>
      (severity === 'all' || issue.severity === severity)
      && (!term || [issue.code, issue.entity, issue.slug, issue.message].some((value) => value.toLowerCase().includes(term))),
    );
  }, [report, severity, query]);
  const downloadCsv = useCallback(() => {
    if (!report) return;
    const rows = [
      ['severity', 'code', 'entity', 'slug', 'message'],
      ...filteredIssues.map((issue) => [issue.severity, issue.code, issue.entity, issue.slug, issue.message]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'geargeekz-catalogue-health.csv'; anchor.click();
    URL.revokeObjectURL(url);
  }, [report, filteredIssues]);

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base text-white flex items-center gap-2"><ShieldCheck size={17} className="text-amber-400" /> Catalogue health & remediation</CardTitle>
          <p className="text-xs text-gray-400 mt-1">Live checks for catalogue integrity, research evidence, rating methodology, images, taxonomy and effective affiliate destinations.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="border-gray-700 text-gray-300">
          <RefreshCw size={13} className={loading ? 'mr-1 animate-spin' : 'mr-1'} /> Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        {loading && !report ? <p className="text-sm text-gray-400">Running catalogue checks…</p> : report && <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ['Quality score', report.totals.score.toString() + '/100'],
              ['Products', report.totals.products.toLocaleString()],
              ['Categories', report.totals.categories.toLocaleString()],
              ['Errors', report.totals.errors.toLocaleString()],
              ['Warnings', report.totals.warnings.toLocaleString()],
            ].map(([label, value]) => <div key={label} className="rounded-lg border border-gray-800 bg-gray-950/60 p-3">
              <p className="text-xs text-gray-400">{label}</p><p className="text-2xl font-semibold text-white">{value}</p>
            </div>)}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search issue, product, category or message…" className="pl-9 bg-gray-950 border-gray-700 text-white" />
            </div>
            <div className="flex gap-2">
              {(['all', 'error', 'warning'] as const).map((value) => <Button key={value} size="sm" variant={severity === value ? 'default' : 'outline'} onClick={() => setSeverity(value)}
                className={severity === value ? 'bg-amber-500 text-gray-950 hover:bg-amber-400' : 'border-gray-700 text-gray-300'}>
                {value === 'all' ? 'All' : value === 'error' ? 'Errors' : 'Warnings'}
              </Button>)}
              <Button size="sm" variant="outline" onClick={downloadCsv} disabled={!filteredIssues.length} className="border-gray-700 text-gray-300"><Download size={13} className="mr-1" /> CSV</Button>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{filteredIssues.length} matching findings · {report.issues.length} total</span>
            {filteredIssues.length > 12 && <Button size="sm" variant="ghost" onClick={() => setShowAll((value) => !value)} className="text-amber-300">{showAll ? 'Show fewer' : 'Show all'}</Button>}
          </div>
          {filteredIssues.length === 0 ? <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300"><CheckCircle2 size={16} /> No findings match this filter.</div> : (
            <div className="space-y-2">
              {filteredIssues.slice(0, showAll ? undefined : 12).map((issue, index) => <div key={`${issue.entity}:${issue.slug}:${issue.code}:${index}`} className="flex flex-col sm:flex-row sm:items-start gap-2 rounded-lg border border-gray-800 bg-gray-950/40 p-3">
                <div className="flex items-center gap-2 shrink-0"><AlertTriangle size={14} className={issue.severity === 'error' ? 'text-red-400' : 'text-amber-400'} /><Badge variant="outline" className={issue.severity === 'error' ? 'border-red-500/30 text-red-300' : 'border-amber-500/30 text-amber-300'}>{issue.severity}</Badge></div>
                <div className="min-w-0 flex-1"><p className="text-sm text-white">{labelForCode(issue.code)} <span className="text-gray-500">· {issue.entity}: {issue.slug}</span></p><p className="text-xs text-gray-400 mt-1">{issue.message}</p></div>
                {issue.entity === 'product' && issue.slug && issue.slug !== '(missing)' && <a href={`/products/${encodeURIComponent(issue.slug)}`} target="_blank" rel="noreferrer" className="text-xs text-amber-300 hover:text-amber-200 shrink-0">View product</a>}
              </div>)}
            </div>
          )}
          <p className="text-[10px] text-gray-500">Generated {new Date(report.generatedAt).toLocaleString()}. Export respects the active severity and search filters. Findings are advisory; verify the exact product and variant before changing affiliate destinations.</p>
        </>}
      </CardContent>
    </Card>
  );
}
