'use client';

import { useCallback, useEffect, useState } from 'react';
import { Copy, ExternalLink, Loader2, RefreshCw, SearchCheck, Upload } from 'lucide-react';
import { inspectionBatchUrls } from '@/lib/indexation-workbench';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface QueueItem {
  path: string; title: string; entity: string; status: string; priority: number;
  depth: number | null; inbound: number; coverageState: string; lastCrawlTime: string;
  inspectedAt: string; stale: boolean; googleCanonical: string; userCanonical: string; action: string; inspectionUrl: string;
  sitemapEligible: boolean; eligibilityReasons: string[];
  diagnosis: { code: string; severity: string; title: string; explanation: string; action: string; requestReinspection: boolean };
  historyCount: number; previousStatus: string; statusChanged: boolean; transition: string;
  qualityScore: number | null; qualityBand: 'strong' | 'review' | 'weak' | 'excluded' | 'unscored'; qualityWordCount: number | null;
  qualityFindings: Array<{ code: string; severity: 'error' | 'warning'; message: string }>;
  readinessActions: string[];
}
interface Report { generatedAt: string; totals: Record<string, number>; queue: QueueItem[]; qualitySummary?: { pages: number; errors: number; warnings: number; averageScore: number }; history?: { snapshots: number; urlsWithHistory: number; recovered: number; deteriorated: number; changed: number }; }
const statusLabel = (status: string) => status === 'not-inspected' ? 'Not inspected' : status.replaceAll('-', ' ');
const canonicalMismatch = (google: string, declared: string) => {
  const trim = (value: string) => { let result = value; while (result.endsWith('/')) result = result.slice(0, -1); return result; };
  return !!google && !!declared && trim(google) !== trim(declared);
};

export function IndexationRecoveryPanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedBatch, setCopiedBatch] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch('/api/admin/indexation-recovery', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin session expired. Sign in again.' : 'Indexation recovery report is unavailable.');
      setReport(await response.json() as Report);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Indexation recovery report is unavailable.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const copyNextInspectionBatch = async () => {
    const urls = inspectionBatchUrls(report?.queue ?? [], 10);
    if (!urls.length) { setError('There are no eligible non-indexed URLs ready for an inspection batch.'); return; }
    try {
      await navigator.clipboard.writeText(urls.join('\\n'));
      setCopiedBatch(true);
      setMessage('Copied ' + urls.length + ' prioritized URLs. Inspect each in Search Console, then import the returned results below.');
      setError(null);
      window.setTimeout(() => setCopiedBatch(false), 2500);
    } catch {
      setCopiedBatch(false);
      setError('Clipboard access was blocked. Open the individual Google inspection links in the queue instead.');
    }
  };

  const importInspections = async () => {
    setMessage(null); setError(null);
    let payload: unknown;
    try { payload = JSON.parse(importText); }
    catch { setError('The inspection data is not valid JSON.'); return; }
    setImporting(true);
    try {
      const response = await fetch('/api/admin/indexation-recovery', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const result = await response.json() as { imported?: number; rejected?: number; error?: string };
      if (!response.ok) throw new Error(result.error || 'Import failed.');
      setMessage('Imported ' + (result.imported ?? 0) + ' inspection records; rejected ' + (result.rejected ?? 0) + ' invalid or off-site records.');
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
            <CardTitle className="text-base text-white flex items-center gap-2"><SearchCheck size={16} className="text-amber-500" /> Google Indexation Recovery Center</CardTitle>
            <p className="text-xs text-gray-400 mt-1">Root-cause diagnosis combining Google inspection, the site's noindex/sitemap policy, internal discovery and inspection history.</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} className="text-gray-300"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? <div className="flex justify-center py-6"><Loader2 size={18} className="animate-spin text-amber-500" /></div> :
        error && !report ? <p className="text-sm text-rose-300">{error}</p> : report ? <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              ['Tracked URLs', report.totals.pages ?? 0],
              ['Google indexed', report.totals.indexed ?? 0],
              ['Not indexed / other', (report.totals['discovered-not-indexed'] ?? 0) + (report.totals['crawled-not-indexed'] ?? 0) + (report.totals.blocked ?? 0) + (report.totals['duplicate-canonical'] ?? 0) + (report.totals.unknown ?? 0) + (report.totals['other-not-indexed'] ?? 0)],
              ['Awaiting inspection', report.totals.uninspected ?? 0],
              ['Intentionally excluded', report.totals.excludedByPolicy ?? 0],
            ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-gray-800 p-3"><p className="text-xl font-bold text-white">{value}</p><p className="text-[11px] text-gray-400">{label}</p></div>)}
          </div>
          {report.qualitySummary && <p className="text-[11px] text-gray-400">On-site quality audit: {report.qualitySummary.pages} pages · average score {report.qualitySummary.averageScore}/100 · {report.qualitySummary.errors} errors · {report.qualitySummary.warnings} warnings. These are site-owned checks, not Google ranking scores.</p>}
          <div className="rounded-lg border border-gray-700 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="text-xs font-semibold text-white">Next inspection batch</p><p className="text-[10px] text-gray-400">Selects up to 10 highest-priority, sitemap-eligible URLs that are not currently indexed. This does not submit URLs to Google.</p></div>
              <Button size="sm" variant="outline" onClick={() => void copyNextInspectionBatch()} disabled={!report.queue.some(item => item.sitemapEligible && item.status !== 'indexed')} className="border-gray-700 text-gray-200"><Copy size={13} className="mr-1" />{copiedBatch ? 'Copied' : 'Copy next 10 URLs'}</Button>
            </div>
          </div>
          <div className="rounded-lg border border-gray-700 p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white"><Upload size={14} className="text-amber-400" /> Import genuine Search Console inspection results</div>
            <p className="text-xs text-gray-400">Paste the JSON object returned by the URL Inspection workflow with a results array. Only same-site URLs are stored. Imports update the latest status and append to a bounded 12-snapshot history per URL.</p>
            <Textarea value={importText} onChange={(event) => setImportText(event.target.value)} rows={5} placeholder={'{\n  "results": [\n    { "url": "https://geargeekz.ridgepix.workers.dev/", "result": { "indexStatusResult": { "coverageState": "Submitted and indexed", "verdict": "PASS" } } }\n  ]\n}'} className="bg-gray-950 border-gray-700 text-gray-200 text-xs font-mono" />
            <div className="flex items-center gap-3">
              <Button size="sm" onClick={() => void importInspections()} disabled={importing || !importText.trim()} className="bg-amber-500 text-gray-950 hover:bg-amber-400">{importing ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Upload size={14} className="mr-1" />} Import inspection JSON</Button>
              {message && <span className="text-xs text-emerald-300">{message}</span>}
              {error && <span className="text-xs text-rose-300">{error}</span>}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">Prioritized remediation queue</h3>
              {report.history && <span className="text-[10px] text-gray-500">History: {report.history.snapshots} snapshots · {report.history.recovered} recovered · {report.history.deteriorated} deteriorated · {report.history.changed} changed</span>}
            </div>
            {report.queue.slice(0, 20).map((item) => (
              <div key={item.path} className="rounded-lg border border-gray-800 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0"><p className="text-xs font-medium text-white truncate">{item.title}</p><p className="text-[10px] text-gray-500">{item.path} · {item.entity} · priority {item.priority}/100</p></div>
                  <span className="rounded-md border border-gray-700 px-2 py-1 text-[10px] text-amber-300">{statusLabel(item.status)}</span>
                </div>
                <div className="rounded-md border border-gray-800 bg-gray-950/60 p-2 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-white">{item.diagnosis.title}</span>
                    <span className={item.diagnosis.severity === 'critical' ? 'text-[10px] text-rose-300' : item.diagnosis.severity === 'high' ? 'text-[10px] text-amber-300' : 'text-[10px] text-gray-400'}>{item.diagnosis.severity}</span>
                    <span className={item.sitemapEligible ? 'text-[10px] text-emerald-300' : 'text-[10px] text-gray-400'}>{item.sitemapEligible ? 'Sitemap eligible' : 'Excluded by site policy'}</span>
                  </div>
                  <p className="text-[11px] text-gray-400">{item.diagnosis.explanation}</p>
                  <p className="text-xs text-gray-200">{item.diagnosis.action}</p>
                  {item.eligibilityReasons.length > 0 && <ul className="list-disc pl-4 text-[10px] text-gray-500">{item.eligibilityReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
                </div>
                <div className="rounded-md border border-gray-800 p-2 space-y-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-white">Page readiness</span><span className="text-[10px] text-gray-400">{item.qualityBand}</span>{item.qualityScore !== null && <span className="text-[10px] text-gray-400">Score {item.qualityScore}/100 · {item.qualityWordCount ?? 0} words</span>}</div>
                  {item.qualityFindings.map((finding, index) => <p key={finding.code + index} className="text-[10px] text-gray-400">{finding.severity}: {finding.message}</p>)}
                  {item.readinessActions.map((action, index) => <p key={index} className="text-[11px] text-gray-200">• {action}</p>)}
                </div>
                {item.coverageState && <p className="text-[11px] text-gray-400">Google coverage: {item.coverageState}</p>}
                {canonicalMismatch(item.googleCanonical, item.userCanonical) && <p className="text-[11px] text-amber-300 break-all">Canonical mismatch · Google: {item.googleCanonical} · Declared: {item.userCanonical}</p>}
                <div className="flex flex-wrap gap-3 text-[11px] text-gray-500">
                  <span>Click depth: {item.depth ?? 'unreachable'}</span><span>Inbound links: {item.inbound}</span>
                  {item.lastCrawlTime && <span>Last crawl: {new Date(item.lastCrawlTime).toLocaleDateString()}</span>}
                  {item.inspectedAt && <span className={item.stale ? 'text-amber-300' : ''}>Inspected: {new Date(item.inspectedAt).toLocaleDateString()}{item.stale ? ' · stale' : ''}</span>}
                  {item.historyCount > 0 && <span>{item.historyCount} snapshots</span>}
                  {item.statusChanged && <span className={item.transition === 'recovered' ? 'text-emerald-300' : item.transition === 'deteriorated' ? 'text-rose-300' : 'text-amber-300'}>{item.transition}: {item.previousStatus} → {item.status}</span>}
                  <a href={item.inspectionUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300">Inspect in Google <ExternalLink size={11} /></a>
                </div>
              </div>
            ))}
            {!report.queue.length && <p className="text-sm text-gray-400">No eligible URLs are currently in the modeled discovery graph.</p>}
          </div>
          <p className="text-[10px] text-gray-500">Google status is shown only for URLs with imported inspection snapshots. Uninspected is not the same as unindexed. The queue is a prioritization aid, not a live Google feed or a guarantee of indexing.</p>
        </> : null}
      </CardContent>
    </Card>
  );
}
