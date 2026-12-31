'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Entity = 'product' | 'category' | 'brand' | 'guide' | 'article';
interface IndexabilityReport {
  generatedAt: string;
  totals: {
    pages: number;
    indexable: number;
    excluded: number;
    byEntity: Record<Entity, { total: number; indexable: number; excluded: number }>;
  };
  excluded: Array<{ entity: Entity; slug: string; indexable: boolean; reasons: string[] }>;
}

export function SearchIndexabilityPanel() {
  const [report, setReport] = useState<IndexabilityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/search-indexability', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin session expired. Sign in again.' : 'Search indexability report is temporarily unavailable.');
      setReport(await response.json() as IndexabilityReport);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Search indexability report is temporarily unavailable.');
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
            <CardTitle className="text-base text-white flex items-center gap-2"><Search size={16} className="text-amber-500" /> Search Indexability & Sitemap Eligibility</CardTitle>
            <p className="text-xs text-gray-400 mt-1">Live catalogue policy checks used to decide which product, category, brand, guide and article URLs belong in the XML sitemap.</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <div className="flex justify-center py-6"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error ? <p className="text-sm text-rose-300">{error}</p> :
        report ? <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{report.totals.pages}</p><p className="text-[11px] text-gray-400">Reviewed URLs</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-emerald-300">{report.totals.indexable}</p><p className="text-[11px] text-gray-400">Sitemap eligible</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-amber-300">{report.totals.excluded}</p><p className="text-[11px] text-gray-400">Excluded by policy</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{Object.values(report.totals.byEntity).reduce((sum, value) => sum + value.total, 0)}</p><p className="text-[11px] text-gray-400">Catalogue records</p></div>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {Object.entries(report.totals.byEntity).map(([entity, counts]) => <span key={entity} className="rounded-md border border-gray-700 px-2 py-1 text-gray-300">{entity}: {counts.indexable}/{counts.total} eligible</span>)}
          </div>
          {report.excluded.length ? <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">URLs excluded from search discovery</h3>
            {report.excluded.slice(0, 12).map((entry) => <div key={entry.entity + entry.slug} className="flex gap-2 border-b border-gray-800 pb-2 text-xs last:border-0">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <p className="text-gray-200">{entry.entity} · /{entry.slug}</p>
                {entry.reasons.map((reason) => <p key={reason} className="mt-1 text-gray-400">{reason}</p>)}
              </div>
            </div>)}
            {report.excluded.length > 12 && <p className="text-[11px] text-gray-500">Showing 12 of {report.excluded.length} excluded records. See the API response for the complete report.</p>}
          </div> : <p className="text-sm text-emerald-300 flex items-center gap-2"><CheckCircle2 size={15} /> All reviewed catalogue records meet the current sitemap policy.</p>}
          <p className="text-[10px] text-gray-500">Last checked {new Date(report.generatedAt).toLocaleString()}. Sitemap eligibility is an internal quality rule, not a Google indexing verdict or ranking signal.</p>
        </div> : null}
      </CardContent>
    </Card>
  );
}
