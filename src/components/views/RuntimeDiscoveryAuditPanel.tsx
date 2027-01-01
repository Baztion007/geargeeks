'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, ExternalLink, Loader2, RefreshCw, Route, Sitemap, Unplug } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Finding { path: string; title?: string; entity?: string; reason?: string; depth?: number | null; inbound?: number; }
interface AuditReport {
  generatedAt: string;
  canonicalOrigin: string;
  databaseComplete: boolean;
  database: Record<string, boolean>;
  databaseWarnings: string[];
  totals: Record<string, number>;
  missingFromSitemap: Finding[];
  sitemapWithoutGraph: Finding[];
  invalidUrls: Array<{ url: string; reason: string }>;
  duplicateUrls: string[];
  graphIssues: Array<{ code: string; path: string; message: string }>;
  scope: string;
  error?: string;
}

const metricLabels = [
  ['Sitemap URLs', 'sitemapUrls'],
  ['Valid unique', 'validUniqueUrls'],
  ['Graph pages', 'graphPages'],
  ['Reachable', 'graphReachable'],
  ['Missing from sitemap', 'missingFromSitemap'],
  ['Sitemap-only routes', 'sitemapWithoutGraph'],
  ['Invalid URLs', 'invalidUrls'],
  ['Duplicates', 'duplicateUrls'],
] as const;

export function RuntimeDiscoveryAuditPanel() {
  const [report, setReport] = useState<AuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/admin/discovery-audit', { credentials: 'same-origin', cache: 'no-store' });
      const data = await response.json() as AuditReport;
      if (!response.ok) throw new Error(data.error || 'Runtime discovery audit is unavailable.');
      setReport(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Runtime discovery audit is unavailable.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-white flex items-center gap-2"><Sitemap size={16} className="text-amber-500" /> Live Sitemap & Discovery Integrity</CardTitle>
            <p className="mt-1 text-xs text-gray-400">Compares the production sitemap with the application's modeled internal discovery graph and database read health.</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? <div className="flex justify-center py-5"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error ? <p className="text-sm text-rose-300">{error}</p> : report ? <>
          <div className={report.databaseComplete ? 'rounded-lg border border-emerald-900 bg-emerald-950/30 p-3' : 'rounded-lg border border-amber-800 bg-amber-950/30 p-3'}>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              {report.databaseComplete ? <CheckCircle2 size={14} className="text-emerald-400" /> : <AlertTriangle size={14} className="text-amber-400" />}
              Database reads {report.databaseComplete ? 'complete' : 'incomplete'}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(report.database ?? {}).map(([name, ok]) => <span key={name} className={ok ? 'rounded border border-gray-700 px-2 py-1 text-[10px] text-gray-300' : 'rounded border border-amber-700 px-2 py-1 text-[10px] text-amber-300'}><Database size={10} className="mr-1 inline" />{name}: {ok ? 'OK' : 'failed'}</span>)}
            </div>
            {report.databaseWarnings?.map(warning => <p key={warning} className="mt-2 text-[10px] text-amber-300">{warning}</p>)}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {metricLabels.map(([label, key]) => <div key={key} className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{report.totals?.[key] ?? 0}</p><p className="text-[11px] text-gray-400">{label}</p></div>)}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <section className="rounded-lg border border-gray-800 p-3">
              <h3 className="mb-2 text-xs font-semibold text-white">Modeled pages missing from sitemap</h3>
              {report.missingFromSitemap?.length ? <ul className="max-h-56 space-y-2 overflow-auto">{report.missingFromSitemap.slice(0, 20).map(item => <li key={item.path} className="text-[11px]"><p className="text-gray-200">{item.title || item.path}</p><p className="text-gray-500">{item.path} · {item.entity} · depth {item.depth ?? 'unreachable'} · inbound {item.inbound ?? 0}</p></li>)}</ul> : <p className="text-[11px] text-emerald-300">No modeled content pages missing from the sitemap.</p>}
            </section>
            <section className="rounded-lg border border-gray-800 p-3">
              <h3 className="mb-2 text-xs font-semibold text-white">Sitemap URLs absent from modeled graph</h3>
              {report.sitemapWithoutGraph?.length ? <ul className="max-h-56 space-y-2 overflow-auto">{report.sitemapWithoutGraph.slice(0, 20).map(item => <li key={item.path} className="text-[11px]"><p className="text-gray-200">{item.path}</p><p className="text-gray-500">{item.reason}</p></li>)}</ul> : <p className="text-[11px] text-emerald-300">No unexplained sitemap-only routes.</p>}
            </section>
          </div>
          {(report.invalidUrls?.length || report.duplicateUrls?.length || report.graphIssues?.length) ? <div className="rounded-lg border border-gray-800 p-3 space-y-1">
            <h3 className="text-xs font-semibold text-white">Additional integrity findings</h3>
            {report.invalidUrls?.slice(0, 5).map(item => <p key={item.url} className="text-[10px] text-rose-300">{item.url}: {item.reason}</p>)}
            {report.duplicateUrls?.slice(0, 5).map(url => <p key={url} className="text-[10px] text-amber-300">Duplicate: {url}</p>)}
            {report.graphIssues?.slice(0, 10).map((item, index) => <p key={item.code + item.path + index} className="text-[10px] text-gray-400">{item.code}: {item.path} — {item.message}</p>)}
          </div> : null}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500">
            <span>Generated {new Date(report.generatedAt).toLocaleString()} · {report.canonicalOrigin}</span>
            <span className="inline-flex items-center gap-1"><Route size={11} /> Modeled graph, not a Googlebot crawl</span>
          </div>
          <p className="text-[10px] text-gray-500">{report.scope}</p>
        </> : null}
      </CardContent>
    </Card>
  );
}
