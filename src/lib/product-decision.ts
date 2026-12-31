import type { Product } from '@/lib/types';

export type GearFinderPriority = 'performance' | 'portability' | 'durability' | 'value' | 'design';
export interface GearFinderAnswers { category: string; useCase: string; priority: GearFinderPriority; brandPreference?: string; }
export interface GearFinderEvidence { modelIdentified: boolean; sourceCount: number; primarySource: boolean; independentSource: boolean; specificationCount: number; }
export interface GearFinderMatch { product: Product; matchScore: number; explanation: string; label: 'Best Match' | 'Runner Up' | 'Also Consider'; reasons: string[]; evidence: GearFinderEvidence; }
export interface ProductComparisonRow { key: string; values: string[]; differs: boolean; missingCount: number; }

const PRIORITY_TERMS: Record<GearFinderPriority, string[]> = {
  performance: ['performance','power','output','speed','fast','capacity','throughput','refresh','resolution','driver','processor','watts','watt','mah','gb','tb'],
  portability: ['portable','lightweight','light','compact','travel','mini','slim','foldable','carry-on','weight','dimensions','battery'],
  durability: ['durable','rugged','water-resistant','waterproof','ip67','ip65','tough','weather','robust','warranty','steel','aluminium','aluminum','polycarbonate','polypropylene','drop'],
  value: ['warranty','included','versatile','multi-purpose','replaceable','repairable','capacity','battery','accessories','maintenance','lifespan','durable'],
  design: ['design','premium','elegant','sleek','aesthetic','finish','material','colour','color','profile','shape','aluminium','aluminum','leather'],
};
const STOP_WORDS = new Set(['the','a','an','and','or','for','with','to','of','in','on','by','from','your','you','that','this','is','are','be','it','use','using','users','user','people','who','want','need','needs']);
function normalize(value: string): string { return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' '); }
function tokens(value: string): string[] { return normalize(value).split(' ').filter((word) => word.length > 2 && !STOP_WORDS.has(word)); }
function productEvidenceText(product: Product): string {
  return [product.title, product.excerpt, product.summary, product.subcategory, ...product.tags, ...product.bestFor, ...Object.keys(product.features), ...Object.values(product.features), ...Object.keys(product.specifications), ...Object.values(product.specifications)].join(' ');
}
function priorityAlignment(product: Product, priority: GearFinderPriority): { score: number; terms: string[] } {
  const text = ' ' + normalize(productEvidenceText(product)) + ' ';
  const terms = PRIORITY_TERMS[priority].filter((term) => text.includes(' ' + normalize(term) + ' '));
  return { score: Math.min(30, Math.round((terms.length / 6) * 30)), terms: terms.slice(0, 4) };
}
function evidenceProfile(product: Product): GearFinderEvidence {
  const sources = product.researchSources ?? [];
  return { modelIdentified: Boolean(product.modelIdentifier?.trim()), sourceCount: sources.length, primarySource: sources.some((source) => source.sourceType === 'manufacturer' || source.sourceType === 'support'), independentSource: sources.some((source) => source.sourceType === 'independent'), specificationCount: Object.keys(product.specifications ?? {}).filter((key) => Boolean(product.specifications[key]?.trim())).length };
}

/** Preference alignment based only on recorded product data; never a quality or testing score. */
export function rankGearFinderProducts(answers: GearFinderAnswers, products: Product[], limit = 3): GearFinderMatch[] {
  const candidates = products.filter((product) => product.categorySlug === answers.category);
  const scored = candidates.map((product) => {
    const selectedUseCase = normalize(answers.useCase);
    const bestFor = (product.bestFor ?? []).map(normalize);
    const exactUseCase = bestFor.some((value) => value === selectedUseCase);
    const queryTokens = tokens(answers.useCase);
    const bestForTokens = tokens((product.bestFor ?? []).join(' '));
    const tagTokens = tokens((product.tags ?? []).join(' '));
    const overlap = (source: string[]) => queryTokens.filter((token) => source.includes(token)).length;
    const bestOverlap = queryTokens.length ? overlap(bestForTokens) / queryTokens.length : 0;
    const tagOverlap = queryTokens.length ? overlap(tagTokens) / queryTokens.length : 0;
    const useCaseScore = exactUseCase ? 55 : bestOverlap >= 0.5 ? 40 : tagOverlap >= 0.5 ? 25 : bestOverlap > 0 ? 15 : tagOverlap > 0 ? 8 : 0;
    const priority = priorityAlignment(product, answers.priority);
    const hasBrandPreference = Boolean(answers.brandPreference && answers.brandPreference !== 'any');
    const brandMatch = !hasBrandPreference || product.brandSlug === answers.brandPreference;
    const brandScore = hasBrandPreference ? (brandMatch ? 15 : 0) : 15;
    const matchScore = Math.max(0, Math.min(100, useCaseScore + priority.score + brandScore));
    const reasons: string[] = [];
    if (exactUseCase) reasons.push('Your selected use case appears in the product’s listed best-for guidance.');
    else if (bestOverlap >= 0.5) reasons.push('Several words in your use case match the product’s listed use cases.');
    else if (tagOverlap >= 0.5) reasons.push('Product tags overlap with your selected use case.');
    else reasons.push('The product is in your selected category, but its listed use cases do not closely match your selection.');
    if (priority.terms.length) reasons.push('Recorded details align with your priority: ' + priority.terms.join(', ') + '.');
    else reasons.push('The catalogue does not record enough explicit details to confirm a strong match for your priority.');
    if (hasBrandPreference) reasons.push(brandMatch ? 'Matches your selected brand.' : 'Does not match your selected brand; shown as an alternative because the category has limited matches.');
    return { product, matchScore, explanation: reasons.join(' '), reasons, evidence: evidenceProfile(product) };
  });
  const hasPreferredBrand = Boolean(answers.brandPreference && answers.brandPreference !== 'any' && scored.some((item) => item.product.brandSlug === answers.brandPreference));
  const eligible = hasPreferredBrand ? scored.filter((item) => item.product.brandSlug === answers.brandPreference) : scored;
  const labels: GearFinderMatch['label'][] = ['Best Match', 'Runner Up', 'Also Consider'];
  return eligible.sort((left, right) => right.matchScore - left.matchScore || right.evidence.specificationCount - left.evidence.specificationCount || right.evidence.sourceCount - left.evidence.sourceCount || left.product.title.localeCompare(right.product.title)).slice(0, limit).map((item, index) => ({ ...item, label: labels[index] ?? 'Also Consider' }));
}

/** Build neutral comparison rows. Larger numbers are never assumed to be better. */
export function buildProductComparisonRows(products: Product[], kind: 'features' | 'specifications'): ProductComparisonRow[] {
  const keys = [...new Set(products.flatMap((product) => Object.keys(product[kind] ?? {})))].sort((a, b) => a.localeCompare(b));
  return keys.map((key) => {
    const values = products.map((product) => String(product[kind]?.[key] ?? '').trim());
    const present = values.filter(Boolean);
    return { key, values, differs: new Set(present).size > 1, missingCount: values.length - present.length };
  });
}
export function getProductResearchReadiness(product: Product): GearFinderEvidence & { status: 'documented' | 'partial' | 'limited' } {
  const evidence = evidenceProfile(product);
  const status = evidence.modelIdentified && evidence.sourceCount >= 2 && evidence.primarySource && evidence.independentSource ? 'documented' : evidence.modelIdentified || evidence.sourceCount > 0 ? 'partial' : 'limited';
  return { ...evidence, status };
}
