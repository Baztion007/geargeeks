import type { EditorialSource } from '@/lib/types';

const SOURCE_LABELS: Record<string, string> = {
  manufacturer: 'Manufacturer',
  support: 'Official support',
  independent: 'Independent reference',
  retailer: 'Retailer reference',
};

export function EditorialSources({ sources, heading = 'Sources & further reading' }: { sources?: EditorialSource[]; heading?: string }) {
  const validSources = (sources ?? []).filter((source) => {
    if (typeof source.label !== 'string' || typeof source.url !== 'string') return false;
    try { const url = new URL(source.url); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password && !url.port; } catch { return false; }
  });
  if (!validSources.length) return null;
  return (
    <section aria-labelledby="editorial-sources-heading" className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-5 md:p-6 mb-6">
      <h2 id="editorial-sources-heading" className="text-lg font-bold text-gray-900 dark:text-white mb-3">{heading}</h2>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">References consulted for the factual details and guidance on this page. A reference is not a guarantee that every statement on the page is independently verified.</p>
      <ul className="space-y-3">
        {validSources.map((source, index) => (
          <li key={source.url + index} className="border-b border-gray-100 dark:border-gray-700 last:border-0 pb-3 last:pb-0">
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#c7511f] hover:underline">
              {source.label}
            </a>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
              {source.sourceType && <span>{SOURCE_LABELS[source.sourceType] ?? 'Reference'}</span>}
              {source.accessedAt && <span>Checked {source.accessedAt}</span>}
            </div>
            {source.supports && <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{source.supports}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
