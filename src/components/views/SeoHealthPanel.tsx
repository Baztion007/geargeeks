'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface SeoReport {
  generatedAt: string;
  totals: { pages: number; errors: number; warnings: number; averageScore: number; byIntent: Record<string, number> };
  evidence: { pages: number; sourcedPages: number; missingSources: number; missingModelIdentifiers: number; missingIndependentCorroboration: number; invalidSources: number; staleSources: number; unsupportedTestingClaims: number };
  issues: Array<{ code: string; severity: 'error' | 'warning'; entity: string; slug: string; message: string }>;
}

export function SeoHealthPanel() {
  const [report, setReport] = useState<SeoReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/seo-health', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin session expired. Sign in again.' : 'SEO health report is temporarily unavailable.');
      setReport(await response.json() as SeoReport);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'SEO health report is temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-white flex items-center gap-2"><Search size={16} className="text-amber-500" /> SEO & Search Intent Health</CardTitle>
            <p className="text-xs text-gray-400 mt-1">Editorial readiness checks across product, category, guide and article pages—not Google ranking or traffic data.</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <div className="flex justify-center py-6"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error ? <p className="text-sm text-rose-300">{error}</p> :
        report ? <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{report.totals.pages}</p><p className="text-[11px] text-gray-400">Audited pages</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{report.totals.averageScore}</p><p className="text-[11px] text-gray-400">Average readiness / 100</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-rose-300">{report.totals.errors}</p><p className="text-[11px] text-gray-400">Errors</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-amber-300">{report.totals.warnings}</p><p className="text-[11px] text-gray-400">Review warnings</p></div>
          </div>
          <div className="rounded-lg border border-gray-700 bg-gray-800/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold text-white">Editorial evidence coverage</h3><span className="text-xs text-gray-400">{report.evidence.sourcedPages} / {report.evidence.pages} pages with recorded sources</span></div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div><p className="font-semibold text-amber-300">{report.evidence.missingSources}</p><p className="text-gray-400">Missing sources</p></div>
              <div><p className="font-semibold text-rose-300">{report.evidence.invalidSources}</p><p className="text-gray-400">Invalid references</p></div>
              <div><p className="font-semibold text-amber-300">{report.evidence.staleSources}</p><p className="text-gray-400">Stale references</p></div>
              <div><p className="font-semibold text-rose-300">{report.evidence.unsupportedTestingClaims}</p><p className="text-gray-400">Testing-claim flags</p></div>
              <div><p className="font-semibold text-amber-300">{report.evidence.missingModelIdentifiers}</p><p className="text-gray-400">Missing exact model IDs</p></div>
              <div><p className="font-semibold text-amber-300">{report.evidence.missingIndependentCorroboration}</p><p className="text-gray-400">Needs independent sources</p></div>
            </div>
          </div>
          {report.issues.filter((issue) => issue.code.includes('source') || issue.code.includes('research') || issue.code.includes('model-identifier') || issue.code.includes('testing-claim')).length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-white">Evidence review queue</h3>
              {report.issues.filter((issue) => issue.code.includes('source') || issue.code.includes('research') || issue.code.includes('model-identifier') || issue.code.includes('testing-claim')).slice(0, 8).map((issue, index) => (
                <div key={issue.entity + issue.slug + issue.code + index} className="border-b border-gray-800 pb-2 text-xs last:border-0">
                  <p className={issue.severity === 'error' ? 'text-rose-300' : 'text-amber-300'}>{issue.message}</p>
                  <p className="mt-1 text-gray-500">{issue.entity} · /{issue.slug}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2 text-[11px]">
            {Object.entries(report.totals.byIntent).map(([intent, count]) => <span key={intent} className="rounded-md border border-gray-700 px-2 py-1 text-gray-300">{intent.replace('-', ' ')}: {count}</span>)}
          </div>
          {report.issues.length ? <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">Priority review items</h3>
            {report.issues.slice(0, 8).map((issue, index) => <div key={issue.entity + issue.slug + issue.code + index} className="flex gap-2 border-b border-gray-800 pb-2 text-xs last:border-0">
              {issue.severity === 'error' ? <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-400" /> : <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />}
              <div className="min-w-0"><p className="text-gray-200">{issue.message}</p><p className="mt-1 text-gray-500">{issue.entity} · /{issue.slug} · {issue.code}</p></div>
            </div>)}
          </div> : <p className="text-sm text-emerald-300 flex items-center gap-2"><CheckCircle2 size={15} /> No SEO quality issues were found in the current audit.</p>}
          <p className="text-[10px] text-gray-500">Last checked {new Date(report.generatedAt).toLocaleString()}. Readiness scores are internal editorial signals, not search-engine scores.</p>
        </div> : null}
      </CardContent>
    </Card>
  );
}
