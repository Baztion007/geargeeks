type Source = { label: string; url: string; supports?: string; accessedAt?: string; sourceType?: string };
type ProductRecord = { slug: string; modelIdentifier?: unknown; researchSources?: unknown };
export type ProductResearchBackfill = { slug: string; modelIdentifier?: string; researchSources?: Source[] };

function parseSources(value: unknown): Source[] {
  let parsed = value;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed || '[]'); } catch { return []; } }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item))
    .map((item) => ({ label: String(item.label ?? ''), url: String(item.url ?? ''), supports: String(item.supports ?? ''), accessedAt: String(item.accessedAt ?? ''), sourceType: typeof item.sourceType === 'string' ? item.sourceType : undefined }))
    .filter((item) => item.label.trim() && item.url.trim());
}

/** Merge static source records into existing rows without replacing editorially maintained evidence. */
export function getProductResearchBackfills(existing: ProductRecord[], catalogue: ProductRecord[]): ProductResearchBackfill[] {
  const catalogueBySlug = new Map(catalogue.map((product) => [product.slug, product]));
  const updates: ProductResearchBackfill[] = [];
  for (const row of existing) {
    const reference = catalogueBySlug.get(row.slug);
    if (!reference) continue;
    const modelIdentifier = typeof row.modelIdentifier === 'string' && row.modelIdentifier.trim()
      ? undefined
      : typeof reference.modelIdentifier === 'string' && reference.modelIdentifier.trim() ? reference.modelIdentifier.trim() : undefined;
    const currentSources = parseSources(row.researchSources);
    const knownUrls = new Set(currentSources.map((source) => source.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase()));
    const additions = parseSources(reference.researchSources).filter((source) => {
      const key = source.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
      if (knownUrls.has(key)) return false;
      knownUrls.add(key);
      return true;
    });
    if (modelIdentifier || additions.length) updates.push({
      slug: row.slug,
      ...(modelIdentifier ? { modelIdentifier } : {}),
      ...(additions.length ? { researchSources: [...currentSources, ...additions] } : {}),
    });
  }
  return updates;
}
