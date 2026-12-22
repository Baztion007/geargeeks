/**
 * Shared search normalization for catalogue, editorial and suggestion matching.
 * Every meaningful query term must match a complete word in the searchable text.
 */
export function matchesSearchQuery(query: string, searchableText: string): boolean {
  const normalizeWords = (value: string) =>
    value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);

  const queryTokens = normalizeWords(query);
  if (queryTokens.length === 0) return false;

  const searchableWords = new Set(normalizeWords(searchableText));
  return queryTokens.every((token) => searchableWords.has(token));
}
