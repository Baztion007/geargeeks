/** Return true only for errors that plausibly indicate an unavailable sort column. */
export function isMissingOrderByColumnError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  const normalized = message.toLowerCase();
  return (
    normalized.includes('no such column') ||
    normalized.includes('unknown column') ||
    normalized.includes('has no column named') ||
    normalized.includes('column') && normalized.includes('does not exist')
  );
}
