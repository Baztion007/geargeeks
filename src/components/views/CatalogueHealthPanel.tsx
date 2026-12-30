'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface CatalogueIssue {
  code: string;
  severity: 'error' | 'warning';
  entity: string;
  slug: string;
  message: string;
}
interface CatalogueReport {
  generatedAt: string;
  totals: { products: number; categories: number; brands: number; errors: number; warnings: number; score: number };
  issues: CatalogueIssue[];
  byCode: Record<string, number>;
}

const labelForCode = (code: string) => code.replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

export function CatalogueHealthPanel() {
  const [report, setReport] = useState<CatalogueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [severity, setSeverity] = useState<'all' | 'error' | 'warning'>('all');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/catalogue-health', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(response.status === 401
        ? 'Admin session expired. Sign in again to view catalogue health.'
        : 'Catalogue health report is temporarily unavailable.');
      const payload = await response.json() as CatalogueReport;
      setReport(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load catalogue health.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const visibleIssues = useMemo(() => {
    const issues = report?.issues ?? [];
    return (severity === 'all' ? issues : issues.filter((issue) => issue.severity === severity)).slice(0, 12);
  }, [report, severity]);

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base text-white flex items-center gap-2">
            <ShieldCheck size={17} className="text-amber-400" /> Catalogue health & remediation
          </CardTitle>
          <p className="text-xs text-gray-400 mt-1">Live checks for product data, images, category links and effective affiliate destinations.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="border-gray-700 text-gray-300">
          <RefreshCw size={13} className={loading ? 'mr-1 animate-spin' : 'mr-1'} /> Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        {loading && !report ? <p className="text-sm text-gray-400">Running catalogue checks…</p> : report && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-gray-800 bg-gray-950/60 p-3">
                <p className="text-xs text-gray-400">Quality score</p>
                <p className="text-2xl font-semibold text-white">{report.totals.score}<span className="text-xs text-gray-500">/100</span></p>
              </div>
              <div className="rounded-lg border border-gray-800 bg-gray-950/60 p-3">
                <p className="text-xs text-gray-400">Products checked</p>
                <p className="text-2xl font-semibold text-white">{report.totals.products}</p>
              </div>
              <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                <p className="text-xs text-red-300">Errors</p>
                <p className="text-2xl font-semibold text-white">{report.totals.errors}</p>
              </div>
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                <p className="text-xs text-amber-300">Warnings</p>
                <p className="text-2xl font-semibold text-white">{report.totals.warnings}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-400">Show:</span>
              {(['all', 'error', 'warning'] as const).map((value) => (
                <Button key={value} size="sm" variant={severity === value ? 'default' : 'outline'}
                  onClick={() => setSeverity(value)}
                  className={severity === value ? 'bg-amber-500 text-gray-950 hover:bg-amber-400' : 'border-gray-700 text-gray-300'}>
                  {value === 'all' ? 'All issues' : value === 'error' ? 'Errors' : 'Warnings'}
                </Button>
              ))}
              <span className="text-xs text-gray-500 ml-auto">{report.issues.length} total findings</span>
            </div>
            {visibleIssues.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
                <CheckCircle2 size={16} /> No findings in this filter.
              </div>
            ) : (
              <div className="space-y-2">
                {visibleIssues.map((issue, index) => (
                  <div key={`${issue.entity}:${issue.slug}:${issue.code}:${index}`} className="flex flex-col sm:flex-row sm:items-start gap-2 rounded-lg border border-gray-800 bg-gray-950/40 p-3">
                    <div className="flex items-center gap-2 shrink-0">
                      {issue.severity === 'error'
                        ? <AlertTriangle size={14} className="text-red-400" />
                        : <AlertTriangle size={14} className="text-amber-400" />}
                      <Badge variant="outline" className={issue.severity === 'error' ? 'border-red-500/30 text-red-300' : 'border-amber-500/30 text-amber-300'}>{issue.severity}</Badge>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white">{labelForCode(issue.code)} <span className="text-gray-500">· {issue.slug}</span></p>
                      <p className="text-xs text-gray-400 mt-1">{issue.message}</p>
                    </div>
                    {issue.entity === 'product' && issue.slug && issue.slug !== '(missing)' && (
                      <a href={`/products/${encodeURIComponent(issue.slug)}`} target="_blank" rel="noreferrer" className="text-xs text-amber-300 hover:text-amber-200 shrink-0">View product</a>
                    )}
                  </div>
                ))}
                {report.issues.length > visibleIssues.length && <p className="text-xs text-gray-500">Showing {visibleIssues.length} findings. Use the Products admin filter for the full destination-review queue.</p>}
              </div>
            )}
            <p className="text-[10px] text-gray-500">Generated {new Date(report.generatedAt).toLocaleString()}. Search fallbacks are flagged for manual product verification; no ASIN is guessed or auto-replaced.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
