'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface SiteAnalytics {
  totalPageViews: number;
  previousPeriodPageViews: number;
  pageViewChangePercent: number | null;
  totalClicks: number;
  topPageViews: Array<{ pagePath: string; pageViews: number | string }>;
  trafficSources: Array<{ source: string; pageViews: number | string }>;
  pageConversion: Array<{ pagePath: string; pageViews: number | string; outboundClicks: number | string; clicksPer100Views: number | string }>;
}

export function SiteAnalyticsPanel() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<SiteAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/affiliate-analytics?days=' + days, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin session expired. Sign in again.' : 'Site analytics are temporarily unavailable.');
      setData(await response.json() as SiteAnalytics);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Site analytics are temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  }, [days]);
  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-white flex items-center gap-2"><Activity size={16} className="text-amber-500" /> Site Traffic & Page Conversion</CardTitle>
            <p className="text-xs text-gray-400 mt-1">First-party page views and outbound clicks. No visitor IDs, IP addresses or full referrer URLs are stored.</p>
          </div>
          <div className="flex items-center gap-2">
            {[7, 30, 90].map((value) => <Button key={value} size="sm" variant={days === value ? 'default' : 'outline'} className={days === value ? 'bg-amber-500 text-gray-950 hover:bg-amber-400' : 'border-gray-700 text-gray-300'} onClick={() => setDays(value)}>{value} days</Button>)}
            <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <div className="flex justify-center py-6"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error ? <p className="text-sm text-rose-300">{error}</p> :
        data ? <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{Number(data.totalPageViews).toLocaleString()}</p><p className="text-[11px] text-gray-400">Page views · {days}d</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{Number(data.previousPeriodPageViews).toLocaleString()}</p><p className="text-[11px] text-gray-400">Previous period</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{data.pageViewChangePercent === null ? '—' : (data.pageViewChangePercent > 0 ? '+' : '') + data.pageViewChangePercent + '%'}</p><p className="text-[11px] text-gray-400">Page-view change</p></div>
            <div className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{Number(data.totalClicks).toLocaleString()}</p><p className="text-[11px] text-gray-400">Outbound affiliate clicks</p></div>
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-800 p-3">
              <h3 className="text-sm font-semibold text-white mb-2">Top pages by views</h3>
              {data.topPageViews.length ? data.topPageViews.slice(0, 8).map((row) => <div key={row.pagePath} className="flex items-center justify-between gap-3 border-b border-gray-800 py-2 text-xs last:border-0"><span className="text-gray-300 truncate">{row.pagePath}</span><span className="text-white tabular-nums">{Number(row.pageViews).toLocaleString()}</span></div>) : <p className="text-xs text-gray-500 py-3">Page-view data will appear as visitors browse the site.</p>}
            </div>
            <div className="rounded-lg border border-gray-800 p-3">
              <h3 className="text-sm font-semibold text-white mb-2">Traffic sources</h3>
              {data.trafficSources.length ? data.trafficSources.slice(0, 8).map((row) => <div key={row.source} className="flex items-center justify-between gap-3 border-b border-gray-800 py-2 text-xs last:border-0"><span className="text-gray-300 truncate">{row.source}</span><span className="text-white tabular-nums">{Number(row.pageViews).toLocaleString()}</span></div>) : <p className="text-xs text-gray-500 py-3">No traffic source data recorded yet.</p>}
            </div>
          </div>
          <div className="rounded-lg border border-gray-800 p-3">
            <h3 className="text-sm font-semibold text-white mb-1">Pages generating outbound clicks</h3>
            <p className="text-[11px] text-gray-500 mb-2">Clicks per 100 page views is a directional ratio, not a unique-visitor conversion rate.</p>
            {data.pageConversion.filter((row) => Number(row.outboundClicks) > 0).slice(0, 10).map((row) => <div key={row.pagePath} className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-3 border-b border-gray-800 py-2 text-xs last:border-0"><span className="truncate text-gray-300">{row.pagePath}</span><span className="text-gray-400">{Number(row.pageViews).toLocaleString()} views</span><span className="text-gray-300">{Number(row.outboundClicks).toLocaleString()} clicks</span><span className="font-medium text-amber-300">{Number(row.clicksPer100Views).toFixed(1)} / 100</span></div>)}
            {!data.pageConversion.some((row) => Number(row.outboundClicks) > 0) && <p className="text-xs text-gray-500 py-3">No page-to-click activity recorded in this period yet.</p>}
          </div>
        </div> : <div className="flex items-center gap-2 text-xs text-gray-500"><AlertTriangle size={14} /> No analytics report available.</div>}
      </CardContent>
    </Card>
  );
}
