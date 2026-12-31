export interface ProductResearchSource {
  label: string;
  url: string;
  supports?: string;
  accessedAt?: string;
}

export interface ProductResearchRecord {
  slug: string;
  title: string;
  excerpt?: string;
  summary?: string;
  fullReview?: string;
  researchSources?: ProductResearchSource[];
  rating?: number;
  ratingMethod?: string;
}

export interface ProductResearchFinding {
  code: string;
  severity: 'error' | 'warning';
  slug: string;
  message: string;
}

const HANDS_ON_CLAIM_PATTERNS: RegExp[] = [
  /\bwe\s+(?:personally\s+)?(?:tested|test-drove|benchmarked|used|tried)\b/i,
  /\bour\s+(?:hands[- ]on|lab|real[- ]world)\s+(?:testing|tests?)\b/i,
  /\btested\s+by\s+our\s+(?:team|staff|editors)\b/i,
  /\bhands[- ]on\s+(?:review|testing|test)\b/i,
];

function safeHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Audit source transparency without treating a source link as proof that every claim is verified. */
export function auditProductResearch(product: ProductResearchRecord): ProductResearchFinding[] {
  const findings: ProductResearchFinding[] = [];
  const sources = product.researchSources ?? [];
  const seen = new Set<string>();

  if (sources.length === 0) {
    findings.push({ code: 'missing-research-sources', severity: 'warning', slug: product.slug, message: 'No product research sources are recorded. Add manufacturer documentation or other reliable references before publishing detailed specifications.' });
  } else if (sources.length < 2) {
    findings.push({ code: 'limited-research-sources', severity: 'warning', slug: product.slug, message: 'Only one research source is recorded. Consider corroborating important claims with an independent reference.' });
  }

  for (const source of sources) {
    const label = typeof source.label === 'string' ? source.label.trim() : '';
    const url = typeof source.url === 'string' ? source.url.trim() : '';
    if (!label) findings.push({ code: 'research-source-missing-label', severity: 'error', slug: product.slug, message: 'A research source is missing its descriptive label.' });
    if (!safeHttpsUrl(url)) {
      findings.push({ code: 'research-source-invalid-url', severity: 'error', slug: product.slug, message: 'A research source must use a valid HTTPS URL without embedded credentials.' });
      continue;
    }
    const normalizedUrl = url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(normalizedUrl)) findings.push({ code: 'duplicate-research-source', severity: 'warning', slug: product.slug, message: 'The same research URL is listed more than once.' });
    seen.add(normalizedUrl);
    if (!source.supports?.trim()) findings.push({ code: 'research-source-no-claim-context', severity: 'warning', slug: product.slug, message: 'Add a short note describing which product details this source supports.' });
    if (source.accessedAt && !/^\d{4}-\d{2}-\d{2}$/.test(source.accessedAt)) findings.push({ code: 'research-source-invalid-access-date', severity: 'warning', slug: product.slug, message: 'Research source access dates should use YYYY-MM-DD.' });
  }

  const editorialText = [product.excerpt, product.summary, product.fullReview].filter(Boolean).join(' ');
  if (HANDS_ON_CLAIM_PATTERNS.some((pattern) => pattern.test(editorialText))) {
    findings.push({ code: 'unsupported-hands-on-testing-claim', severity: 'error', slug: product.slug, message: 'Editorial copy implies hands-on testing. GearGeekz product assessments must be described as research unless genuine documented physical testing took place.' });
  }

  if (typeof product.rating === 'number' && product.rating > 0 && !product.ratingMethod?.trim()) {
    findings.push({ code: 'rating-method-undocumented', severity: 'warning', slug: product.slug, message: 'A non-zero product rating has no documented scoring method. Hide the rating or document a reproducible evidence-based methodology.' });
  }
  return findings;
}
