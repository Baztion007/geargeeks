export type ProductResearchSourceType = 'manufacturer' | 'support' | 'independent' | 'retailer';
export interface ProductResearchSource { label: string; url: string; supports?: string; accessedAt?: string; sourceType?: ProductResearchSourceType; }
export interface ProductResearchRecord { slug: string; title: string; excerpt?: string; summary?: string; fullReview?: string; modelIdentifier?: string; researchSources?: ProductResearchSource[]; rating?: number; ratingMethod?: string; }
export interface ProductResearchFinding { code: string; severity: 'error' | 'warning'; slug: string; message: string; }

const HANDS_ON_CLAIM_PATTERNS: RegExp[] = [
  /\bwe\s+(?:personally\s+)?(?:tested|test-drove|benchmarked|used|tried)\b/i,
  /\bour\s+(?:hands[- ]on|lab|real[- ]world)\s+(?:testing|tests?)\b/i,
  /\btested\s+by\s+our\s+(?:team|staff|editors)\b/i,
  /\bhands[- ]on\s+(?:review|testing|test)\b/i,
];
const SOURCE_TYPES = new Set<ProductResearchSourceType>(['manufacturer', 'support', 'independent', 'retailer']);
function safeHttpsUrl(value: string): boolean {
  try { const url = new URL(value); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password; }
  catch { return false; }
}
function hasPositiveHandsOnClaim(value: string): boolean {
  for (const pattern of HANDS_ON_CLAIM_PATTERNS) {
    for (const match of value.matchAll(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g'))) {
      const prefix = value.slice(Math.max(0, (match.index ?? 0) - 65), match.index ?? 0);
      if (/\\b(?:not|never|without|no|doesn't|does not|isn't|is not|wasn't|was not|aren't|are not)\\b(?:[\\w\\s'-]{0,45})$/i.test(prefix)) continue;
      return true;
    }
  }
  return false;
}
function isRealCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Audit evidence coverage and product identity without treating a link as proof of every claim. */
export function auditProductResearch(product: ProductResearchRecord, generatedAt = new Date().toISOString()): ProductResearchFinding[] {
  const findings: ProductResearchFinding[] = [];
  const now = new Date(generatedAt);
  const sources = product.researchSources ?? [];
  const seen = new Set<string>();
  if (!product.modelIdentifier?.trim()) findings.push({ code: 'missing-model-identifier', severity: 'warning', slug: product.slug, message: 'Record the exact manufacturer model, SKU or variant so specifications can be checked against the correct product.' });
  if (sources.length === 0) findings.push({ code: 'missing-research-sources', severity: 'warning', slug: product.slug, message: 'No product research sources are recorded. Add manufacturer documentation or other reliable references before publishing detailed specifications.' });
  else if (sources.length < 2) findings.push({ code: 'limited-research-sources', severity: 'warning', slug: product.slug, message: 'Only one research source is recorded. Corroborate important claims with another reliable reference.' });
  let hasPrimarySource = false;
  let hasIndependentSource = false;
  for (const source of sources) {
    const label = typeof source.label === 'string' ? source.label.trim() : '';
    const url = typeof source.url === 'string' ? source.url.trim() : '';
    if (!label) findings.push({ code: 'research-source-missing-label', severity: 'error', slug: product.slug, message: 'A research source is missing its descriptive label.' });
    if (!safeHttpsUrl(url)) {
      findings.push({ code: 'research-source-invalid-url', severity: 'error', slug: product.slug, message: 'A research source must use a valid HTTPS URL without embedded credentials.' });
      continue;
    }
    if (source.sourceType && !SOURCE_TYPES.has(source.sourceType)) findings.push({ code: 'research-source-invalid-type', severity: 'error', slug: product.slug, message: 'Research source type must be manufacturer, support, independent or retailer.' });
    if (!source.sourceType) findings.push({ code: 'research-source-type-missing', severity: 'warning', slug: product.slug, message: 'Classify this reference as manufacturer, support, independent or retailer.' });
    if (source.sourceType === 'manufacturer' || source.sourceType === 'support') hasPrimarySource = true;
    if (source.sourceType === 'independent') hasIndependentSource = true;
    const normalizedUrl = url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(normalizedUrl)) findings.push({ code: 'duplicate-research-source', severity: 'warning', slug: product.slug, message: 'The same research URL is listed more than once.' });
    seen.add(normalizedUrl);
    if (!source.supports?.trim()) findings.push({ code: 'research-source-no-claim-context', severity: 'warning', slug: product.slug, message: 'Add a short note describing which product details this source supports.' });
    if (source.accessedAt && !isRealCalendarDate(source.accessedAt)) findings.push({ code: 'research-source-invalid-access-date', severity: 'warning', slug: product.slug, message: 'Research source access dates must be real calendar dates in YYYY-MM-DD format.' });
    else if (source.accessedAt && Number.isFinite(now.getTime()) && now.getTime() - new Date(source.accessedAt + 'T00:00:00.000Z').getTime() > 548 * 86400000) findings.push({ code: 'stale-research-source', severity: 'warning', slug: product.slug, message: 'This product research source has not been checked in over 18 months; verify the current model and specifications.' });
  }
  if (sources.length > 0 && !hasPrimarySource) findings.push({ code: 'missing-manufacturer-source', severity: 'warning', slug: product.slug, message: 'Add manufacturer specifications or official support documentation for model-specific claims.' });
  if (sources.length > 1 && !hasIndependentSource) findings.push({ code: 'missing-independent-corroboration', severity: 'warning', slug: product.slug, message: 'Add at least one credible independent reference to corroborate important claims; retailer listings alone are not independent evidence.' });
  const editorialText = [product.excerpt, product.summary, product.fullReview].filter(Boolean).join(' ');
  if (hasPositiveHandsOnClaim(editorialText)) findings.push({ code: 'unsupported-hands-on-testing-claim', severity: 'error', slug: product.slug, message: 'Editorial copy implies hands-on testing. GearGeekz product assessments must be described as research unless genuine documented physical testing took place.' });
  if (typeof product.rating === 'number' && product.rating > 0 && !product.ratingMethod?.trim()) findings.push({ code: 'rating-method-undocumented', severity: 'warning', slug: product.slug, message: 'A non-zero product rating has no documented scoring method. Hide the rating or document a reproducible evidence-based methodology.' });
  return findings;
}
