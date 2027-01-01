'use client';

import { useCallback, useEffect, useState } from 'react';
import { BarChart3, ExternalLink, Loader2, RefreshCw, Search, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface Opportunity {
  query: string; path: string; title: string; type: string; priority: number;
  clicks: number; impressions: number; ctr: number; position: number;
  benchmarkClickGap: number; depth: number | null; inbound: number;
  relatedPages: string[]; action: string;
}
interface TrendItem {
  query: string; path: string; trend: string; currentClicks: number; previousClicks: number;
  currentImpressions: number; previousImpressions: number; clickChangePercent: number | null;
  impressionChangePercent: number | null; positionChange: number | null;
}
interface Report {
  generatedAt: string;
  dataAvailable: boolean;
  dataNote: string;
  totals: { rows: number; queries: number; pages: number; clicks: number; impressions: number; opportunities: number; multiPageQueries: number };
  queue: Opportunity[];
  comparison: { available: boolean; reason: string; currentDays: number; previousDays: number; items: TrendItem[] };
  topQueries: Array<{ query: string; clicks: number; impressions: number; pages: number }>;
  periods: Array<{ startDate: string; endDate: string }>;
}
const typeLabel = (type: string) => ({
  'striking-distance': 'Near page-one gains',
  'low-ctr': 'CTR improvement',
  'page-one-opportunity': 'Page-one opportunity',
  'content-relevance': 'Content relevance review',
  'multi-page-query': 'Multiple ranking pages',
}[type] ?? type);

export function OrganicSearchOpportunityPanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/admin/organic-search-opportunities', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin session expired. Sign in again.' : 'Organic search report is unavailable.');
      setReport(await response.json() as Report);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Organic search report is unavailable.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const importData = async () => {
    setMessage(null); setError(null);
    let payload: unknown;
    try { payload = JSON.parse(importText); }
    catch { setError('The Search Console export is not valid JSON.'); return; }
    setImporting(true);
    try {
      const response = await fetch('/api/admin/organic-search-opportunities', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const result = await response.json() as { imported?: number; rejected?: number; error?: string; periodStart?: string; periodEnd?: string };
      if (!response.ok) throw new Error(result.error || 'Import failed.');
      setMessage('Imported ' + (result.imported ?? 0) + ' query-page rows for ' + result.periodStart + ' to ' + result.periodEnd + '; rejected ' + (result.rejected ?? 0) + '.');
      setImportText('');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Import failed.');
    } finally { setImporting(false); }
  };

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-white flex items-center gap-2"><BarChart3 size={16} className="text-amber-500" /> Organic Search Opportunity Intelligence</CardTitle>
            <p className="text-xs text-gray-400 mt-1">Prioritizes real query-to-page Search Console data against the site's content and internal discovery graph.</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? <div className="flex justify-center py-6"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error && !report ? <p className="text-sm text-rose-300">{error}</p> : report ? <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              ['Queries', report.totals.queries], ['Pages', report.totals.pages],
              ['Impressions', report.totals.impressions], ['Clicks', report.totals.clicks],
            ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{Number(value).toLocaleString()}</p><p className="text-[11px] text-gray-400">{label}</p></div>)}
          </div>
          <div className="rounded-lg border border-gray-700 p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white"><Upload size={14} className="text-amber-400" /> Import Search Console query + page data</div>
            <p className="text-xs text-gray-400">Export Search Console performance with both dimensions: Query and Page. Paste the JSON response from OpenSEO using dimensions ["query","page"], including startDate, endDate and rows. The latest imported date window drives the queue.</p>
            <Textarea value={importText} onChange={(event) => setImportText(event.target.value)} rows={5} placeholder={'{\n  "startDate": "2026-10-01",\n  "endDate": "2026-12-31",\n  "rows": [\n    { "keys": ["travel charging kit", "https://geargeekz.ridgepix.workers.dev/blog/travel-charging"], "clicks": 0, "impressions": 120, "position": 8.2 }\n  ]\n}'} className="bg-gray-950 border-gray-700 text-gray-200 text-xs font-mono" />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" onClick={() => void importData()} disabled={importing || !importText.trim()} className="bg-amber-500 text-gray-950 hover:bg-amber-400">{importing ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Upload size={14} className="mr-1" />} Import query data</Button>
              {message && <span className="text-xs text-emerald-300">{message}</span>}
              {error && <span className="text-xs text-rose-300">{error}</span>}
            </div>
          </div>
          {report.dataAvailable ? <>
            <div className="flex flex-wrap justify-between gap-2 text-xs text-gray-400">
              <span>Reporting window: {report.periods[0]?.startDate} to {report.periods[0]?.endDate}</span>
              <span>{report.totals.opportunities} review signals · {report.totals.multiPageQueries} queries with multiple ranking pages</span>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-white">Prioritized editorial and SEO actions</h3>
              {report.queue.slice(0, 25).map((item, index) => (
                <div key={item.type + ':' + item.query + ':' + item.path + ':' + index} className="rounded-lg border border-gray-800 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0"><p className="text-xs font-semibold text-white">{item.query}</p><p className="text-[10px] text-gray-500">{item.title} · {item.path}</p></div>
                    <span className="rounded-md border border-gray-700 px-2 py-1 text-[10px] text-amber-300">Priority {item.priority}/100</span>
                  </div>
                  <p className="text-[11px] text-gray-400">{typeLabel(item.type)}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-gray-400"><span>{item.impressions.toLocaleString()} impressions</span><span>{item.clicks.toLocaleString()} clicks</span><span>CTR {(item.ctr * 100).toFixed(2)}%</span><span>Avg. position {item.position.toFixed(1)}</span><span>Depth {item.depth ?? 'unreachable'}</span><span>{item.inbound} inbound links</span>{item.benchmarkClickGap > 0 && <span>Illustrative CTR gap: {item.benchmarkClickGap} clicks</span>}</div>
                  <p className="text-xs text-gray-300">{item.action}</p>
                  {item.relatedPages.length > 0 && <p className="text-[11px] text-gray-500">Other pages for this query: {item.relatedPages.join(', ')}</p>}
                  <a href={item.path} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300">Open page <ExternalLink size={11} /></a>
                </div>
              ))}
              {!report.queue.length && <p className="text-sm text-gray-400">No actionable query-page opportunities meet the current evidence thresholds. Keep collecting data rather than manufacturing content tasks.</p>}
            </div>
            <div className="rounded-lg border border-gray-800 p-3 space-y-2">
              <h3 className="text-sm font-semibold text-white">Search trend comparison</h3>
              {report.comparison.available ? <>
                <p className="text-[10px] text-gray-500">Equal-length windows · {report.comparison.currentDays} days each · gains and declines are query + page level.</p>
                {report.comparison.items.slice(0, 10).map((item) => <div key={item.query + ':' + item.path} className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800/70 pb-2 last:border-0">
                  <div className="min-w-0"><p className="text-xs text-gray-200">{item.query}</p><p className="text-[10px] text-gray-500 truncate">{item.path}</p></div>
                  <div className="text-right text-[10px] text-gray-400"><p className={item.trend === 'gaining' || item.trend === 'new-query' ? 'text-emerald-300' : item.trend === 'declining' || item.trend === 'lost-query' ? 'text-rose-300' : 'text-gray-300'}>{item.trend.replaceAll('-', ' ')}</p><p>Impressions {item.impressionChangePercent === null ? 'n/a' : (item.impressionChangePercent > 0 ? '+' : '') + item.impressionChangePercent + '%'}</p><p>Position {item.positionChange === null ? 'n/a' : (item.positionChange > 0 ? '+' : '') + item.positionChange.toFixed(1)}</p></div>
                </div>)}
              </> : <p className="text-xs text-gray-400">{report.comparison.reason}</p>}
            </div>
            <div className="rounded-lg border border-gray-800 p-3">
              <h3 className="text-sm font-semibold text-white mb-2">Top observed queries</h3>
              <div className="space-y-2">
                {report.topQueries.slice(0, 10).map((item) => <div key={item.query} className="flex items-center justify-between gap-3 text-xs"><span className="text-gray-300 truncate">{item.query}</span><span className="shrink-0 text-gray-500">{item.impressions} imp · {item.clicks} clicks · {item.pages} page(s)</span></div>)}
              </div>
            </div>
          </> : <p className="text-sm text-gray-400">{report.dataNote}</p>}
          <p className="text-[10px] text-gray-500">Priority is a relative heuristic, not a forecast. CTR reference gaps are illustrative and are not site-specific expected traffic. Multiple pages for one query are a review signal, not proof of keyword cannibalization. No new content is recommended without observed data.</p>
        </> : null}
      </CardContent>
    </Card>
  );
}
