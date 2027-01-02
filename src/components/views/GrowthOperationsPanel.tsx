'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Status = 'open' | 'in-progress' | 'done' | 'deferred';
interface Action {
  actionId: string; type: string; status: Status; path: string; title: string; entity: string; priority: number;
  reason: string; recommendedAction: string; evidence: string[];
  metrics: { searchClicks: number; searchImpressions: number; averagePosition: number | null; pageViews: number; outboundClicks: number; clicksPer100Views: number | null; indexationStatus: string; depth: number | null; inboundLinks: number };
}
interface Report {
  generatedAt: string;
  totals: { actions: number; open: number; inProgress: number; done: number; deferred: number; pages: number; searchDemand: number; indexation: number; conversion: number; discovery: number; contentReadiness: number; contentRefresh: number; productConversion: number; contentCluster: number };
  queue: Action[];
  data: { searchAvailable: boolean; searchPeriod: { periodStart: string; periodEnd: string } | null; analyticsAvailable: boolean; analyticsWindowDays: number; inspectedUrls: number };
}
const labels: Record<string, string> = {
  indexation: 'Indexation recovery', 'search-demand': 'Search demand', 'conversion-path': 'Affiliate journey',
  'internal-discovery': 'Internal discovery', 'content-readiness': 'Content readiness', 'content-refresh': 'Editorial refresh', 'product-conversion': 'Product conversion', 'content-cluster': 'Content clusters',
};
const statusLabels: Record<Status, string> = { open: 'Open', 'in-progress': 'In progress', done: 'Done', deferred: 'Deferred' };

export function GrowthOperationsPanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | Status>('open');
  const [saving, setSaving] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/admin/growth-operations', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin session expired. Sign in again.' : 'Growth operations report is unavailable.');
      setReport(await response.json() as Report);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Growth operations report is unavailable.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const updateStatus = async (actionId: string, status: Status) => {
    setSaving(actionId); setError(null);
    try {
      const response = await fetch('/api/admin/growth-operations', {
        method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId, status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Could not update action.');
      setReport((current) => current ? {
        ...current,
        queue: current.queue.map((item) => item.actionId === actionId ? { ...item, status } : item),
      } : current);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update action.');
    } finally { setSaving(null); }
  };

  const visible = useMemo(() => (report?.queue ?? []).filter((item) => filter === 'all' || item.status === filter), [report, filter]);

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-white flex items-center gap-2"><Activity size={16} className="text-amber-500" /> Growth Operations Workspace</CardTitle>
            <p className="text-xs text-gray-400 mt-1">One prioritized work queue joining Search Console demand, Google indexation, internal discovery, first-party traffic, affiliate activity, editorial refresh and product-level conversion diagnostics.</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? <div className="flex justify-center py-6"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error && !report ? <p className="text-sm text-rose-300">{error}</p> : report ? <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              ['Open', report.totals.open], ['In progress', report.totals.inProgress],
              ['Done', report.totals.done], ['Deferred', report.totals.deferred], ['Pages affected', report.totals.pages],
            ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{Number(value).toLocaleString()}</p><p className="text-[11px] text-gray-400">{label}</p></div>)}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-[11px]">
            {[
              ['Indexation', report.totals.indexation], ['Search demand', report.totals.searchDemand],
              ['Affiliate journey', report.totals.conversion], ['Discovery', report.totals.discovery],
              ['Content readiness', report.totals.contentReadiness], ['Editorial refresh', report.totals.contentRefresh], ['Product conversion', report.totals.productConversion], ['Content clusters', report.totals.contentCluster],
            ].map(([label, value]) => <div key={String(label)} className="rounded-md border border-gray-800 p-2 text-gray-300">{label}: <span className="font-semibold text-white">{value}</span></div>)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {(['open', 'in-progress', 'done', 'deferred', 'all'] as const).map((value) => <Button key={value} size="sm" variant={filter === value ? 'default' : 'outline'} className={filter === value ? 'bg-amber-500 text-gray-950 hover:bg-amber-400' : 'border-gray-700 text-gray-300'} onClick={() => setFilter(value)}>{value === 'all' ? 'All' : statusLabels[value]}</Button>)}
            </div>
            <span className="text-[10px] text-gray-500">{report.data.searchAvailable ? 'Search data: ' + report.data.searchPeriod?.periodStart + ' to ' + report.data.searchPeriod?.periodEnd : 'No Search Console query export imported'} · Analytics: last 90 days · Inspected URLs: {report.data.inspectedUrls}</span>
          </div>
          {error && <p className="text-xs text-rose-300">{error}</p>}
          {visible.length ? <div className="space-y-2">
            {visible.slice(0, 50).map((item) => (
              <div key={item.actionId} className="rounded-lg border border-gray-800 p-3 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0"><p className="text-xs font-semibold text-white">{item.title}</p><p className="text-[10px] text-gray-500">{item.path} · {item.entity} · {labels[item.type] ?? item.type}</p></div>
                  <span className="rounded-md border border-gray-700 px-2 py-1 text-[10px] text-amber-300">Priority {item.priority}/100</span>
                </div>
                <p className="text-xs text-gray-300">{item.reason}</p>
                <p className="text-xs text-gray-400">{item.recommendedAction}</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-gray-500">
                  {item.metrics.searchImpressions > 0 && <span>{item.metrics.searchImpressions.toLocaleString()} impressions · pos {item.metrics.averagePosition?.toFixed(1)}</span>}
                  {item.metrics.pageViews > 0 && <span>{item.metrics.pageViews.toLocaleString()} views</span>}
                  {item.metrics.outboundClicks > 0 && <span>{item.metrics.outboundClicks.toLocaleString()} outbound clicks</span>}
                  {item.metrics.indexationStatus !== 'not-inspected' && <span>Google: {item.metrics.indexationStatus}</span>}
                  <span>Depth {item.metrics.depth ?? 'unreachable'} · {item.metrics.inboundLinks} inbound links</span>
                </div>
                {item.evidence.length > 0 && <ul className="list-disc pl-4 text-[10px] text-gray-500">{item.evidence.map((entry) => <li key={entry}>{entry}</li>)}</ul>}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-800 pt-2">
                  <a href={item.path} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300">Open page <ExternalLink size={11} /></a>
                  <div className="flex items-center gap-2">
                    {saving === item.actionId && <Loader2 size={13} className="animate-spin text-amber-400" />}
                    <select value={item.status} disabled={saving === item.actionId} onChange={(event) => void updateStatus(item.actionId, event.target.value as Status)} className="h-8 rounded-md border border-gray-700 bg-gray-800 px-2 text-xs text-white">
                      {(['open', 'in-progress', 'done', 'deferred'] as Status[]).map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}
            {visible.length > 50 && <p className="text-xs text-gray-500">Showing 50 of {visible.length} actions. Highest priorities appear first.</p>}
          </div> : <div className="rounded-lg border border-gray-800 p-5 text-center"><CheckCircle2 size={20} className="mx-auto mb-2 text-emerald-400" /><p className="text-sm text-gray-300">No actions in this status.</p></div>}
          <p className="text-[10px] text-gray-500">Search data is query/page export data, traffic is first-party event data, and indexation is based on imported Google inspections. A low outbound-click ratio is directional, not an Amazon sales or commission measure. Marking work complete changes only this private admin task status.</p>
          <p className="text-[10px] text-gray-500">Last refreshed {new Date(report.generatedAt).toLocaleString()}.</p>
        </> : null}
      </CardContent>
    </Card>
  );
}
